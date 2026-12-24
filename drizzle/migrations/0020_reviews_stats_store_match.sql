-- Store ratings, shop statistics and safer store matching. Safe to run more than once.
-- Run in the Supabase SQL editor after the earlier migrations.

-- 1) "06…", "+212 6…" and "00212 6…" are the same number.
CREATE OR REPLACE FUNCTION public.phone_key(_phone text)
RETURNS text LANGUAGE sql IMMUTABLE AS $$
  SELECT regexp_replace(regexp_replace(coalesce(_phone,''), '[^0-9]', '', 'g'), '^(00212|212|0)', '')
$$;

CREATE OR REPLACE FUNCTION public.admin_add_product(
  _vendor_id uuid, _store_name text, _store_city text, _store_phone text,
  _name_fr text, _name_ar text, _brand text, _oem text, _category text, _condition text,
  _price numeric, _old_price numeric, _stock integer, _vehicle_type text, _fits text[],
  _description text, _images jsonb, _publish boolean)
 RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$
declare _vendor uuid := _vendor_id; _id uuid; _wa text := regexp_replace(coalesce(_store_phone,''), '[^0-9]', '', 'g');
begin
  if not public.has_role(auth.uid(), 'admin') then raise exception 'forbidden'; end if;
  if char_length(trim(coalesce(_name_fr,''))) < 2 or _price is null or _price <= 0 then raise exception 'invalid'; end if;
  if _wa like '0%' then _wa := '212' || substr(_wa, 2); end if;
  if _vendor is null then
    if char_length(trim(coalesce(_store_name,''))) < 2 then raise exception 'invalid store'; end if;
    -- Same name is not enough: the number must match too (or, with no number, the city).
    select id into _vendor from public.vendors v where v.managed_by_admin and lower(v.name) = lower(trim(_store_name))
      and public.phone_key(coalesce(nullif(v.whatsapp,''), v.phone)) = public.phone_key(_store_phone)
      and (public.phone_key(_store_phone) <> '' or v.city = coalesce(nullif(trim(_store_city),''),'Maroc'))
      limit 1;
    if _vendor is null then
      insert into public.vendors(name, city, owner_id, verified, managed_by_admin, phone, whatsapp)
      values (left(trim(_store_name),80), coalesce(nullif(trim(_store_city),''),'Maroc'), gen_random_uuid(), false, true, nullif(trim(coalesce(_store_phone,'')),''), nullif(_wa,''))
      returning id into _vendor;
    end if;
  elsif not exists (select 1 from public.vendors where id = _vendor) then raise exception 'invalid store';
  end if;
  insert into public.products(vendor_id, name_fr, name_ar, brand, oem, category, condition, price, old_price, stock, vehicle_type, fits, active, image_url, specs)
  values (_vendor, left(trim(_name_fr),160), nullif(trim(coalesce(_name_ar,'')),''), coalesce(_brand,''), coalesce(_oem,''), _category, _condition, _price,
    case when _old_price > _price then _old_price end, greatest(coalesce(_stock,1),0), coalesce(_vehicle_type,'car'), coalesce(_fits,'{}'), coalesce(_publish,true),
    _images->>0, jsonb_strip_nulls(jsonb_build_object('gallery', _images, 'description', nullif(left(coalesce(_description,''),3000),''), 'source', 'admin')))
  returning id into _id;
  return _id;
end $$;
REVOKE EXECUTE ON FUNCTION public.admin_add_product(uuid,text,text,text,text,text,text,text,text,text,numeric,numeric,integer,text,text[],text,jsonb,boolean) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_add_product(uuid,text,text,text,text,text,text,text,text,text,numeric,numeric,integer,text,text[],text,jsonb,boolean) TO authenticated;


-- 2) Ratings: only a buyer (order code + phone) with a delivered item can rate that store.
CREATE TABLE IF NOT EXISTS public.vendor_reviews (
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  vendor_id uuid NOT NULL REFERENCES public.vendors(id) ON DELETE CASCADE,
  rating int NOT NULL CHECK (rating BETWEEN 1 AND 5),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (order_id, vendor_id)
);
ALTER TABLE public.vendor_reviews ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.vendor_reviews FROM anon, authenticated;
GRANT ALL ON public.vendor_reviews TO service_role;

CREATE OR REPLACE FUNCTION public.rate_vendor(_code text, _phone text, _item_id uuid, _rating int)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _order uuid; _vendor uuid;
BEGIN
  IF _rating IS NULL OR _rating < 1 OR _rating > 5 THEN RETURN false; END IF;
  SELECT o.id, i.vendor_id INTO _order, _vendor
    FROM public.orders o JOIN public.order_items i ON i.order_id = o.id
   WHERE o.code = upper(trim(_code)) AND i.id = _item_id AND i.vendor_status = 'delivered'
     AND public.phone_key(o.phone) = public.phone_key(_phone);
  IF _vendor IS NULL OR NOT EXISTS (SELECT 1 FROM public.vendors WHERE id = _vendor) THEN RETURN false; END IF;
  INSERT INTO public.vendor_reviews (order_id, vendor_id, rating) VALUES (_order, _vendor, _rating)
  ON CONFLICT (order_id, vendor_id) DO UPDATE SET rating = excluded.rating, created_at = now();
  RETURN true;
END $$;

CREATE OR REPLACE FUNCTION public.vendor_rating(_vendor_id uuid)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT jsonb_build_object('rating', coalesce(round(avg(rating), 1), 0), 'reviews', count(*))
  FROM public.vendor_reviews WHERE vendor_id = _vendor_id
$$;

-- 3) Statistics: product views and searches that found nothing. No visitor data is stored.
CREATE TABLE IF NOT EXISTS public.product_views (
  product_id uuid PRIMARY KEY REFERENCES public.products(id) ON DELETE CASCADE,
  views bigint NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS public.search_misses (
  term text PRIMARY KEY,
  hits bigint NOT NULL DEFAULT 0,
  last_seen timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.product_views ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.search_misses ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.product_views, public.search_misses FROM anon, authenticated;
GRANT ALL ON public.product_views, public.search_misses TO service_role;

CREATE OR REPLACE FUNCTION public.log_product_view(_product_id uuid)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  INSERT INTO public.product_views (product_id, views)
  SELECT id, 1 FROM public.products WHERE id = _product_id AND active
  ON CONFLICT (product_id) DO UPDATE SET views = product_views.views + 1
$$;

CREATE OR REPLACE FUNCTION public.log_search_miss(_term text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE t text := left(lower(trim(regexp_replace(coalesce(_term,''), '\s+', ' ', 'g'))), 60);
BEGIN
  -- Never keep what looks like an e-mail address or a Moroccan phone number.
  IF char_length(t) < 2 OR t LIKE '%@%' OR regexp_replace(t, '[ .+()-]', '', 'g') ~ '^(00212|212|0)[5-7][0-9]{8}$' THEN RETURN; END IF;
  -- Cap the table so it cannot be filled without limit.
  IF NOT EXISTS (SELECT 1 FROM public.search_misses WHERE term = t) AND (SELECT count(*) FROM public.search_misses) >= 5000 THEN RETURN; END IF;
  INSERT INTO public.search_misses (term, hits) VALUES (t, 1)
  ON CONFLICT (term) DO UPDATE SET hits = search_misses.hits + 1, last_seen = now();
END $$;

CREATE OR REPLACE FUNCTION public.admin_shop_stats()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'forbidden'; END IF;
  RETURN jsonb_build_object(
    'views', coalesce((SELECT jsonb_agg(x) FROM (SELECT p.id, p.name_fr AS name, v.views FROM public.product_views v JOIN public.products p ON p.id = v.product_id ORDER BY v.views DESC LIMIT 20) x), '[]'::jsonb),
    'misses', coalesce((SELECT jsonb_agg(x) FROM (SELECT term, hits FROM public.search_misses ORDER BY hits DESC, last_seen DESC LIMIT 30) x), '[]'::jsonb));
END $$;

REVOKE ALL ON FUNCTION public.rate_vendor(text,text,uuid,int), public.vendor_rating(uuid), public.log_product_view(uuid), public.log_search_miss(text), public.admin_shop_stats() FROM public;
GRANT EXECUTE ON FUNCTION public.rate_vendor(text,text,uuid,int), public.vendor_rating(uuid), public.log_product_view(uuid), public.log_search_miss(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_shop_stats() TO authenticated;

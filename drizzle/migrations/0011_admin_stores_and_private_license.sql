ALTER TABLE public.vendors ADD COLUMN IF NOT EXISTS managed_by_admin boolean NOT NULL DEFAULT false;

CREATE OR REPLACE FUNCTION public.grant_vendor_role()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$
begin
  if new.owner_id = '00000000-0000-0000-0000-000000000001'::uuid or new.managed_by_admin then return new; end if;
  insert into public.user_roles (user_id, role) values (new.owner_id, 'vendor') on conflict do nothing;
  return new;
end $$;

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
    select id into _vendor from public.vendors where managed_by_admin and lower(name) = lower(trim(_store_name)) limit 1;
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

REVOKE SELECT ON public.vendors FROM anon, authenticated;
GRANT SELECT (id, owner_id, name, city, verified, created_at, verified_at, phone, whatsapp, managed_by_admin) ON public.vendors TO anon, authenticated;
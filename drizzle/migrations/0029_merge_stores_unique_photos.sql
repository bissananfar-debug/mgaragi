-- Merge duplicate stores, refuse new ones, and refuse a photo already used. Safe to run more than once.
-- Run in the Supabase SQL editor after the earlier migrations.

-- 1) One store per name + phone number. Existing duplicates stay until the admin merges them.
CREATE OR REPLACE FUNCTION public.name_key(_name text)
RETURNS text LANGUAGE sql IMMUTABLE AS $$
  SELECT lower(btrim(regexp_replace(coalesce(_name,''), '\s+', ' ', 'g')))
$$;

CREATE OR REPLACE FUNCTION public.vendors_no_duplicate()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE mine text[] := ARRAY[public.phone_key(NEW.phone), public.phone_key(NEW.whatsapp)];
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF NEW.name IS NOT DISTINCT FROM OLD.name AND NEW.phone IS NOT DISTINCT FROM OLD.phone AND NEW.whatsapp IS NOT DISTINCT FROM OLD.whatsapp THEN
      RETURN NEW;
    END IF;
  END IF;
  IF EXISTS (SELECT 1 FROM public.vendors v WHERE v.id <> NEW.id AND public.name_key(v.name) = public.name_key(NEW.name)
      AND ((public.phone_key(v.phone) <> '' AND public.phone_key(v.phone) = ANY (mine))
        OR (public.phone_key(v.whatsapp) <> '' AND public.phone_key(v.whatsapp) = ANY (mine)))) THEN
    RAISE EXCEPTION 'duplicate_store';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS vendors_no_duplicate ON public.vendors;
CREATE TRIGGER vendors_no_duplicate BEFORE INSERT OR UPDATE ON public.vendors FOR EACH ROW EXECUTE FUNCTION public.vendors_no_duplicate();

-- 2) Move everything of one store into another, then delete the emptied one. All or nothing.
CREATE OR REPLACE FUNCTION public.admin_merge_stores(_keep uuid, _drop uuid)
RETURNS int LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE k public.vendors%ROWTYPE; d public.vendors%ROWTYPE; moved int;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'forbidden'; END IF;
  SELECT * INTO k FROM public.vendors WHERE id = _keep FOR UPDATE;
  SELECT * INTO d FROM public.vendors WHERE id = _drop FOR UPDATE;
  IF k.id IS NULL OR d.id IS NULL OR k.id = d.id THEN RAISE EXCEPTION 'invalid store'; END IF;
  -- A store that belongs to a real seller's account is never deleted.
  IF NOT d.managed_by_admin AND d.owner_id <> k.owner_id THEN RAISE EXCEPTION 'owned_store'; END IF;
  -- Invoices are legal documents numbered per store.
  IF EXISTS (SELECT 1 FROM public.invoices WHERE vendor_id = d.id) THEN RAISE EXCEPTION 'has_invoices'; END IF;

  UPDATE public.products SET vendor_id = k.id WHERE vendor_id = d.id;
  GET DIAGNOSTICS moved = ROW_COUNT;
  UPDATE public.order_items SET vendor_id = k.id WHERE vendor_id = d.id;
  UPDATE public.product_costs SET vendor_id = k.id WHERE vendor_id = d.id;
  DELETE FROM public.vendor_reviews r WHERE r.vendor_id = d.id
     AND EXISTS (SELECT 1 FROM public.vendor_reviews x WHERE x.vendor_id = k.id AND x.order_id = r.order_id);
  UPDATE public.vendor_reviews SET vendor_id = k.id WHERE vendor_id = d.id;

  DELETE FROM public.vendors WHERE id = d.id;
  -- Fill what the kept store is missing, including the permanent link of its printed card.
  UPDATE public.vendors SET
    phone = coalesce(nullif(phone,''), d.phone), whatsapp = coalesce(nullif(whatsapp,''), d.whatsapp),
    city = CASE WHEN city IN ('', 'Maroc') THEN d.city ELSE city END,
    slug = coalesce(slug, d.slug), avatar_url = coalesce(avatar_url, d.avatar_url), cover_url = coalesce(cover_url, d.cover_url),
    description = coalesce(nullif(description,''), d.description), address = coalesce(nullif(address,''), d.address),
    owner_name = coalesce(nullif(owner_name,''), d.owner_name), specialty = coalesce(nullif(specialty,''), d.specialty)
  WHERE id = k.id;
  -- The home page list of featured stores follows the merge.
  UPDATE public.platform_settings SET settings = jsonb_set(settings, '{featuredStores}', (
      SELECT coalesce(jsonb_agg(to_jsonb(y.id) ORDER BY y.first), '[]'::jsonb)
      FROM (SELECT CASE WHEN x.id = d.id::text THEN k.id::text ELSE x.id END AS id, min(x.n) AS first
            FROM jsonb_array_elements_text(settings -> 'featuredStores') WITH ORDINALITY AS x(id, n) GROUP BY 1) y))
  WHERE jsonb_typeof(settings -> 'featuredStores') = 'array' AND settings -> 'featuredStores' ? d.id::text;
  RETURN moved;
END $$;
REVOKE ALL ON FUNCTION public.admin_merge_stores(uuid, uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_merge_stores(uuid, uuid) TO authenticated;

-- 3) Fingerprints of product photos, to refuse using the same picture twice.
CREATE TABLE IF NOT EXISTS public.product_photo_hashes (
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  hash text NOT NULL CHECK (hash ~ '^[0-9a-f]{64}$'),
  PRIMARY KEY (product_id, hash)
);
ALTER TABLE public.product_photo_hashes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.product_photo_hashes FROM anon, authenticated;
GRANT ALL ON public.product_photo_hashes TO service_role;

-- Two fingerprints this close are the same picture, resized or recompressed.
CREATE OR REPLACE FUNCTION public.photo_distance(_a text, _b text)
RETURNS bigint LANGUAGE sql IMMUTABLE AS $$
  SELECT bit_count((('x' || _a)::bit(256)) # (('x' || _b)::bit(256)))
$$;

CREATE OR REPLACE FUNCTION public.find_duplicate_photos(_hashes text[], _except uuid DEFAULT NULL)
RETURNS TABLE (product_name text, store_name text) LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL OR coalesce(array_length(_hashes, 1), 0) > 12 THEN RAISE EXCEPTION 'forbidden'; END IF;
  RETURN QUERY
    SELECT p.name_fr, v.name FROM public.product_photo_hashes h
      JOIN public.products p ON p.id = h.product_id JOIN public.vendors v ON v.id = p.vendor_id
     WHERE (_except IS NULL OR h.product_id <> _except)
       AND EXISTS (SELECT 1 FROM unnest(_hashes) q WHERE q ~ '^[0-9a-f]{64}$' AND public.photo_distance(h.hash, q) <= 22)
     LIMIT 1;
END $$;

CREATE OR REPLACE FUNCTION public.save_photo_hashes(_product_id uuid, _hashes text[])
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.products p WHERE p.id = _product_id
       AND (public.has_role(auth.uid(), 'admin') OR public.owns_vendor(p.vendor_id, auth.uid()))) THEN
    RAISE EXCEPTION 'forbidden';
  END IF;
  INSERT INTO public.product_photo_hashes (product_id, hash)
  SELECT _product_id, q FROM unnest(_hashes[1:12]) q WHERE q ~ '^[0-9a-f]{64}$' ON CONFLICT DO NOTHING;
END $$;

-- Listings already sharing a picture, for the admin to review.
CREATE OR REPLACE FUNCTION public.admin_duplicate_photos()
RETURNS TABLE (first_id uuid, first_name text, first_store text, second_id uuid, second_name text, second_store text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'forbidden'; END IF;
  RETURN QUERY
    SELECT DISTINCT p.id, p.name_fr, v.name, q.id, q.name_fr, w.name
      FROM public.product_photo_hashes a
      JOIN public.product_photo_hashes b ON a.product_id < b.product_id AND public.photo_distance(a.hash, b.hash) <= 22
      JOIN public.products p ON p.id = a.product_id JOIN public.vendors v ON v.id = p.vendor_id
      JOIN public.products q ON q.id = b.product_id JOIN public.vendors w ON w.id = q.vendor_id
     LIMIT 100;
END $$;

REVOKE ALL ON FUNCTION public.find_duplicate_photos(text[], uuid), public.save_photo_hashes(uuid, text[]), public.admin_duplicate_photos() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.find_duplicate_photos(text[], uuid), public.save_photo_hashes(uuid, text[]), public.admin_duplicate_photos() TO authenticated;

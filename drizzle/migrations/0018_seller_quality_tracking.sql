-- Safe to run more than once.

-- 1) Refuse empty or placeholder part references ("0", "1", "12", "0000").
--    Keep in step with isValidOem in src/lib/oem.ts. Old rows are left untouched.
CREATE OR REPLACE FUNCTION public.is_valid_oem(_oem text)
RETURNS boolean LANGUAGE sql IMMUTABLE AS $$
  SELECT length(k) >= 4 AND k ~ '[0-9]' AND k !~ '^(.)\1*$' AND strpos('0123456789', k) <> 1 AND strpos('123456789', k) <> 1
  FROM (SELECT regexp_replace(upper(translate(coalesce(_oem,''), '٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹', '01234567890123456789')), '^\s*OEM\s*:?|[^[:alnum:]]', '', 'g') AS k) s
$$;

CREATE OR REPLACE FUNCTION public.check_product_oem()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  -- Imported Facebook adverts have no reference.
  IF coalesce(NEW.specs->>'source','') = 'facebook' THEN RETURN NEW; END IF;
  IF TG_OP = 'UPDATE' THEN
    IF NEW.oem IS NOT DISTINCT FROM OLD.oem THEN RETURN NEW; END IF;
  END IF;
  IF NOT public.is_valid_oem(NEW.oem) THEN RAISE EXCEPTION 'invalid oem'; END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS products_check_oem ON public.products;
CREATE TRIGGER products_check_oem BEFORE INSERT OR UPDATE OF oem ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.check_product_oem();

-- 2) The admin can move any order line forward (stores added by the admin have no login of their own).
CREATE OR REPLACE FUNCTION public.vendor_update_order_item(_item_id uuid, _status text, _note text DEFAULT NULL)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE it public.order_items%ROWTYPE;
BEGIN
  SELECT i.* INTO it FROM public.order_items i
   WHERE i.id = _item_id
     AND (public.has_role(auth.uid(), 'admin') OR EXISTS (SELECT 1 FROM public.vendors v WHERE v.id = i.vendor_id AND v.owner_id = auth.uid()))
   FOR UPDATE OF i;
  IF NOT FOUND THEN RAISE EXCEPTION 'Not found'; END IF;
  IF NOT ((it.vendor_status = 'pending'   AND _status IN ('accepted','rejected'))
       OR (it.vendor_status = 'accepted'  AND _status IN ('shipped','rejected'))
       OR (it.vendor_status = 'shipped'   AND _status = 'delivered')
       OR (it.vendor_status = 'delivered' AND _status = 'returned'
           AND EXISTS (SELECT 1 FROM public.return_requests r WHERE r.order_id = it.order_id))) THEN
    RAISE EXCEPTION 'Invalid transition';
  END IF;
  IF _status IN ('rejected','returned') THEN
    UPDATE public.products SET stock = stock + it.qty WHERE id::text = it.product_id;
  END IF;
  UPDATE public.order_items SET vendor_status = _status, vendor_note = left(_note, 300), updated_at = now() WHERE id = it.id;
  RETURN _status;
END $$;
REVOKE ALL ON FUNCTION public.vendor_update_order_item(uuid, text, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.vendor_update_order_item(uuid, text, text) TO authenticated;

-- 3) Order tracking without an account: needs both the order code and the phone used to order.
--    Returns statuses and part names only, never the address or other personal data.
CREATE OR REPLACE FUNCTION public.track_order(_code text, _phone text)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT jsonb_build_object('code', o.code, 'created_at', o.created_at, 'total', o.total,
    'items', coalesce((SELECT jsonb_agg(jsonb_build_object('id', i.id, 'name', i.name, 'qty', i.qty, 'vendor_status', i.vendor_status, 'updated_at', i.updated_at) ORDER BY i.name)
                       FROM public.order_items i WHERE i.order_id = o.id), '[]'::jsonb))
  FROM public.orders o
  WHERE o.code = upper(trim(_code))
    AND regexp_replace(o.phone, '[^0-9]', '', 'g') = regexp_replace(coalesce(_phone,''), '[^0-9]', '', 'g')
$$;
REVOKE ALL ON FUNCTION public.track_order(text, text) FROM public;
GRANT EXECUTE ON FUNCTION public.track_order(text, text) TO anon, authenticated;

-- Optional part reference and protection against fake orders. Safe to run more than once.
-- Run in the Supabase SQL editor. Existing parts and orders are not changed.

-- 1) The OEM reference may be left empty; made-up numbers are refused.
CREATE OR REPLACE FUNCTION public.is_valid_oem(_oem text)
RETURNS boolean LANGUAGE sql IMMUTABLE AS $$
  SELECT length(k) >= 4 AND k ~ '[0-9]' AND k !~ '^(.)\1*$' AND NOT (
    k ~ '^[0-9]+$' AND (
      (length(c) >= 3 AND (strpos('01234567890123456789', c) > 0 OR strpos('98765432109876543210', c) > 0))
      OR EXISTS (SELECT 1 FROM generate_series(1, length(c) - 6) i
                 WHERE strpos('01234567890123456789', substr(c, i, 7)) > 0 OR strpos('98765432109876543210', substr(c, i, 7)) > 0)))
  FROM (SELECT regexp_replace(upper(translate(coalesce(_oem,''), '٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹', '01234567890123456789')), '^\s*OEM\s*:?|[^[:alnum:]]', '', 'g') AS k) s,
       LATERAL (SELECT regexp_replace(k, '(.)\1+', '\1', 'g') AS c) t
$$;

CREATE OR REPLACE FUNCTION public.check_product_oem()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF NEW.oem IS NOT DISTINCT FROM OLD.oem THEN RETURN NEW; END IF;
  END IF;
  IF btrim(coalesce(NEW.oem, '')) <> '' AND NOT public.is_valid_oem(NEW.oem) THEN RAISE EXCEPTION 'invalid oem'; END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS products_check_oem ON public.products;
CREATE TRIGGER products_check_oem BEFORE INSERT OR UPDATE OF oem ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.check_product_oem();

-- 2) At most 3 orders a day for one phone number, and 40 every 10 minutes for the whole site.
CREATE OR REPLACE FUNCTION public.limit_orders()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE tail text := right(regexp_replace(coalesce(NEW.phone, ''), '[^0-9]', '', 'g'), 9);
BEGIN
  -- One order at a time per phone, so parallel requests cannot slip past the count.
  PERFORM pg_advisory_xact_lock(hashtext('order-limit:' || tail));
  IF (SELECT count(*) FROM public.orders WHERE right(regexp_replace(phone, '[^0-9]', '', 'g'), 9) = tail AND created_at > now() - interval '1 day') >= 3
     OR (SELECT count(*) FROM public.orders WHERE created_at > now() - interval '10 minutes') >= 40 THEN
    RAISE EXCEPTION 'order_limit';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS orders_limit ON public.orders;
CREATE TRIGGER orders_limit BEFORE INSERT ON public.orders FOR EACH ROW EXECUTE FUNCTION public.limit_orders();

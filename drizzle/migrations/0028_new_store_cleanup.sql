-- A new store can never arrive already carrying verification details.
CREATE OR REPLACE FUNCTION public.vendors_clean_new()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.has_role(auth.uid(), 'admin') THEN
    NEW.verified := false;
    NEW.verified_at := NULL;
    NEW.verified_legal_name := NULL;
    NEW.verified_ice := NULL;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS vendors_clean_new ON public.vendors;
CREATE TRIGGER vendors_clean_new BEFORE INSERT ON public.vendors FOR EACH ROW EXECUTE FUNCTION public.vendors_clean_new();

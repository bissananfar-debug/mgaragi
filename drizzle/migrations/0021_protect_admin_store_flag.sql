-- A store owner could mark their own store as "managed by admin", so parts the admin adds
-- under the same name and phone would land in it. Only admins may set that flag.
-- Run in the Supabase SQL editor. Safe to run more than once.
CREATE OR REPLACE FUNCTION public.vendors_protect_managed() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.has_role(auth.uid(), 'admin') THEN
    IF TG_OP = 'INSERT' THEN NEW.managed_by_admin := false;
    ELSE NEW.managed_by_admin := OLD.managed_by_admin; END IF;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS vendors_protect_managed ON public.vendors;
CREATE TRIGGER vendors_protect_managed BEFORE INSERT OR UPDATE ON public.vendors
  FOR EACH ROW EXECUTE FUNCTION public.vendors_protect_managed();

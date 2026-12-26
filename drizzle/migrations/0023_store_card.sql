-- Permanent store link and business card details. Safe to run more than once.
-- Run in the Supabase SQL editor after the earlier migrations.
ALTER TABLE public.vendors
  ADD COLUMN IF NOT EXISTS slug text,
  ADD COLUMN IF NOT EXISTS owner_name text,
  ADD COLUMN IF NOT EXISTS address text,
  ADD COLUMN IF NOT EXISTS specialty text;

ALTER TABLE public.vendors DROP CONSTRAINT IF EXISTS vendors_slug_format;
ALTER TABLE public.vendors ADD CONSTRAINT vendors_slug_format CHECK (slug ~ '^[a-z0-9][a-z0-9-]{2,39}$');
ALTER TABLE public.vendors DROP CONSTRAINT IF EXISTS vendors_card_lengths;
ALTER TABLE public.vendors ADD CONSTRAINT vendors_card_lengths CHECK (length(owner_name) <= 60 AND length(address) <= 120 AND length(specialty) <= 20);
CREATE UNIQUE INDEX IF NOT EXISTS vendors_slug_unique ON public.vendors(slug);

-- These are printed on the card, so they are public.
GRANT SELECT (slug, owner_name, address, specialty) ON public.vendors TO anon, authenticated;

-- A store with a link must open for whoever scans its card, even before its first part.
DROP POLICY IF EXISTS "Stores with a link are public" ON public.vendors;
CREATE POLICY "Stores with a link are public" ON public.vendors FOR SELECT TO anon, authenticated USING (slug IS NOT NULL);

-- Once chosen, the link is on printed cards: only an admin may change it.
CREATE OR REPLACE FUNCTION public.vendors_keep_slug() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF OLD.slug IS NOT NULL AND NEW.slug IS DISTINCT FROM OLD.slug
     AND auth.uid() IS NOT NULL AND NOT public.has_role(auth.uid(), 'admin') THEN
    NEW.slug := OLD.slug;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS vendors_keep_slug ON public.vendors;
CREATE TRIGGER vendors_keep_slug BEFORE UPDATE ON public.vendors FOR EACH ROW EXECUTE FUNCTION public.vendors_keep_slug();

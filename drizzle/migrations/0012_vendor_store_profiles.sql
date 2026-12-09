ALTER TABLE public.vendors ADD COLUMN IF NOT EXISTS cover_url text;
ALTER TABLE public.vendors ADD COLUMN IF NOT EXISTS description text;

GRANT SELECT (cover_url, description) ON public.vendors TO anon, authenticated;

CREATE POLICY "Admin-managed stores are public"
ON public.vendors FOR SELECT TO anon, authenticated
USING (managed_by_admin = true);

COMMENT ON COLUMN public.vendors.cover_url IS 'Public store cover image; never store private verification documents here.';
COMMENT ON COLUMN public.vendors.description IS 'Public store description edited by the store owner or an administrator.';
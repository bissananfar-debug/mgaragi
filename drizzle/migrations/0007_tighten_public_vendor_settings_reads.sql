DROP POLICY IF EXISTS "Vendors are public" ON public.vendors;
CREATE POLICY "Vendors with listings are public" ON public.vendors FOR SELECT TO anon, authenticated
USING (EXISTS (SELECT 1 FROM public.products p WHERE p.vendor_id = vendors.id AND p.active));
CREATE POLICY "Owner reads own store" ON public.vendors FOR SELECT TO authenticated USING (owner_id = auth.uid());
CREATE POLICY "Admins read vendors" ON public.vendors FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'::app_role));
DROP POLICY IF EXISTS "Settings are public" ON public.platform_settings;
CREATE POLICY "Main settings are public" ON public.platform_settings FOR SELECT TO anon, authenticated USING (id = 'main');
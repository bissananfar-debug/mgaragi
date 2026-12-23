-- Confirmed vehicle fitment and part classification. Safe to run more than once.
-- Run in the Supabase SQL editor after the earlier migrations.
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS part_type text,
  ADD COLUMN IF NOT EXISTS position text CHECK (position IN ('front','rear','left','right','front_left','front_right','rear_left','rear_right'));

CREATE TABLE IF NOT EXISTS public.product_fitments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  make text NOT NULL,
  model text NOT NULL,
  year_from int NOT NULL,
  year_to int NOT NULL,
  engines text[] NOT NULL CHECK (cardinality(engines) > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (year_from <= year_to)
);
CREATE INDEX IF NOT EXISTS product_fitments_vehicle_idx ON public.product_fitments (make, model, year_from, year_to);
CREATE INDEX IF NOT EXISTS product_fitments_product_idx ON public.product_fitments (product_id);

CREATE OR REPLACE FUNCTION public.owns_product(_product_id uuid, _user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.products p JOIN public.vendors v ON v.id = p.vendor_id WHERE p.id = _product_id AND v.owner_id = _user_id)
$$;
CREATE OR REPLACE FUNCTION public.product_is_active(_product_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.products WHERE id = _product_id AND active)
$$;
REVOKE EXECUTE ON FUNCTION public.owns_product(uuid, uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.owns_product(uuid, uuid) TO authenticated, service_role;
REVOKE EXECUTE ON FUNCTION public.product_is_active(uuid) FROM public;
GRANT EXECUTE ON FUNCTION public.product_is_active(uuid) TO anon, authenticated, service_role;

GRANT SELECT ON public.product_fitments TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.product_fitments TO authenticated;
GRANT ALL ON public.product_fitments TO service_role;
ALTER TABLE public.product_fitments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Fitments of active products are public" ON public.product_fitments;
CREATE POLICY "Fitments of active products are public" ON public.product_fitments FOR SELECT TO anon, authenticated
  USING (public.product_is_active(product_id));
DROP POLICY IF EXISTS "Vendor manages own fitments" ON public.product_fitments;
CREATE POLICY "Vendor manages own fitments" ON public.product_fitments FOR ALL TO authenticated
  USING (public.owns_product(product_id, (SELECT auth.uid())))
  WITH CHECK (public.owns_product(product_id, (SELECT auth.uid())));
DROP POLICY IF EXISTS "Admins manage fitments" ON public.product_fitments;
CREATE POLICY "Admins manage fitments" ON public.product_fitments FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Vendor operations: order handling, private purchase costs, store avatar.
ALTER TABLE public.vendors ADD COLUMN IF NOT EXISTS avatar_url text;
GRANT SELECT (avatar_url) ON public.vendors TO anon, authenticated;

ALTER TABLE public.order_items
  ADD COLUMN IF NOT EXISTS vendor_status text NOT NULL DEFAULT 'pending'
    CHECK (vendor_status IN ('pending','accepted','rejected','shipped','delivered','returned')),
  ADD COLUMN IF NOT EXISTS vendor_note text,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

-- Purchase cost is private: it lives in its own table, never in the public products table.
CREATE TABLE IF NOT EXISTS public.product_costs (
  product_id uuid PRIMARY KEY REFERENCES public.products(id) ON DELETE CASCADE,
  vendor_id uuid NOT NULL REFERENCES public.vendors(id) ON DELETE CASCADE,
  cost_price numeric(10,2) NOT NULL CHECK (cost_price >= 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.product_costs TO authenticated;
GRANT ALL ON public.product_costs TO service_role;
ALTER TABLE public.product_costs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Vendor reads own costs" ON public.product_costs FOR SELECT TO authenticated USING (public.owns_vendor(vendor_id, auth.uid()));
CREATE POLICY "Vendor inserts own costs" ON public.product_costs FOR INSERT TO authenticated
  WITH CHECK (public.owns_vendor(vendor_id, auth.uid()) AND EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_id AND p.vendor_id = product_costs.vendor_id));
CREATE POLICY "Vendor updates own costs" ON public.product_costs FOR UPDATE TO authenticated
  USING (public.owns_vendor(vendor_id, auth.uid())) WITH CHECK (public.owns_vendor(vendor_id, auth.uid()));

-- Vendors can see return requests that concern their orders.
CREATE POLICY "Vendor reads returns of own orders" ON public.return_requests FOR SELECT TO authenticated USING (public.is_order_vendor(order_id, auth.uid()));

-- The only way a vendor changes an order line. Stock is given back on reject or return.
CREATE OR REPLACE FUNCTION public.vendor_update_order_item(_item_id uuid, _status text, _note text DEFAULT NULL)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE it public.order_items%ROWTYPE;
BEGIN
  SELECT i.* INTO it FROM public.order_items i JOIN public.vendors v ON v.id = i.vendor_id
   WHERE i.id = _item_id AND v.owner_id = auth.uid() FOR UPDATE OF i;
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

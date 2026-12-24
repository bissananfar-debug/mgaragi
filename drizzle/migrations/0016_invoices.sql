-- Electronic invoices: a vendor issues one per order; the buyer opens it through a private link.
CREATE TABLE public.invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE RESTRICT,
  vendor_id uuid NOT NULL REFERENCES public.vendors(id) ON DELETE RESTRICT,
  number text NOT NULL,
  token uuid NOT NULL DEFAULT gen_random_uuid() UNIQUE,
  issued_at timestamptz NOT NULL DEFAULT now(),
  seller jsonb NOT NULL,
  buyer jsonb NOT NULL,
  lines jsonb NOT NULL,
  subtotal numeric(10,2) NOT NULL CHECK (subtotal >= 0),
  extras numeric(10,2) NOT NULL DEFAULT 0 CHECK (extras >= 0),
  total numeric(10,2) NOT NULL CHECK (total >= 0),
  vat_rate numeric(4,2) NOT NULL DEFAULT 0 CHECK (vat_rate BETWEEN 0 AND 100),
  sent_at timestamptz,
  UNIQUE (order_id, vendor_id),
  UNIQUE (vendor_id, number)
);
CREATE TABLE public.invoice_counters (vendor_id uuid NOT NULL REFERENCES public.vendors(id) ON DELETE CASCADE, year int NOT NULL, last int NOT NULL DEFAULT 0, PRIMARY KEY (vendor_id, year));
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoice_counters ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.invoices, public.invoice_counters FROM anon, authenticated;
GRANT SELECT ON public.invoices TO authenticated;
GRANT ALL ON public.invoices, public.invoice_counters TO service_role;
CREATE POLICY "Vendor reads own invoices" ON public.invoices FOR SELECT TO authenticated USING (public.owns_vendor(vendor_id, auth.uid()) OR public.has_role(auth.uid(), 'admin'));

CREATE OR REPLACE FUNCTION public.vendor_issue_invoice(_order_id uuid, _vat_rate numeric DEFAULT 0)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v public.vendors%ROWTYPE; o public.orders%ROWTYPE; inv_id uuid; n int; items jsonb; sub numeric; extra numeric; ver record;
BEGIN
  SELECT * INTO v FROM public.vendors WHERE owner_id = auth.uid();
  IF NOT FOUND THEN RAISE EXCEPTION 'Not allowed'; END IF;
  IF _vat_rate IS NULL OR _vat_rate < 0 OR _vat_rate > 100 THEN RAISE EXCEPTION 'Invalid VAT'; END IF;
  SELECT id INTO inv_id FROM public.invoices WHERE order_id = _order_id AND vendor_id = v.id;
  IF FOUND THEN RETURN inv_id; END IF;
  SELECT * INTO o FROM public.orders WHERE id = _order_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Not found'; END IF;
  SELECT jsonb_agg(jsonb_build_object('name', i.name, 'oem', i.oem, 'qty', i.qty, 'unit_price', i.unit_price) ORDER BY i.name), sum(i.qty * i.unit_price)
    INTO items, sub FROM public.order_items i WHERE i.order_id = _order_id AND i.vendor_id = v.id AND i.vendor_status IN ('accepted', 'shipped', 'delivered');
  IF items IS NULL THEN RAISE EXCEPTION 'Nothing to invoice'; END IF;
  -- Delivery and installation fees belong to the order; they go on the invoice only when this vendor is the only seller.
  extra := CASE WHEN EXISTS (SELECT 1 FROM public.order_items x WHERE x.order_id = _order_id AND x.vendor_id IS DISTINCT FROM v.id) THEN 0 ELSE o.shipping + o.install_fee END;
  SELECT legal_name, ice, rc_number, rc_city INTO ver FROM public.vendor_verifications WHERE vendor_id = v.id AND status = 'approved' ORDER BY created_at DESC LIMIT 1;
  INSERT INTO public.invoice_counters (vendor_id, year, last) VALUES (v.id, extract(year FROM now())::int, 1)
    ON CONFLICT (vendor_id, year) DO UPDATE SET last = public.invoice_counters.last + 1 RETURNING last INTO n;
  INSERT INTO public.invoices (order_id, vendor_id, number, seller, buyer, lines, subtotal, extras, total, vat_rate)
  VALUES (_order_id, v.id, 'FA-' || extract(year FROM now())::int || '-' || lpad(n::text, 4, '0'),
    jsonb_strip_nulls(jsonb_build_object('name', v.name, 'city', v.city, 'phone', v.phone, 'legal_name', ver.legal_name, 'ice', ver.ice, 'rc_number', ver.rc_number, 'rc_city', ver.rc_city)),
    jsonb_strip_nulls(jsonb_build_object('name', o.buyer_name, 'phone', o.phone, 'email', o.buyer_email, 'city', o.city, 'address', o.address, 'order_code', o.code)),
    items, sub, extra, sub + extra, _vat_rate)
  RETURNING id INTO inv_id;
  RETURN inv_id;
END $$;

-- Whoever holds the private link can read that one invoice.
CREATE OR REPLACE FUNCTION public.get_invoice(_token uuid)
RETURNS jsonb LANGUAGE sql SECURITY DEFINER STABLE SET search_path = public AS $$
  SELECT jsonb_build_object('number', number, 'issued_at', issued_at, 'seller', seller, 'buyer', buyer, 'lines', lines, 'subtotal', subtotal, 'extras', extras, 'total', total, 'vat_rate', vat_rate)
  FROM public.invoices WHERE token = _token
$$;

CREATE OR REPLACE FUNCTION public.vendor_mark_invoice_sent(_invoice_id uuid)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  UPDATE public.invoices i SET sent_at = now() WHERE i.id = _invoice_id AND public.owns_vendor(i.vendor_id, auth.uid())
$$;

REVOKE ALL ON FUNCTION public.vendor_issue_invoice(uuid, numeric), public.get_invoice(uuid), public.vendor_mark_invoice_sent(uuid) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.vendor_issue_invoice(uuid, numeric), public.vendor_mark_invoice_sent(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_invoice(uuid) TO anon, authenticated;

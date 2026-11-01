ALTER TABLE public.vendors ADD COLUMN verified_at timestamptz, ADD COLUMN verified_legal_name text, ADD COLUMN verified_ice text;

CREATE OR REPLACE FUNCTION public.vendors_protect_verified() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    NEW.verified := OLD.verified;
    NEW.verified_at := OLD.verified_at;
    NEW.verified_legal_name := OLD.verified_legal_name;
    NEW.verified_ice := OLD.verified_ice;
  END IF;
  RETURN NEW;
END $$;

CREATE TABLE public.vendor_verifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id uuid NOT NULL REFERENCES public.vendors(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL,
  legal_name text NOT NULL CHECK (char_length(legal_name) BETWEEN 2 AND 120),
  ice text NOT NULL CHECK (ice ~ '^[0-9]{15}$'),
  rc_number text NOT NULL CHECK (char_length(rc_number) BETWEEN 1 AND 30),
  rc_city text NOT NULL CHECK (char_length(rc_city) BETWEEN 2 AND 60),
  phone text NOT NULL CHECK (phone ~ '^(\+212|0)[5-7][0-9]{8}$'),
  document_path text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  admin_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  reviewed_at timestamptz
);
CREATE UNIQUE INDEX vendor_verifications_one_pending ON public.vendor_verifications(vendor_id) WHERE status = 'pending';
CREATE INDEX vendor_verifications_vendor_idx ON public.vendor_verifications(vendor_id, created_at DESC);

GRANT SELECT, INSERT ON public.vendor_verifications TO authenticated;
GRANT ALL ON public.vendor_verifications TO service_role;
ALTER TABLE public.vendor_verifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Vendor submits own verification" ON public.vendor_verifications FOR INSERT TO authenticated
  WITH CHECK (owner_id = auth.uid() AND status = 'pending' AND admin_note IS NULL AND reviewed_at IS NULL
    AND document_path LIKE (auth.uid()::text || '/%')
    AND EXISTS (SELECT 1 FROM public.vendors v WHERE v.id = vendor_id AND v.owner_id = auth.uid()));
CREATE POLICY "Vendor reads own verification" ON public.vendor_verifications FOR SELECT TO authenticated USING (owner_id = auth.uid());
CREATE POLICY "Admins read verifications" ON public.vendor_verifications FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE OR REPLACE FUNCTION public.review_vendor_verification(_id uuid, _approve boolean, _note text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r public.vendor_verifications;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'forbidden'; END IF;
  SELECT * INTO r FROM public.vendor_verifications WHERE id = _id FOR UPDATE;
  IF NOT FOUND OR r.status <> 'pending' THEN RAISE EXCEPTION 'not_pending'; END IF;
  IF NOT _approve AND coalesce(btrim(_note), '') = '' THEN RAISE EXCEPTION 'note_required'; END IF;
  UPDATE public.vendor_verifications SET status = CASE WHEN _approve THEN 'approved' ELSE 'rejected' END,
    admin_note = nullif(btrim(_note), ''), reviewed_at = now() WHERE id = _id;
  IF _approve THEN
    UPDATE public.vendors SET verified = true, verified_at = now(), verified_legal_name = r.legal_name, verified_ice = r.ice WHERE id = r.vendor_id;
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.revoke_vendor_verification(_vendor_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'forbidden'; END IF;
  UPDATE public.vendors SET verified = false, verified_at = NULL, verified_legal_name = NULL, verified_ice = NULL WHERE id = _vendor_id;
END $$;
REVOKE EXECUTE ON FUNCTION public.review_vendor_verification(uuid, boolean, text) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.revoke_vendor_verification(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.review_vendor_verification(uuid, boolean, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.revoke_vendor_verification(uuid) TO authenticated;

-- Existing badges were set without documents; reset them so only reviewed sellers show it.
UPDATE public.vendors SET verified = false WHERE verified = true AND verified_at IS NULL;

CREATE POLICY "Vendor uploads own documents" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'vendor-documents' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Vendor reads own documents" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'vendor-documents' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Admins read vendor documents" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'vendor-documents' AND public.has_role(auth.uid(), 'admin'));
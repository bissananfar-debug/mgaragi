-- Customer part requests. Safe to run more than once.
-- Run in the Supabase SQL editor after the earlier migrations.
CREATE TABLE IF NOT EXISTS public.part_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  name text NOT NULL CHECK (length(name) BETWEEN 2 AND 80),
  phone text NOT NULL CHECK (phone ~ '^(\+212|00212|0)[5-7][0-9]{8}$'),
  city text NOT NULL CHECK (length(city) BETWEEN 2 AND 60),
  part text NOT NULL CHECK (length(part) BETWEEN 2 AND 120),
  vehicle text NOT NULL DEFAULT '' CHECK (length(vehicle) <= 120),
  note text NOT NULL DEFAULT '' CHECK (length(note) <= 500),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','closed')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS part_requests_status_idx ON public.part_requests (status, created_at DESC);
ALTER TABLE public.part_requests ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.part_requests FROM anon, authenticated;
GRANT SELECT, UPDATE, DELETE ON public.part_requests TO authenticated;
GRANT ALL ON public.part_requests TO service_role;
DROP POLICY IF EXISTS "Admins manage part requests" ON public.part_requests;
CREATE POLICY "Admins manage part requests" ON public.part_requests FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE OR REPLACE FUNCTION public.request_part(_name text, _phone text, _city text, _part text, _vehicle text, _note text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _digits text := regexp_replace(coalesce(_phone, ''), '[^0-9+]', '', 'g');
BEGIN
  IF (SELECT count(*) FROM public.part_requests WHERE phone = _digits AND created_at > now() - interval '1 day') >= 5
     OR (SELECT count(*) FROM public.part_requests WHERE created_at > now() - interval '10 minutes') >= 30 THEN
    RAISE EXCEPTION 'Too many requests';
  END IF;
  -- Lengths and the phone format are enforced by the table checks.
  INSERT INTO public.part_requests (user_id, name, phone, city, part, vehicle, note)
  VALUES (auth.uid(), btrim(coalesce(_name, '')), _digits, btrim(coalesce(_city, '')),
          btrim(coalesce(_part, '')), btrim(coalesce(_vehicle, '')), btrim(coalesce(_note, '')));
END $$;

-- Public strip: approved requests only, never the customer's name, phone or note.
CREATE OR REPLACE FUNCTION public.public_part_requests()
RETURNS TABLE (id uuid, part text, vehicle text, city text, created_at timestamptz)
LANGUAGE sql SECURITY DEFINER STABLE SET search_path = public AS $$
  SELECT r.id, r.part, r.vehicle, r.city, r.created_at FROM public.part_requests r
  WHERE r.status = 'approved' AND r.created_at > now() - interval '60 days'
  ORDER BY r.created_at DESC LIMIT 30
$$;

-- Contact details are for verified stores and admins only.
CREATE OR REPLACE FUNCTION public.seller_part_requests()
RETURNS TABLE (id uuid, name text, phone text, city text, part text, vehicle text, note text, created_at timestamptz)
LANGUAGE sql SECURITY DEFINER STABLE SET search_path = public AS $$
  SELECT r.id, r.name, r.phone, r.city, r.part, r.vehicle, r.note, r.created_at FROM public.part_requests r
  WHERE r.status = 'approved'
    AND (public.has_role(auth.uid(), 'admin')
      OR EXISTS (SELECT 1 FROM public.vendors v WHERE v.owner_id = auth.uid() AND v.verified))
  ORDER BY r.created_at DESC LIMIT 100
$$;

REVOKE ALL ON FUNCTION public.request_part(text, text, text, text, text, text), public.public_part_requests(), public.seller_part_requests() FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.request_part(text, text, text, text, text, text), public.public_part_requests() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.seller_part_requests() TO authenticated;

-- Support chat: visitors write through functions only; admins read and reply.
CREATE TABLE public.support_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  thread_id uuid NOT NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  name text NOT NULL DEFAULT '' CHECK (length(name) <= 80),
  contact text NOT NULL DEFAULT '' CHECK (length(contact) <= 120),
  body text NOT NULL CHECK (length(body) BETWEEN 1 AND 1000),
  from_admin boolean NOT NULL DEFAULT false,
  read_by_admin boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX support_messages_thread_idx ON public.support_messages (thread_id, created_at);
CREATE INDEX support_messages_inbox_idx ON public.support_messages (from_admin, read_by_admin, created_at DESC);
ALTER TABLE public.support_messages ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.support_messages FROM anon, authenticated;
GRANT SELECT, UPDATE ON public.support_messages TO authenticated;
GRANT ALL ON public.support_messages TO service_role;
CREATE POLICY "Admins read support" ON public.support_messages FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins mark support read" ON public.support_messages FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE OR REPLACE FUNCTION public.support_send(_thread uuid, _name text, _contact text, _body text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF _thread IS NULL OR length(btrim(coalesce(_body, ''))) NOT BETWEEN 1 AND 1000 THEN RAISE EXCEPTION 'Invalid message'; END IF;
  IF auth.uid() IS NULL AND length(btrim(coalesce(_contact, ''))) < 5 THEN RAISE EXCEPTION 'Contact required'; END IF;
  IF (SELECT count(*) FROM public.support_messages WHERE thread_id = _thread AND NOT from_admin AND created_at > now() - interval '1 hour') >= 10
     OR (SELECT count(*) FROM public.support_messages WHERE NOT from_admin AND created_at > now() - interval '1 minute') >= 60 THEN
    RAISE EXCEPTION 'Too many messages';
  END IF;
  IF EXISTS (SELECT 1 FROM public.support_messages WHERE thread_id = _thread AND from_admin) AND NOT EXISTS (SELECT 1 FROM public.support_messages WHERE thread_id = _thread AND NOT from_admin) THEN
    RAISE EXCEPTION 'Invalid thread';
  END IF;
  INSERT INTO public.support_messages (thread_id, user_id, name, contact, body)
  VALUES (_thread, auth.uid(), left(btrim(coalesce(_name, '')), 80), left(btrim(coalesce(_contact, '')), 120), btrim(_body));
END $$;

CREATE OR REPLACE FUNCTION public.support_thread(_thread uuid)
RETURNS TABLE (id uuid, from_admin boolean, body text, created_at timestamptz)
LANGUAGE sql SECURITY DEFINER STABLE SET search_path = public AS $$
  SELECT m.id, m.from_admin, m.body, m.created_at FROM public.support_messages m WHERE m.thread_id = _thread ORDER BY m.created_at LIMIT 200
$$;

CREATE OR REPLACE FUNCTION public.support_reply(_thread uuid, _body text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Not allowed'; END IF;
  IF length(btrim(coalesce(_body, ''))) NOT BETWEEN 1 AND 1000 THEN RAISE EXCEPTION 'Invalid message'; END IF;
  INSERT INTO public.support_messages (thread_id, user_id, body, from_admin, read_by_admin) VALUES (_thread, auth.uid(), btrim(_body), true, true);
END $$;

REVOKE ALL ON FUNCTION public.support_send(uuid, text, text, text), public.support_thread(uuid), public.support_reply(uuid, text) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.support_send(uuid, text, text, text), public.support_thread(uuid) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.support_reply(uuid, text) TO authenticated;

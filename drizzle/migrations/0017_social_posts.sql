-- Record of what was shared to Facebook / Instagram, so a part is never posted twice.
CREATE TABLE public.social_posts (
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  platform text NOT NULL CHECK (platform IN ('facebook', 'instagram')),
  status text NOT NULL CHECK (status IN ('pending', 'posted', 'failed')),
  post_id text,
  error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (product_id, platform)
);
ALTER TABLE public.social_posts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.social_posts FROM anon, authenticated;
GRANT SELECT ON public.social_posts TO authenticated;
GRANT ALL ON public.social_posts TO service_role;
CREATE POLICY "Admins read social posts" ON public.social_posts FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

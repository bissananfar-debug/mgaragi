-- Anonymous visit counter: no cookies, no personal data. A random id kept in the visitor's browser tells new visitors from returning ones.
CREATE TABLE public.visit_days (day date PRIMARY KEY, views bigint NOT NULL DEFAULT 0, visitors bigint NOT NULL DEFAULT 0);
CREATE TABLE public.visit_seen (day date NOT NULL, visitor uuid NOT NULL, hits int NOT NULL DEFAULT 0, PRIMARY KEY (day, visitor));
CREATE TABLE public.visit_pages (day date NOT NULL, page text NOT NULL CHECK (length(page) <= 60), views bigint NOT NULL DEFAULT 0, PRIMARY KEY (day, page));
ALTER TABLE public.visit_days ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.visit_seen ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.visit_pages ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.visit_days, public.visit_seen, public.visit_pages FROM anon, authenticated;
GRANT SELECT ON public.visit_days, public.visit_pages TO authenticated;
GRANT ALL ON public.visit_days, public.visit_seen, public.visit_pages TO service_role;
CREATE POLICY "Admins read visit days" ON public.visit_days FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins read visit pages" ON public.visit_pages FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE OR REPLACE FUNCTION public.track_visit(_visitor uuid, _page text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE d date := (now() AT TIME ZONE 'Africa/Casablanca')::date; fresh boolean; p text;
BEGIN
  IF _visitor IS NULL THEN RETURN; END IF;
  p := left(regexp_replace(coalesce(nullif(_page, ''), '/'), '[^a-zA-Z0-9/_.-]', '', 'g'), 60);
  IF p = '' THEN p := '/'; END IF;
  -- One visitor counts at most 300 page views a day, which limits inflated numbers from scripts.
  WITH s AS (
    INSERT INTO public.visit_seen (day, visitor, hits) VALUES (d, _visitor, 1)
    ON CONFLICT (day, visitor) DO UPDATE SET hits = public.visit_seen.hits + 1 WHERE public.visit_seen.hits < 300
    RETURNING (xmax = 0) AS is_new
  ) SELECT is_new INTO fresh FROM s;
  IF fresh IS NULL THEN RETURN; END IF;
  INSERT INTO public.visit_days (day, views, visitors) VALUES (d, 1, CASE WHEN fresh THEN 1 ELSE 0 END)
  ON CONFLICT (day) DO UPDATE SET views = public.visit_days.views + 1, visitors = public.visit_days.visitors + CASE WHEN fresh THEN 1 ELSE 0 END;
  INSERT INTO public.visit_pages (day, page, views) VALUES (d, p, 1) ON CONFLICT (day, page) DO UPDATE SET views = public.visit_pages.views + 1;
  IF random() < 0.01 THEN DELETE FROM public.visit_seen WHERE day < d - 2; END IF;
END $$;

CREATE OR REPLACE FUNCTION public.get_visit_totals()
RETURNS jsonb LANGUAGE sql SECURITY DEFINER STABLE SET search_path = public AS $$
  SELECT jsonb_build_object('views', coalesce(sum(views), 0), 'visitors_today', coalesce(max(visitors) FILTER (WHERE day = (now() AT TIME ZONE 'Africa/Casablanca')::date), 0)) FROM public.visit_days
$$;

REVOKE ALL ON FUNCTION public.track_visit(uuid, text), public.get_visit_totals() FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.track_visit(uuid, text), public.get_visit_totals() TO anon, authenticated;

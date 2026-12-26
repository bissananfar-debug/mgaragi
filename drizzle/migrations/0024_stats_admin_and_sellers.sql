-- Admin-only visit statistics + search statistics for sellers. Safe to run more than once.
-- Run in the Supabase SQL editor. It replaces 0018_site_visits.sql and 0019_visit_counter.sql.
-- No IP address, name, phone or e-mail is stored.

-- 1) Visits: counted for everybody, readable by admins only.
CREATE TABLE IF NOT EXISTS public.visit_days (day date PRIMARY KEY, views bigint NOT NULL DEFAULT 0, visitors bigint NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS public.visit_seen (day date NOT NULL, visitor uuid NOT NULL, hits int NOT NULL DEFAULT 0, PRIMARY KEY (day, visitor));
CREATE TABLE IF NOT EXISTS public.visit_pages (day date NOT NULL, page text NOT NULL CHECK (length(page) <= 60), views bigint NOT NULL DEFAULT 0, PRIMARY KEY (day, page));
ALTER TABLE public.visit_days ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.visit_seen ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.visit_pages ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.visit_days, public.visit_seen, public.visit_pages FROM anon, authenticated;
GRANT SELECT ON public.visit_days, public.visit_pages TO authenticated;
GRANT ALL ON public.visit_days, public.visit_seen, public.visit_pages TO service_role;
DROP POLICY IF EXISTS "Admins read visit days" ON public.visit_days;
CREATE POLICY "Admins read visit days" ON public.visit_days FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Admins read visit pages" ON public.visit_pages;
CREATE POLICY "Admins read visit pages" ON public.visit_pages FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE OR REPLACE FUNCTION public.track_visit(_visitor uuid, _page text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE d date := (now() AT TIME ZONE 'Africa/Casablanca')::date; fresh boolean; p text;
BEGIN
  IF _visitor IS NULL THEN RETURN; END IF;
  p := left(regexp_replace(coalesce(nullif(_page, ''), '/'), '[^a-zA-Z0-9/_.-]', '', 'g'), 60);
  IF p = '' THEN p := '/'; END IF;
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
REVOKE ALL ON FUNCTION public.track_visit(uuid, text) FROM public;
GRANT EXECUTE ON FUNCTION public.track_visit(uuid, text) TO anon, authenticated;

-- Keep the numbers of the older counter, then close its public functions.
DO $$ BEGIN
  IF to_regclass('public.site_visits') IS NOT NULL THEN
    EXECUTE 'INSERT INTO public.visit_days (day, views) SELECT day, visits FROM public.site_visits ON CONFLICT (day) DO NOTHING';
  END IF;
END $$;
DROP FUNCTION IF EXISTS public.site_visit(boolean);
DROP FUNCTION IF EXISTS public.get_visit_totals();

-- 2) What people search for.
CREATE TABLE IF NOT EXISTS public.search_stats (
  day date NOT NULL,
  kind text NOT NULL CHECK (kind IN ('car', 'term')),
  label text NOT NULL CHECK (length(label) BETWEEN 2 AND 60),
  hits bigint NOT NULL DEFAULT 0,
  PRIMARY KEY (day, kind, label)
);
ALTER TABLE public.search_stats ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.search_stats FROM anon, authenticated;
GRANT ALL ON public.search_stats TO service_role;

CREATE OR REPLACE FUNCTION public.track_search(_kind text, _label text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE d date := (now() AT TIME ZONE 'Africa/Casablanca')::date;
        t text := left(btrim(regexp_replace(coalesce(_label, ''), '\s+', ' ', 'g')), 60);
BEGIN
  IF _kind IS NULL OR _kind NOT IN ('car', 'term') THEN RETURN; END IF;
  IF _kind = 'term' THEN t := lower(t); END IF;
  -- Never keep what looks like an e-mail address or a phone number.
  IF length(t) < 2 OR t LIKE '%@%' OR regexp_replace(t, '[ .()-]', '', 'g') ~ '(\+212|00212|212|0)[5-7][0-9]{8}' THEN RETURN; END IF;
  -- Limit how much a script can fill in one day.
  IF NOT EXISTS (SELECT 1 FROM public.search_stats WHERE day = d AND kind = _kind AND label = t)
     AND (SELECT count(*) FROM public.search_stats WHERE day = d) >= 2000 THEN RETURN; END IF;
  INSERT INTO public.search_stats (day, kind, label, hits) VALUES (d, _kind, t, 1)
  ON CONFLICT (day, kind, label) DO UPDATE SET hits = public.search_stats.hits + 1;
  IF random() < 0.01 THEN DELETE FROM public.search_stats WHERE day < d - 180; END IF;
END $$;
REVOKE ALL ON FUNCTION public.track_search(text, text) FROM public;
GRANT EXECUTE ON FUNCTION public.track_search(text, text) TO anon, authenticated;

-- Totals of the last 90 days, for store owners and admins. No customer details, no store names.
CREATE OR REPLACE FUNCTION public.vendor_insights()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE since date := (now() AT TIME ZONE 'Africa/Casablanca')::date - 90;
        cars jsonb; terms jsonb; ordered jsonb; requested jsonb := '[]'::jsonb;
BEGIN
  IF auth.uid() IS NULL OR NOT (public.has_role(auth.uid(), 'admin') OR EXISTS (SELECT 1 FROM public.vendors WHERE owner_id = auth.uid())) THEN
    RAISE EXCEPTION 'forbidden';
  END IF;
  SELECT coalesce(jsonb_agg(x), '[]'::jsonb) INTO cars FROM (
    SELECT label, sum(hits) AS hits FROM public.search_stats WHERE kind = 'car' AND day >= since GROUP BY label ORDER BY 2 DESC, 1 LIMIT 10) x;
  -- A word typed only once is not shown.
  SELECT coalesce(jsonb_agg(x), '[]'::jsonb) INTO terms FROM (
    SELECT label, sum(hits) AS hits FROM public.search_stats WHERE kind = 'term' AND day >= since GROUP BY label HAVING sum(hits) >= 2 ORDER BY 2 DESC, 1 LIMIT 10) x;
  SELECT coalesce(jsonb_agg(x), '[]'::jsonb) INTO ordered FROM (
    SELECT min(i.name) AS label, sum(i.qty) AS hits FROM public.order_items i JOIN public.orders o ON o.id = i.order_id
    WHERE o.created_at >= since GROUP BY lower(btrim(i.name)) ORDER BY 2 DESC, 1 LIMIT 10) x;
  -- Only requests the admin has already reviewed.
  IF to_regclass('public.part_requests') IS NOT NULL THEN
    SELECT coalesce(jsonb_agg(x), '[]'::jsonb) INTO requested FROM (
      SELECT min(r.part) AS label, count(*) AS hits FROM public.part_requests r
      WHERE r.status <> 'pending' AND r.created_at >= since GROUP BY lower(btrim(r.part)) ORDER BY 2 DESC, 1 LIMIT 10) x;
  END IF;
  RETURN jsonb_build_object('cars', cars, 'terms', terms, 'ordered', ordered, 'requested', requested);
END $$;
REVOKE ALL ON FUNCTION public.vendor_insights() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.vendor_insights() TO authenticated;

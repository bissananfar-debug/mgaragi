-- Where visitors come from. Safe to run more than once. Run in the Supabase SQL editor.
-- One number per day and source: no IP address and no personal data.
CREATE TABLE IF NOT EXISTS public.visit_sources (
  day date NOT NULL,
  source text NOT NULL CHECK (source IN ('facebook','instagram','whatsapp','google','tiktok','youtube','card','direct','other')),
  visits bigint NOT NULL DEFAULT 0,
  PRIMARY KEY (day, source)
);
ALTER TABLE public.visit_sources ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.visit_sources FROM anon, authenticated;
GRANT ALL ON public.visit_sources TO service_role;

CREATE OR REPLACE FUNCTION public.log_visit_source(_source text)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  INSERT INTO public.visit_sources (day, source, visits)
  VALUES ((now() AT TIME ZONE 'Africa/Casablanca')::date,
          CASE WHEN _source IN ('facebook','instagram','whatsapp','google','tiktok','youtube','card','direct') THEN _source ELSE 'other' END, 1)
  ON CONFLICT (day, source) DO UPDATE SET visits = visit_sources.visits + 1
$$;

CREATE OR REPLACE FUNCTION public.admin_visit_sources()
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'forbidden'; END IF;
  RETURN coalesce((SELECT jsonb_agg(jsonb_build_object('source', source, 'week', week, 'month', month) ORDER BY month DESC)
    FROM (SELECT source,
            coalesce(sum(visits) FILTER (WHERE day > (now() AT TIME ZONE 'Africa/Casablanca')::date - 7), 0) AS week,
            sum(visits) AS month
          FROM public.visit_sources WHERE day > (now() AT TIME ZONE 'Africa/Casablanca')::date - 30
          GROUP BY source) t), '[]'::jsonb);
END $$;

REVOKE ALL ON FUNCTION public.log_visit_source(text), public.admin_visit_sources() FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.log_visit_source(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_visit_sources() TO authenticated;

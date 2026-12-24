-- Visitor counter. Safe to run more than once.
-- Run in the Supabase SQL editor after the earlier migrations.
-- Stores one number per day only: no IP address and no personal data.
CREATE TABLE IF NOT EXISTS public.site_visits (
  day date PRIMARY KEY,
  visits bigint NOT NULL DEFAULT 0
);
ALTER TABLE public.site_visits ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.site_visits FROM anon, authenticated;
GRANT ALL ON public.site_visits TO service_role;

-- The only way in for visitors: add at most one visit, and read the totals.
CREATE OR REPLACE FUNCTION public.site_visit(_count boolean DEFAULT false)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE today date := (now() AT TIME ZONE 'Africa/Casablanca')::date;
BEGIN
  IF _count THEN
    INSERT INTO public.site_visits (day, visits) VALUES (today, 1)
    ON CONFLICT (day) DO UPDATE SET visits = site_visits.visits + 1;
  END IF;
  RETURN jsonb_build_object(
    'total', coalesce((SELECT sum(visits) FROM public.site_visits), 0),
    'today', coalesce((SELECT visits FROM public.site_visits WHERE day = today), 0));
END $$;
REVOKE ALL ON FUNCTION public.site_visit(boolean) FROM public;
GRANT EXECUTE ON FUNCTION public.site_visit(boolean) TO anon, authenticated;

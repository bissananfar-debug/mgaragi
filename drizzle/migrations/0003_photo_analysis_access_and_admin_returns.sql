GRANT UPDATE ON public.return_requests TO authenticated;
CREATE TABLE public.ai_feature_state (id text PRIMARY KEY, denied boolean NOT NULL DEFAULT false, message text, updated_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.ai_feature_state TO authenticated;
GRANT ALL ON public.ai_feature_state TO service_role;
ALTER TABLE public.ai_feature_state ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed in reads photo feature status" ON public.ai_feature_state FOR SELECT TO authenticated USING (id = 'part-photo-analysis');
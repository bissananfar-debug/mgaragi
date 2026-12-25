-- Phone notifications (Web Push). Safe to run more than once.
-- Run in the Supabase SQL editor. Only the server (service role) can read or write these tables.
CREATE TABLE IF NOT EXISTS public.push_config (
  id text PRIMARY KEY,
  public_key text NOT NULL,
  private_jwk jsonb NOT NULL
);
CREATE TABLE IF NOT EXISTS public.push_subscriptions (
  endpoint text PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  p256dh text NOT NULL,
  auth text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS push_subscriptions_user ON public.push_subscriptions(user_id);
ALTER TABLE public.push_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.push_config, public.push_subscriptions FROM anon, authenticated;
GRANT ALL ON public.push_config, public.push_subscriptions TO service_role;

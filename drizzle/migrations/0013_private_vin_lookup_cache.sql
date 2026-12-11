CREATE TABLE public.vin_cache (vin_hash text PRIMARY KEY, make text NOT NULL, model text NOT NULL, year integer, engine text, source text NOT NULL DEFAULT 'nhtsa', fetched_at timestamptz NOT NULL DEFAULT now());
GRANT ALL ON public.vin_cache TO service_role;
ALTER TABLE public.vin_cache ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.vin_cache IS 'Server-only shared cache; SHA-256 VIN fingerprints, no personal documents or raw VINs. Vehicle identification is not fitment verification.';
/** Pure helpers shared by deployment configuration and regression tests. */
export function resolveHostingPreset(env: Record<string, string | undefined>): string | undefined {
  if (env['LOVABLE_NITRO_PRESET']) return undefined;
  if (env['NITRO_PRESET']?.trim()) return env['NITRO_PRESET'].trim();
  if (env['VERCEL'] === "1") return "vercel";
  if (env['NETLIFY'] === "true") return "netlify";
  return undefined;
}

export function missingBrowserConfiguration(env: Record<string, unknown>): string[] {
  return ["VITE_SUPABASE_URL", "VITE_SUPABASE_PUBLISHABLE_KEY"].filter(
    (name) => typeof env[name] !== "string" || !String(env[name]).trim(),
  );
}

export function missingServerConfiguration(env: Record<string, unknown>): string[] {
  return ["SUPABASE_URL", "SUPABASE_PUBLISHABLE_KEY"].filter(
    (name) => typeof env[name] !== "string" || !String(env[name]).trim(),
  );
}
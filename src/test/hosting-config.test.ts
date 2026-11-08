import { describe, expect, it } from "vitest";
import { missingBrowserConfiguration, missingServerConfiguration, resolveHostingPreset } from "@/lib/hosting-config";

describe("External hosting configuration", () => {
  it("selects Vercel on Vercel", () => {
    expect(resolveHostingPreset({ VERCEL: "1" })).toBe("vercel");
  });
  it("selects Netlify on Netlify", () => {
    expect(resolveHostingPreset({ NETLIFY: "true" })).toBe("netlify");
  });
  it("honors an explicit external target", () => {
    expect(resolveHostingPreset({ VERCEL: "1", NITRO_PRESET: "netlify" })).toBe("netlify");
  });
  it("preserves Lovable's managed deployment target", () => {
    expect(resolveHostingPreset({ LOVABLE_NITRO_PRESET: "cloudflare-module", VERCEL: "1" })).toBeUndefined();
  });
  it("keeps the default when no external host is selected", () => {
    expect(resolveHostingPreset({})).toBeUndefined();
  });
  it("reports missing browser settings, including blank values", () => {
    expect(missingBrowserConfiguration({ VITE_SUPABASE_URL: " " })).toEqual(["VITE_SUPABASE_URL", "VITE_SUPABASE_PUBLISHABLE_KEY"]);
  });
  it("does not accept browser settings as server configuration", () => {
    expect(missingServerConfiguration({ VITE_SUPABASE_URL: "https://example.test", VITE_SUPABASE_PUBLISHABLE_KEY: "public-test-key" })).toEqual(["SUPABASE_URL", "SUPABASE_PUBLISHABLE_KEY"]);
  });
  it("accepts complete browser and server configuration", () => {
    expect(missingBrowserConfiguration({ VITE_SUPABASE_URL: "https://example.test", VITE_SUPABASE_PUBLISHABLE_KEY: "public-test-key" })).toEqual([]);
    expect(missingServerConfiguration({ SUPABASE_URL: "https://example.test", SUPABASE_PUBLISHABLE_KEY: "public-test-key" })).toEqual([]);
  });
});
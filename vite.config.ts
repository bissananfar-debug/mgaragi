// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import { resolveHostingPreset } from "./src/lib/hosting-config";

const hostingPreset = resolveHostingPreset(process.env);

export default defineConfig({
  // Leave managed Lovable builds alone; target the external host when detected.
  nitro: hostingPreset
    ? {
        preset: hostingPreset,
        // Fixed Worker name, so Cloudflare Workers Builds can match it.
        ...(hostingPreset.startsWith("cloudflare") ? { cloudflare: { wrangler: { name: "garagima", keep_vars: true } } as never } : {}),
      }
    : true,
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
});

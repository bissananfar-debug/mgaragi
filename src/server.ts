import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";
import { missingServerConfiguration } from "./lib/hosting-config";
import { serveProductImage } from "./lib/inline-images";
import { publicClient } from "./lib/public-client";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return response;

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as { unhandled?: unknown; message?: unknown };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

// Public (publishable) values baked in at build time let external hosts run without
// re-entering them as runtime settings. Never fall back for secret keys.
if (typeof process !== "undefined") {
  process.env['SUPABASE_URL'] ||= import.meta.env['VITE_SUPABASE_URL'];
  process.env['SUPABASE_PUBLISHABLE_KEY'] ||= import.meta.env['VITE_SUPABASE_PUBLISHABLE_KEY'];
}

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    try {
      const missing = missingServerConfiguration(process.env);
      if (missing.length) {
        // Log only setting names, never their values or credentials.
        console.error(`Garagi hosting configuration missing: ${missing.join(', ')}`);
        return new Response(renderErrorPage(true), {
          status: 503,
          headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
        });
      }
      // Temporary diagnostic: public data only, no keys. Remove once the home page is fixed.
      if (new URL(request.url).pathname === "/health-market") {
        const start = Date.now();
        const { data, error } = await publicClient()!.from("products").select("id, vendor_id, name_fr, name_ar, brand, oem, category, condition, price, old_price, stock, fits, specs, image_url, vehicle_type, vendors(id, name, city, verified, verified_at, phone, whatsapp, cover_url, description)").eq("active", true).order("created_at", { ascending: false });
        return Response.json({ host: new URL(process.env["SUPABASE_URL"]!).host, count: data?.length ?? 0, error: error?.message ?? null, ms: Date.now() - start, kb: Math.round(JSON.stringify(data ?? []).length / 1024) }, { headers: { "cache-control": "no-store" } });
      }
      const image = await serveProductImage(request, async (id) => {
        const { data } = await publicClient()!.from("products").select("image_url, specs").eq("id", id).eq("active", true).maybeSingle();
        return data;
      });
      if (image) return image;
      const handler = await getServerEntry();
      const response = await handler.fetch(request, env, ctx);
      return await normalizeCatastrophicSsrResponse(response);
    } catch (error) {
      console.error(error);
      return new Response(renderErrorPage(), {
        status: 500,
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }
  },
};

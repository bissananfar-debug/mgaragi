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
      // Temporary diagnostic, no secrets in the output. Remove once the AI works.
      if (new URL(request.url).pathname === "/health-ai") {
        const key = process.env["GEMINI_API_KEY"];
        let upstream: unknown = null;
        if (key) {
          const res = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent", {
            method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": key },
            body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: "Reply with the single word: ok" }] }], generationConfig: { maxOutputTokens: 16 } }),
          });
          const body = (await res.json().catch(() => ({}))) as { error?: { status?: string; message?: string } };
          upstream = { httpStatus: res.status, status: body.error?.status ?? "OK", message: body.error?.message?.slice(0, 160) ?? null };
        }
        return Response.json({ geminiKeyPresent: Boolean(key), keyLength: key?.length ?? 0, serviceRoleKeyPresent: Boolean(process.env["SUPABASE_SERVICE_ROLE_KEY"]), upstream }, { headers: { "cache-control": "no-store" } });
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

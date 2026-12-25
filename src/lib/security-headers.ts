// Browser protections added to every page served by the app. Lovable may still frame the site for its preview.
const HEADERS: Record<string, string> = {
  "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin",
  "strict-transport-security": "max-age=31536000",
  "content-security-policy": "frame-ancestors 'self' https://*.lovable.app https://*.lovable.dev https://*.lovableproject.com; base-uri 'self'; object-src 'none'",
};

export function withSecurityHeaders(response: Response): Response {
  const headers = new Headers(response.headers);
  for (const [name, value] of Object.entries(HEADERS)) if (!headers.has(name)) headers.set(name, value);
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

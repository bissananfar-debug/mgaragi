// Browser protections added to every page served by the app. No other site may show ours inside a frame.
const HEADERS: Record<string, string> = {
  "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin",
  "strict-transport-security": "max-age=31536000",
  "x-frame-options": "SAMEORIGIN",
  // Google sign-in opens a window of its own, so popups stay allowed.
  "cross-origin-opener-policy": "same-origin-allow-popups",
  // Features the site never uses are switched off for every page.
  "permissions-policy": "geolocation=(), microphone=(), payment=(), usb=()",
  "content-security-policy": "frame-ancestors 'self'; base-uri 'self'; object-src 'none'",
};

export function withSecurityHeaders(response: Response): Response {
  const headers = new Headers(response.headers);
  for (const [name, value] of Object.entries(HEADERS)) if (!headers.has(name)) headers.set(name, value);
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

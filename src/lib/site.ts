export const SITE_URL = 'https://www.garagima.com';

/** The apex domain redirects to www, so Google sees one address per page (the canonical tags already use www). */
export function canonicalRedirect(request: Request): Response | null {
  const url = new URL(request.url);
  if (url.hostname !== new URL(SITE_URL).hostname.replace(/^www\./, '')) return null;
  return Response.redirect(`${SITE_URL}${url.pathname}${url.search}`, 301);
}

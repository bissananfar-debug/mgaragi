import { carPaths } from './car-pages';
import { LEGAL_LINKS } from './legal';
import { SITE_URL } from './site';

type Row = { id: string; vendor_id: string; name_fr?: string; fits?: string[] | null; stock?: number; vendors?: { city: string | null } | null };

export function buildSitemap(rows: Row[]): string {
  const paths = [
    '/', '/app', '/about', '/faq', '/guide', '/catalog', '/parts', '/requests', '/pieces',
    ...carPaths(rows.filter((r) => r.stock !== 0).map((r) => ({ name: r.name_fr ?? '', fits: r.fits ?? [], city: r.vendors?.city ?? '' }))),
    ...LEGAL_LINKS.map((l) => `/legal/${l.page}`),
    ...rows.map((r) => `/product/${r.id}`),
    ...[...new Set(rows.map((r) => r.vendor_id))].map((id) => `/store/${id}`),
  ];
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.map((p) => `<url><loc>${SITE_URL}${encodeURI(p).replace(/&/g, '&amp;')}</loc></url>`).join('\n')}\n</urlset>\n`;
}

export async function serveSitemap(request: Request, load: () => Promise<Row[] | null>): Promise<Response | null> {
  if (new URL(request.url).pathname !== '/sitemap.xml') return null;
  try {
    return new Response(buildSitemap((await load()) ?? []), { headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=3600' } });
  } catch (e) {
    console.error('Sitemap unavailable', e instanceof Error ? e.message.slice(0, 200) : e);
    return new Response('Sitemap unavailable', { status: 503 });
  }
}

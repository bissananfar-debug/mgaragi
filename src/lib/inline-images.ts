// Photos are stored in the database as base64 data URLs. Sending them inside the
// product list makes it very large, so the list carries short links instead.
import { thumbUrl } from './thumbs';

type Row = { id: string; image_url?: string | null; specs?: unknown };

const gallery = (specs: unknown): string[] => {
  const g = (specs as { gallery?: unknown } | null)?.gallery;
  return Array.isArray(g) ? g.filter((x): x is string => typeof x === 'string') : [];
};
const link = (id: string, src: string, n: number | 'main') =>
  src.startsWith('data:') ? `/product-image/${id}/${n}?v=${src.length}` : src;

export function lightImages<T extends Row>(row: T): T {
  const images = gallery(row.specs);
  return {
    ...row,
    image_url: row.image_url ? link(row.id, row.image_url, 'main') : row.image_url,
    specs: images.length ? { ...(row.specs as object), gallery: images.map((src, i) => link(row.id, src, i)) } : row.specs,
  };
}

export async function serveProductImage(request: Request, load: (id: string) => Promise<Omit<Row, 'id'> | null>): Promise<Response | null> {
  const match = new URL(request.url).pathname.match(/^\/product-image\/([0-9a-f-]{36})\/(main|thumb|\d)$/i);
  if (!match) return null;
  const row = await load(match[1]!);
  const kind = match[2]!;
  let src = kind === 'main' || kind === 'thumb' ? row?.image_url : gallery(row?.specs)[Number(kind)];
  if (src && kind === 'thumb') src = thumbUrl(src);
  if (src?.startsWith('https://')) return new Response(null, { status: 302, headers: { location: src, 'cache-control': 'public, max-age=300' } });
  const data = src?.match(/^data:(image\/(?:jpeg|png|webp));base64,(.+)$/);
  if (!data) return new Response('Not found', { status: 404 });
  const bytes = Uint8Array.from(atob(data[2]!), (c) => c.charCodeAt(0));
  return new Response(bytes, { headers: { 'content-type': data[1]!, 'cache-control': 'public, max-age=300', 'x-content-type-options': 'nosniff',
    // Browsers refuse to show these photos inside other websites.
    'cross-origin-resource-policy': 'same-site' } });
}

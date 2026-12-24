// Posting to a Facebook Page and its linked Instagram account through the Meta Graph API.
// The network and the access token are injected so this file stays easy to test.
export type SocialConfig = { pageId?: string | undefined; pageToken?: string | undefined; igUserId?: string | undefined; version: string };
export type SocialProduct = { id: string; name_fr: string; name_ar?: string | null; brand: string; oem: string; price: number; old_price?: number | null; vendor?: string | null; city?: string | null };
type Fetcher = typeof fetch;

// Error texts can echo what was sent, so anything that looks like a Meta token is removed.
export const redact = (text: string) => text.replace(/EAA[A-Za-z0-9_-]{10,}/g, '•••');
const numericId = (value: string | undefined) => (value && /^\d+$/.test(value.trim()) ? value.trim() : undefined);

type PageInfo = { id?: string; name?: string; access_token?: string; instagram_business_account?: { id?: string; username?: string } };
export type SocialAccount = { pageId: string; pageName: string; pageToken: string; igUserId?: string | undefined; igName?: string | undefined };

// Works out the Page and Instagram ids from the token alone. Accepts a Page token or a User token.
export async function resolveAccount(fetcher: Fetcher, cfg: SocialConfig): Promise<SocialAccount> {
  const token = (cfg.pageToken ?? '').trim().replace(/^["']|["']$/g, '');
  if (!token) throw new Error('META_PAGE_TOKEN missing');
  const get = async (path: string, fields: string) => {
    const response = await fetcher(`https://graph.facebook.com/${cfg.version}/${path}?${new URLSearchParams({ fields, access_token: token })}`);
    const body = (await response.json().catch(() => ({}))) as PageInfo & { data?: PageInfo[]; error?: { message?: string; code?: number } };
    if (!response.ok || body.error) throw new Error(redact(`${body.error?.code ?? response.status}: ${body.error?.message ?? 'Graph API error'}`).slice(0, 160));
    return body;
  };
  const wanted = numericId(cfg.pageId);
  const account = (page: PageInfo, pageToken: string): SocialAccount => ({
    pageId: page.id!, pageName: page.name ?? page.id!, pageToken,
    igUserId: page.instagram_business_account?.id ?? numericId(cfg.igUserId), igName: page.instagram_business_account?.username,
  });
  const fields = 'id,name,instagram_business_account{id,username}';
  // A User token lists its pages, each with its own Page token. A Page token has no such list.
  const list = await get('me/accounts', `access_token,${fields}`).then((b) => b.data ?? [], () => null);
  if (list?.length) {
    const page = list.find((p) => p.id === wanted) ?? (list.length === 1 ? list[0] : undefined);
    if (!page?.id || !page.access_token) throw new Error('Several pages: set META_PAGE_ID to the number of your page');
    return account(page, page.access_token);
  }
  if (list) throw new Error('This token manages no page: allow your page when generating it');
  const me = await get('me', fields);
  if (!me.id) throw new Error('Unreadable token');
  return account(me, token);
}

const clean = (text: string) => text.replace(/\s+/g, ' ').trim();
const money = (n: number) => `${new Intl.NumberFormat('fr-MA', { maximumFractionDigits: 0 }).format(n)} MAD`;

export function buildCaption(p: SocialProduct, link: string): string {
  const lines = [
    `🔧 ${clean(p.name_fr)}`,
    p.name_ar ? clean(p.name_ar) : '',
    `${p.brand} · Réf. ${p.oem}`,
    `💰 ${money(p.price)}${p.old_price && p.old_price > p.price ? ` (au lieu de ${money(p.old_price)})` : ''}`,
    p.vendor ? `📍 ${p.vendor}${p.city ? ` — ${p.city}` : ''}` : '',
    '🚚 Livraison partout au Maroc · الدفع عند الاستلام',
    `🛒 ${link}`,
    '',
    '#garagi #piecesauto #pieces_detachees #maroc #automobile',
  ];
  return lines.filter((line, i) => line !== '' || i === lines.length - 2).join('\n').slice(0, 1800);
}

/** Instagram only accepts a public HTTPS JPEG. */
export const isPublicJpeg = (url: string | null | undefined): url is string => Boolean(url && /^https:\/\//.test(url) && /\.(jpe?g)(\?|$)/i.test(url));

async function graph(fetcher: Fetcher, cfg: SocialConfig, path: string, params: Record<string, string>, method: 'POST' | 'GET' = 'POST') {
  const url = `https://graph.facebook.com/${cfg.version}/${path}`;
  const response = method === 'GET' ? await fetcher(`${url}?${new URLSearchParams(params)}`) : await fetcher(url, { method, body: new URLSearchParams(params) });
  const body = (await response.json().catch(() => ({}))) as { id?: string; post_id?: string; status_code?: string; error?: { message?: string; code?: number } };
  if (!response.ok || body.error) throw new Error(redact(`${body.error?.code ?? response.status}: ${String(body.error?.message ?? 'Graph API error')}`).slice(0, 160));
  return body;
}

export async function postToFacebook(fetcher: Fetcher, cfg: SocialConfig, imageUrl: string, caption: string) {
  if (!cfg.pageId || !cfg.pageToken) throw new Error('Facebook not configured');
  const body = await graph(fetcher, cfg, `${cfg.pageId}/photos`, { url: imageUrl, caption, published: 'true', access_token: cfg.pageToken });
  return body.post_id ?? body.id ?? '';
}

export async function postToInstagram(fetcher: Fetcher, cfg: SocialConfig, imageUrl: string, caption: string, wait: (ms: number) => Promise<void> = ms => new Promise(r => setTimeout(r, ms))) {
  if (!cfg.igUserId || !cfg.pageToken) throw new Error('Instagram not configured');
  if (!isPublicJpeg(imageUrl)) throw new Error('Instagram needs a public JPEG photo');
  const container = await graph(fetcher, cfg, `${cfg.igUserId}/media`, { image_url: imageUrl, caption, access_token: cfg.pageToken });
  for (let attempt = 0; attempt < 6; attempt++) {
    const status = await graph(fetcher, cfg, container.id!, { fields: 'status_code', access_token: cfg.pageToken }, 'GET');
    if (status.status_code === 'FINISHED') break;
    if (status.status_code === 'ERROR' || status.status_code === 'EXPIRED') throw new Error(`Instagram container ${status.status_code}`);
    if (attempt === 5) throw new Error('Instagram container not ready');
    await wait(1500);
  }
  const published = await graph(fetcher, cfg, `${cfg.igUserId}/media_publish`, { creation_id: container.id!, access_token: cfg.pageToken });
  return published.id ?? '';
}

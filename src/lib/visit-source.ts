// Where a visit came from: a ?src= or ?utm_source= tag first, then the previous page.
export const SOURCES = {
  facebook: { ar: 'فيسبوك', fr: 'Facebook' },
  instagram: { ar: 'إنستغرام', fr: 'Instagram' },
  whatsapp: { ar: 'واتساب', fr: 'WhatsApp' },
  google: { ar: 'Google', fr: 'Google' },
  tiktok: { ar: 'تيك توك', fr: 'TikTok' },
  youtube: { ar: 'يوتيوب', fr: 'YouTube' },
  card: { ar: 'بطاقة أو رابط متجر', fr: 'Carte ou lien de boutique' },
  direct: { ar: 'مباشر أو غير معروف', fr: 'Direct ou inconnu' },
  other: { ar: 'مواقع أخرى', fr: 'Autres sites' },
} as const;
export type Source = keyof typeof SOURCES;

const HOSTS: [RegExp, Source][] = [
  [/(^|\.)(facebook\.com|fb\.com|fb\.me|messenger\.com)$/, 'facebook'],
  [/(^|\.)instagram\.com$/, 'instagram'],
  [/(^|\.)(whatsapp\.com|wa\.me)$/, 'whatsapp'],
  [/(^|\.)google\.[a-z.]+$/, 'google'],
  [/(^|\.)tiktok\.com$/, 'tiktok'],
  [/(^|\.)(youtube\.com|youtu\.be)$/, 'youtube'],
];

export function visitSource(href: string, referrer: string): Source {
  const url = new URL(href);
  const tag = (url.searchParams.get('src') ?? url.searchParams.get('utm_source') ?? '').toLowerCase();
  if (tag === 'fb') return 'facebook';
  if (tag === 'ig') return 'instagram';
  if (tag in SOURCES) return tag as Source;
  // Facebook adds this to outgoing links even when it hides the previous page.
  if (url.searchParams.has('fbclid')) return 'facebook';
  let host = '';
  try { host = referrer ? new URL(referrer).hostname : ''; } catch { /* not an address */ }
  // A store's own address with no other trace comes from its card or a shared link.
  if (!host || host === url.hostname) return url.pathname.startsWith('/s/') ? 'card' : 'direct';
  return HOSTS.find(([pattern]) => pattern.test(host))?.[1] ?? 'other';
}

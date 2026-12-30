import { isValidOem } from './oem';

export type OemState = 'ok' | 'missing' | 'doubtful';

/** Empty means no reference was given; a filled but made-up reference is doubtful. */
export function classifyOem(oem: string | null | undefined): OemState {
  if (!(oem ?? '').trim()) return 'missing';
  return isValidOem(oem) ? 'ok' : 'doubtful';
}

/** The main photo first, then the gallery, without duplicates. */
export function collectImages(imageUrl: string | null, specs: unknown, max = 3): string[] {
  const gallery = (specs as { gallery?: unknown } | null)?.gallery;
  const all = [imageUrl, ...(Array.isArray(gallery) ? gallery : [])].filter((value): value is string => typeof value === 'string' && value.length > 0);
  return [...new Set(all)].slice(0, max);
}

/** The server only downloads photos from the site's own storage, never from an address typed by someone else. */
export function isOwnStorageUrl(url: string, supabaseUrl: string | undefined): boolean {
  try {
    if (!supabaseUrl) return false;
    const target = new URL(url);
    return target.protocol === 'https:' && target.host === new URL(supabaseUrl).host && target.pathname.startsWith('/storage/v1/object/public/');
  } catch { return false; }
}

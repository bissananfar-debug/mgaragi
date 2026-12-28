import { SITE_URL } from './site';

export type Channel = 'whatsapp' | 'facebook';

/** Public address of a page. The ?src tag lets the admin see where visitors came from. */
export function shareLink(path: string, channel?: Channel): string {
  const url = new URL(path, SITE_URL);
  if (channel) url.searchParams.set('src', channel);
  return url.toString();
}

export const whatsappShare = (text: string, path: string) =>
  `https://wa.me/?text=${encodeURIComponent(`${text}\n${shareLink(path, 'whatsapp')}`)}`;

export const facebookShare = (path: string) =>
  `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareLink(path, 'facebook'))}`;

export function photoFileName(type: string): string {
  const ext = type === 'image/png' ? 'png' : type === 'image/webp' ? 'webp' : 'jpg';
  return `garagi.${ext}`;
}

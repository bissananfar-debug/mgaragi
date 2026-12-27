import { describe, expect, it } from 'vitest';
import { visitSource } from '@/lib/visit-source';
import { buyerNotice } from '@/lib/order-notice';

describe('visit source', () => {
  const site = 'https://garagima.example/';
  it('prefers the tag, then the previous page', () => {
    expect(visitSource(`${site}?src=whatsapp`, 'https://www.google.com/')).toBe('whatsapp');
    expect(visitSource(`${site}?fbclid=x`, '')).toBe('facebook');
    expect(visitSource(site, 'https://l.facebook.com/l.php')).toBe('facebook');
    expect(visitSource(site, 'https://www.google.co.ma/')).toBe('google');
    expect(visitSource(site, `${site}catalog`)).toBe('direct');
    expect(visitSource(site, 'https://notfacebook.com/')).toBe('other');
  });
});

describe('buyer message', () => {
  const line = { code: 'PM-1', buyer: 'Ali', phone: '0612345678', part: 'Phare', qty: 1, store: 'Amine', origin: 'https://g.ma' };
  it('is ready for WhatsApp with the tracking link', () => {
    const text = decodeURIComponent(buyerNotice({ ...line, status: 'shipped', carrier: 'amana' }));
    expect(text).toContain('wa.me/212612345678');
    expect(text).toContain('https://g.ma/track?code=PM-1');
    expect(text).toContain('amana');
  });
  it('sends nothing for a status with no message', () => {
    expect(buyerNotice({ ...line, status: 'returned' })).toBe('');
  });
});

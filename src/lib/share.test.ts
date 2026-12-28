import { describe, expect, it } from 'vitest';
import { facebookShare, photoFileName, shareLink, whatsappShare } from './share';
import { visitSource } from './visit-source';

describe('share links', () => {
  it('always points to the www site', () => {
    expect(shareLink('/product/abc')).toBe('https://www.garagima.com/product/abc');
  });

  it('is counted under the right source by the visit counter', () => {
    for (const channel of ['whatsapp', 'facebook'] as const) {
      expect(visitSource(shareLink('/store/1', channel), '')).toBe(channel);
    }
  });

  it('keeps Arabic text and the address intact', () => {
    const text = new URL(whatsappShare('مرآة & باب', '/product/abc')).searchParams.get('text');
    expect(text).toBe('مرآة & باب\nhttps://www.garagima.com/product/abc?src=whatsapp');
    expect(new URL(facebookShare('/store/1')).searchParams.get('u')).toBe('https://www.garagima.com/store/1?src=facebook');
  });

  it('names the photo after its type', () => {
    expect([photoFileName('image/png'), photoFileName('image/webp'), photoFileName('image/jpeg')]).toEqual(['garagi.png', 'garagi.webp', 'garagi.jpg']);
  });
});

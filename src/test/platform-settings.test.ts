import { describe, it, expect } from 'vitest';
import { normalizeSettings, enabledCarriers, carrierFee } from '@/lib/platform-settings';

describe('platform settings', () => {
  it('install can be switched off by admin', () => {
    expect(normalizeSettings({ install: false }).install).toBe(false);
  });
  it('card and wallet stay off because they are not connected', () => {
    const s = normalizeSettings({ payments: { cod: true, card: true, wallet: true } });
    expect(s.payments.card).toBe(false);
    expect(s.payments.wallet).toBe(false);
  });
  it('disabled carriers are hidden', () => {
    expect(enabledCarriers(normalizeSettings({ carriers: { amana: false } })).map(c => c.id)).toEqual(['ghazala', 'ctm', 'cathedis']);
  });
  it('carrier fee = fixed base + variable per extra piece', () => {
    const st = normalizeSettings({});
    expect(carrierFee(st, 'ghazala', 1, 100)).toBe(30);
    expect(carrierFee(st, 'ghazala', 3, 100)).toBe(50);
    expect(carrierFee(st, 'ctm', 2, 100)).toBe(45);
  });
  it('shipping is free above 500 DH', () => {
    expect(carrierFee(normalizeSettings({}), 'amana', 4, 600)).toBe(0);
  });
  it('admin rates override defaults', () => {
    expect(carrierFee(normalizeSettings({ carrierRates: { ctm: { base: 25, perItem: 5 } } }), 'ctm', 2, 100)).toBe(30);
  });
  it('keeps safe social pages and removes unsafe links', () => {
    const s = normalizeSettings({ social: { facebook: 'https://facebook.com/garagi', instagram: 'javascript:alert(1)', tiktok: '', youtube: '' } });
    expect(s.social.facebook).toBe('https://facebook.com/garagi');
    expect(s.social.instagram).toBe('');
  });
});

describe('Ozon Express', () => {
  it('stays off until the admin enables it', () => {
    expect(enabledCarriers(normalizeSettings({})).map(c => c.id)).not.toContain('ozon');
    const on = normalizeSettings({ carriers: { ozon: true }, carrierRates: { ozon: { base: 35, perItem: 5 } } });
    expect(enabledCarriers(on).map(c => c.id)).toContain('ozon');
    expect(carrierFee(on, 'ozon', 2, 100)).toBe(40);
  });
});

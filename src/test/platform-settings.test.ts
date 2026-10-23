import { describe, it, expect } from 'vitest';
import { normalizeSettings, enabledCarriers } from '@/lib/platform-settings';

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
    expect(enabledCarriers(normalizeSettings({ carriers: { amana: false } })).map(c => c.id)).toEqual(['cathedis', 'ctm']);
  });
});

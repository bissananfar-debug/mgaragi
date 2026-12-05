import { queryOptions } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { safeExternalUrl } from '@/lib/contact';

export type CarrierRate = { base: number; perItem: number };
export const CARRIERS = [
  { id: 'ghazala', name: 'Ghazala STDM (الغزالة)', kind: 'agency', eta: '24–72h', rate: { base: 30, perItem: 10 } },
  { id: 'ctm', name: 'CTM Messagerie', kind: 'agency', eta: '24–48h', rate: { base: 35, perItem: 10 } },
  { id: 'amana', name: 'Amana (Barid Al-Maghrib)', kind: 'home', eta: '48–72h', rate: { base: 40, perItem: 15 } },
  { id: 'cathedis', name: 'Cathedis', kind: 'home', eta: '24–48h', rate: { base: 39, perItem: 12 } },
] as const;
export type CarrierId = (typeof CARRIERS)[number]['id'];

/** Payment methods that are actually connected and can be enabled. */
export const CONNECTED_PAYMENTS = ['cod'] as const;

export const SOCIAL_NETWORKS = [
  { id: 'facebook', label: 'Facebook' },
  { id: 'instagram', label: 'Instagram' },
  { id: 'tiktok', label: 'TikTok' },
  { id: 'youtube', label: 'YouTube' },
] as const;
export type SocialLinks = Record<(typeof SOCIAL_NETWORKS)[number]['id'], string>;

export type PlatformSettings = {
  payments: { cod: boolean; card: boolean; wallet: boolean };
  carriers: Record<string, boolean>;
  carrierRates: Record<string, CarrierRate>;
  install: boolean;
  whatsapp: { enabled: boolean; number: string };
  social: SocialLinks;
};

export const DEFAULT_SETTINGS: PlatformSettings = {
  payments: { cod: true, card: false, wallet: false },
  carriers: { ghazala: true, ctm: true, amana: true, cathedis: true },
  carrierRates: Object.fromEntries(CARRIERS.map(c => [c.id, { ...c.rate }])),
  install: true,
  whatsapp: { enabled: false, number: '' },
  social: { facebook: '', instagram: '', tiktok: '', youtube: '' },
};

export function normalizeSettings(raw: unknown): PlatformSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<PlatformSettings>;
  return {
    // card / wallet are not connected: they can never be switched on.
    payments: { cod: r.payments?.cod ?? true, card: false, wallet: false },
    carriers: { ...DEFAULT_SETTINGS.carriers, ...(r.carriers ?? {}) },
    carrierRates: Object.fromEntries(CARRIERS.map(c => {
      const x = (r.carrierRates as Record<string, Partial<CarrierRate>> | undefined)?.[c.id];
      const n = (v: unknown, d: number) => { const k = Number(v); return Number.isFinite(k) && k >= 0 && k <= 1000 ? Math.round(k) : d; };
      return [c.id, { base: n(x?.base, c.rate.base), perItem: n(x?.perItem, c.rate.perItem) }];
    })),
    install: r.install ?? true,
    whatsapp: { enabled: r.whatsapp?.enabled ?? false, number: (r.whatsapp?.number ?? '').replace(/[^0-9]/g, '') },
    social: {
      facebook: safeExternalUrl(r.social?.facebook),
      instagram: safeExternalUrl(r.social?.instagram),
      tiktok: safeExternalUrl(r.social?.tiktok),
      youtube: safeExternalUrl(r.social?.youtube),
    },
  };
}

/** Fixed base fee for the first piece + variable fee per extra piece; free above the free-shipping threshold. */
export function carrierFee(s: PlatformSettings, id: string, pieces: number, subtotal: number, freeFrom = 500) {
  const r = s.carrierRates[id]; if (!r) return null;
  if (subtotal > freeFrom) return 0;
  return r.base + r.perItem * Math.max(0, pieces - 1);
}

export const enabledCarriers = (s: PlatformSettings) => CARRIERS.filter(c => s.carriers[c.id]);

export const settingsOptions = queryOptions({
  queryKey: ['platform-settings'],
  queryFn: async () => {
    const { data, error } = await supabase.from('platform_settings').select('settings').eq('id', 'main').maybeSingle();
    if (error) return DEFAULT_SETTINGS;
    return normalizeSettings(data?.settings);
  },
});

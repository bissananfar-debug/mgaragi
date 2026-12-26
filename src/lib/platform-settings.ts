import { queryOptions } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { safeExternalUrl } from '@/lib/contact';
import { DEFAULT_COUNTERS, normalizeCounters, type CounterSettings } from '@/lib/counters';

export type CarrierRate = { base: number; perItem: number };
export const CARRIERS = [
  { id: 'ghazala', name: 'Ghazala STDM (الغزالة)', kind: 'agency', eta: '24–72h', rate: { base: 30, perItem: 10 } },
  { id: 'ctm', name: 'CTM Messagerie', kind: 'agency', eta: '24–48h', rate: { base: 35, perItem: 10 } },
  { id: 'amana', name: 'Amana (Barid Al-Maghrib)', kind: 'home', eta: '48–72h', rate: { base: 40, perItem: 15 } },
  { id: 'cathedis', name: 'Cathedis', kind: 'home', eta: '24–48h', rate: { base: 39, perItem: 12 } },
  // No public price list: the rate is a placeholder, so it stays off until the admin sets the contract price.
  { id: 'ozon', name: 'Ozon Express', kind: 'home', eta: 'selon la ville', rate: { base: 40, perItem: 12 } },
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

export type Rental = { id: string; name: string; city: string; whatsapp: string; pricePerDay: number; offer: string; url: string; active: boolean };
export const MAX_RENTALS = 12;

function normalizeRentals(raw: unknown): Rental[] {
  if (!Array.isArray(raw)) return [];
  const text = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '');
  return raw.slice(0, MAX_RENTALS).map((item, index) => {
    const r = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
    const price = Number(r['pricePerDay']);
    return {
      id: text(r['id'], 40) || `rental-${index}`,
      name: text(r['name'], 60),
      city: text(r['city'], 60),
      whatsapp: text(r['whatsapp'], 20).replace(/[^0-9+]/g, ''),
      pricePerDay: Number.isFinite(price) && price > 0 && price <= 100000 ? Math.round(price) : 0,
      offer: text(r['offer'], 140),
      url: safeExternalUrl(r['url']),
      active: r['active'] !== false,
    };
  });
}

export type PlatformSettings = {
  payments: { cod: boolean; card: boolean; wallet: boolean };
  carriers: Record<string, boolean>;
  carrierRates: Record<string, CarrierRate>;
  install: boolean;
  whatsapp: { enabled: boolean; number: string };
  social: SocialLinks;
  rentals: Rental[];
  /** Store ids shown on the home page, chosen by the admin. */
  featuredStores: string[];
  counters: CounterSettings;
};

export const MAX_FEATURED = 12;

export const DEFAULT_SETTINGS: PlatformSettings = {
  payments: { cod: true, card: false, wallet: false },
  carriers: { ghazala: true, ctm: true, amana: true, cathedis: true, ozon: false },
  carrierRates: Object.fromEntries(CARRIERS.map(c => [c.id, { ...c.rate }])),
  install: true,
  whatsapp: { enabled: false, number: '' },
  social: { facebook: '', instagram: '', tiktok: '', youtube: '' },
  rentals: [],
  featuredStores: [],
  counters: DEFAULT_COUNTERS,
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
    rentals: normalizeRentals(r.rentals),
    featuredStores: Array.isArray(r.featuredStores) ? [...new Set(r.featuredStores.filter(x => typeof x === 'string' && x.length > 0 && x.length <= 60))].slice(0, MAX_FEATURED) : [],
    counters: normalizeCounters(r.counters),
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

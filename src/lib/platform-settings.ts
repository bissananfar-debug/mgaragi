import { queryOptions } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export const CARRIERS = [
  { id: 'amana', name: 'Amana' },
  { id: 'cathedis', name: 'Cathedis' },
  { id: 'ctm', name: 'CTM Messagerie' },
] as const;

/** Payment methods that are actually connected and can be enabled. */
export const CONNECTED_PAYMENTS = ['cod'] as const;

export type PlatformSettings = {
  payments: { cod: boolean; card: boolean; wallet: boolean };
  carriers: Record<string, boolean>;
  install: boolean;
  whatsapp: { enabled: boolean; number: string };
};

export const DEFAULT_SETTINGS: PlatformSettings = {
  payments: { cod: true, card: false, wallet: false },
  carriers: { amana: true, cathedis: true, ctm: true },
  install: true,
  whatsapp: { enabled: false, number: '' },
};

export function normalizeSettings(raw: unknown): PlatformSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<PlatformSettings>;
  return {
    // card / wallet are not connected: they can never be switched on.
    payments: { cod: r.payments?.cod ?? true, card: false, wallet: false },
    carriers: { ...DEFAULT_SETTINGS.carriers, ...(r.carriers ?? {}) },
    install: r.install ?? true,
    whatsapp: { enabled: r.whatsapp?.enabled ?? false, number: (r.whatsapp?.number ?? '').replace(/[^0-9]/g, '') },
  };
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

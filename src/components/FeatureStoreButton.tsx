import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Award } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { MAX_FEATURED, settingsOptions } from '@/lib/platform-settings';

/** Adds or removes a store from the home page strip without touching the other settings. */
export function FeatureStoreButton({ storeId, ar, onError }: { storeId: string; ar: boolean; onError: (message: string) => void }) {
  const qc = useQueryClient();
  const { data } = useQuery(settingsOptions);
  const [busy, setBusy] = useState(false);
  const on = data?.featuredStores.includes(storeId) ?? false;

  async function toggle() {
    setBusy(true); onError('');
    try {
      const { data: row, error: readError } = await supabase.from('platform_settings').select('settings').eq('id', 'main').maybeSingle();
      if (readError) throw readError;
      const current = (row?.settings ?? {}) as Record<string, unknown>;
      const list = Array.isArray(current['featuredStores']) ? current['featuredStores'].filter((x): x is string => typeof x === 'string') : [];
      const next = list.includes(storeId) ? list.filter(x => x !== storeId) : [...list, storeId];
      if (next.length > MAX_FEATURED) { onError(ar ? `الحد الأقصى ${MAX_FEATURED} تاجراً.` : `${MAX_FEATURED} vendeurs maximum.`); return; }
      const { error } = await supabase.from('platform_settings').upsert({ id: 'main', settings: { ...current, featuredStores: next } as never });
      if (error) throw error;
      await qc.invalidateQueries({ queryKey: ['platform-settings'] });
    } catch { onError(ar ? 'تعذر الحفظ' : 'Action impossible'); }
    finally { setBusy(false); }
  }

  return <Button variant={on ? 'default' : 'outline'} aria-pressed={on} disabled={busy || !data} onClick={toggle}><Award />{on ? (ar ? 'ضمن أفضل التجار' : 'Mis en avant') : (ar ? 'إضافة لأفضل التجار' : 'Mettre en avant')}</Button>;
}

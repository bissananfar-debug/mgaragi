import { queryOptions } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export type VisitStats = { total: number; today: number };
const KEY = 'garagi-visit';

// One visit per browser tab session and per day, so page changes and reloads are not recounted.
export async function trackVisit(): Promise<VisitStats | null> {
  const day = new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Casablanca' });
  let counted = false;
  try { counted = window.sessionStorage.getItem(KEY) === day; } catch { /* storage blocked */ }
  try {
    // site_visit is added by migration 0019 and is not in the generated types.
    const client = supabase as unknown as { rpc: (name: string, args: { _count: boolean }) => Promise<{ data: unknown; error: unknown }> };
    const { data, error } = await client.rpc.call(supabase, 'site_visit', { _count: !counted });
    if (error || !data) return null;
    try { window.sessionStorage.setItem(KEY, day); } catch { /* storage blocked */ }
    const stats = data as VisitStats;
    return { total: Number(stats.total), today: Number(stats.today) };
  } catch { return null; }
}

export const visitOptions = queryOptions({ queryKey: ['site-visits'], queryFn: trackVisit, staleTime: Infinity, gcTime: Infinity, retry: false });

import { supabase } from '@/integrations/supabase/client';

// Functions from migration 0020 are not in the generated types. Every call fails quietly until it is run.
export async function callShop<T>(name: string, args: Record<string, unknown> = {}): Promise<T | null> {
  try {
    const client = supabase as unknown as { rpc: (n: string, a: Record<string, unknown>) => PromiseLike<{ data: unknown; error: unknown }> };
    const { data, error } = await client.rpc.call(supabase, name, args);
    return error ? null : ((data ?? null) as T | null);
  } catch { return null; }
}

/** Send a statistic once per tab session. */
export function logOnce(name: 'log_product_view' | 'log_search_miss', value: string) {
  const key = `garagi-${name}-${value}`;
  try { if (window.sessionStorage.getItem(key)) return; window.sessionStorage.setItem(key, '1'); } catch { /* storage blocked */ }
  void callShop(name, name === 'log_product_view' ? { _product_id: value } : { _term: value });
}

export type StoreRating = { rating: number; reviews: number };
export const ratingOptions = (vendorId: string) => ({
  queryKey: ['vendor-rating', vendorId],
  queryFn: () => callShop<StoreRating>('vendor_rating', { _vendor_id: vendorId }),
  retry: false,
});

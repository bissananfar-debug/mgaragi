import { createServerFn } from '@tanstack/react-start';
import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
export const fetchMarket = createServerFn({ method: 'GET' }).handler(async () => {
  const key = process.env['SUPABASE_PUBLISHABLE_KEY'] || import.meta.env['VITE_SUPABASE_PUBLISHABLE_KEY']; const url = process.env['SUPABASE_URL'] || import.meta.env['VITE_SUPABASE_URL'];
  // Missing config or a slow backend must never take the home page down; fall back to the built-in catalog.
  if (!key || !url) return [];
  const client = createClient<Database>(url, key, { auth: { persistSession: false, autoRefreshToken: false }, global: { fetch: (input, init) => { const h = new Headers(init?.headers); if (key.startsWith('sb_') && h.get('Authorization') === `Bearer ${key}`) h.delete('Authorization'); h.set('apikey', key); return fetch(input, { ...init, headers: h }); } } });
  const { data, error } = await client.from('products').select('id, vendor_id, name_fr, name_ar, brand, oem, category, condition, price, old_price, stock, fits, specs, image_url, vehicle_type, vendors(id, name, city, verified, verified_at, verified_legal_name, verified_ice, phone, whatsapp)').eq('active', true).order('created_at', { ascending: false });
  if (error) { console.error('fetchMarket failed', error.message); return []; }
  return data ?? [];
});

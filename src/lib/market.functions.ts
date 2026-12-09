import { createServerFn } from '@tanstack/react-start';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import type { Database } from '@/integrations/supabase/types';

function publicClient() {
  const key = process.env['SUPABASE_PUBLISHABLE_KEY'] || import.meta.env['VITE_SUPABASE_PUBLISHABLE_KEY'];
  const url = process.env['SUPABASE_URL'] || import.meta.env['VITE_SUPABASE_URL'];
  if (!key || !url) return null;
  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => {
      const headers = new Headers(init?.headers);
      if (key.startsWith('sb_') && headers.get('Authorization') === `Bearer ${key}`) headers.delete('Authorization');
      headers.set('apikey', key);
      return fetch(input, { ...init, headers });
    } },
  });
}

export const fetchMarket = createServerFn({ method: 'GET' }).handler(async () => {
  const client = publicClient();
  // Missing config or a slow backend must never take the home page down; fall back to the built-in catalog.
  if (!client) return [];
  const { data, error } = await client.from('products').select('id, vendor_id, name_fr, name_ar, brand, oem, category, condition, price, old_price, stock, fits, specs, image_url, vehicle_type, vendors(id, name, city, verified, verified_at, phone, whatsapp, cover_url, description)').eq('active', true).order('created_at', { ascending: false });
  if (error) { console.error('fetchMarket failed', error.message); return []; }
  return data ?? [];
});

export const fetchStore = createServerFn({ method: 'GET' })
  .inputValidator((value: unknown) => z.object({ id: z.string().trim().min(1).max(100) }).parse(value))
  .handler(async ({ data }) => {
    const client = publicClient();
    if (!client) return null;
    const { data: store, error } = await client.from('vendors').select('id, name, city, verified, verified_at, phone, whatsapp, cover_url, description').eq('id', data.id).maybeSingle();
    if (error) { console.error('fetchStore failed', error.message); return null; }
    return store;
  });

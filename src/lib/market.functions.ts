import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { publicClient } from './public-client';
import { loadMarket } from './market-query';

export const fetchMarket = createServerFn({ method: 'GET' }).handler(async () => {
  const client = publicClient();
  // Missing config or a slow backend must never take the home page down; fall back to the built-in catalog.
  if (!client) return [];
  const { rows, error } = await loadMarket(client);
  if (error) console.error('fetchMarket failed', error);
  return rows;
});

export const fetchStore = createServerFn({ method: 'GET' })
  .inputValidator((value: unknown) => z.object({ id: z.string().trim().min(1).max(100) }).parse(value))
  .handler(async ({ data }) => {
    const client = publicClient();
    if (!client) return null;
    const { data: store, error } = await client.from('vendors').select('id, name, city, verified, verified_at, phone, whatsapp, cover_url, description, avatar_url').eq('id', data.id).maybeSingle();
    if (error) { console.error('fetchStore failed', error.message); return null; }
    return store;
  });

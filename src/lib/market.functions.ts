import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import type { SupabaseClient } from '@supabase/supabase-js';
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
    if (!store) return null;
    // Asked apart: the page must still open where migration 0023 (the slug column) was not run.
    const { data: link } = await (client as unknown as SupabaseClient).from('vendors').select('slug').eq('id', data.id).maybeSingle();
    return { ...store, slug: (link?.['slug'] as string | null | undefined) ?? null };
  });

export const fetchStoreId = createServerFn({ method: 'GET' })
  .inputValidator((value: unknown) => z.object({ slug: z.string().max(40) }).parse(value))
  .handler(async ({ data }) => {
    const client = publicClient();
    if (!client) return null;
    // `slug` comes with migration 0023, which the generated types do not include yet.
    const { data: store, error } = await (client as unknown as SupabaseClient).from('vendors').select('id').eq('slug', data.slug).maybeSingle();
    if (error) { console.error('fetchStoreId failed', error.message); return null; }
    return (store?.['id'] as string | undefined) ?? null;
  });

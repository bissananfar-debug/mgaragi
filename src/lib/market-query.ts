import type { publicClient } from './public-client';

// Photos are stored inside the rows as base64, so the list must never select
// image_url or specs.gallery: reading them makes the database time out.
export const COLUMNS = 'id, vendor_id, name_fr, name_ar, brand, oem, category, condition, price, old_price, stock, fits, vehicle_type, description:specs->>description, phone:specs->>phone, whatsapp:specs->>whatsapp, source_url:specs->>source_url, source:specs->>source, warranty:specs->>warranty, vendors(id, name, city, verified, verified_at, phone, whatsapp, cover_url, description)';

export async function loadMarket(client: NonNullable<ReturnType<typeof publicClient>>) {
  const [list, bare] = await Promise.all([
    client.from('products').select(COLUMNS).eq('active', true).order('created_at', { ascending: false }).limit(300),
    client.from('products').select('id').eq('active', true).is('image_url', null),
  ]);
  if (list.error) return { rows: [], error: list.error.message };
  const noImage = new Set((bare.data ?? []).map((r) => r.id));
  const rows = (list.data ?? []).map(({ description, phone, whatsapp, source_url, source, warranty, ...row }) => ({
    ...row,
    specs: Object.fromEntries(Object.entries({ description, phone, whatsapp, source_url, source, warranty }).filter((e): e is [string, string] => typeof e[1] === 'string')),
    image_url: noImage.has(row.id) ? null : `/product-image/${row.id}/main`,
  }));
  return { rows, error: null };
}

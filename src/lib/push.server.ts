import type { SupabaseClient } from '@supabase/supabase-js';
import { getRequestHeader } from '@tanstack/react-start/server';
import { generateVapidKeys, sendPush, type PushSubscriptionKeys, type VapidKeys } from './web-push';

export type PushMessage = { title: string; body: string; url: string };

/** Service-role client without generated types (the push tables are newer than them). Null if unconfigured. */
export async function pushDb(): Promise<SupabaseClient | null> {
  if (!process.env['SUPABASE_SERVICE_ROLE_KEY']) return null;
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  return supabaseAdmin as unknown as SupabaseClient;
}

/** The server creates its own signing keys on first use: nothing to configure in hosting. */
export async function vapidKeys(db: SupabaseClient): Promise<VapidKeys | null> {
  const read = () => db.from('push_config').select('public_key,private_jwk').eq('id', 'vapid').maybeSingle();
  let { data, error } = await read();
  if (error) return null;
  if (!data) {
    const fresh = await generateVapidKeys();
    await db.from('push_config').upsert({ id: 'vapid', public_key: fresh.publicKey, private_jwk: fresh.privateJwk }, { onConflict: 'id', ignoreDuplicates: true });
    ({ data } = await read());
  }
  return data ? { publicKey: data['public_key'] as string, privateJwk: data['private_jwk'] as JsonWebKey } : null;
}

export async function pushToUsers(db: SupabaseClient, messages: Map<string, PushMessage>): Promise<void> {
  if (!messages.size) return;
  const { data: subs } = await db.from('push_subscriptions').select('endpoint,user_id,p256dh,auth').in('user_id', [...messages.keys()]).limit(1000);
  if (!subs?.length) return;
  const keys = await vapidKeys(db);
  if (!keys) return;
  const host = getRequestHeader('host');
  const subject = host && !host.startsWith('localhost') ? `https://${host}` : 'mailto:contact@garagi.ma';
  const dead: string[] = [];
  await Promise.allSettled((subs as (PushSubscriptionKeys & { user_id: string })[]).map(async (sub) => {
    const status = await sendPush(sub, messages.get(sub.user_id)!, keys, subject);
    if (status === 404 || status === 410) dead.push(sub.endpoint);
    else if (status >= 400) console.error('Push refused', status);
  }));
  if (dead.length) await db.from('push_subscriptions').delete().in('endpoint', dead);
}

/** Tells each seller in the order, and the admins. No buyer details in the notification. */
export async function notifyNewOrder(code: string, total: number): Promise<void> {
  try {
    const db = await pushDb();
    if (!db) return;
    const { data: order } = await db.from('orders').select('id,order_items(vendor_id,qty)').eq('code', code).maybeSingle();
    if (!order) return;
    const pieces = new Map<string, number>();
    for (const item of order['order_items'] as { vendor_id: string | null; qty: number }[]) {
      if (item.vendor_id) pieces.set(item.vendor_id, (pieces.get(item.vendor_id) ?? 0) + item.qty);
    }
    const [{ data: stores }, { data: admins }] = await Promise.all([
      db.from('vendors').select('id,owner_id').in('id', [...pieces.keys()]),
      db.from('user_roles').select('user_id').eq('role', 'admin'),
    ]);
    const messages = new Map<string, PushMessage>();
    for (const s of stores ?? []) messages.set(s['owner_id'] as string, { title: 'طلب جديد · Nouvelle commande', body: `${code} · ${pieces.get(s['id'] as string)} قطعة`, url: '/vendor' });
    for (const a of admins ?? []) messages.set(a['user_id'] as string, { title: 'طلب جديد في كراجي', body: `${code} · ${total} DH`, url: '/admin' });
    await pushToUsers(db, messages);
  } catch (error) {
    // A notification problem must never fail an order.
    console.error('Order notification failed', error instanceof Error ? error.name : 'unknown');
  }
}

async function admins(db: SupabaseClient): Promise<string[]> {
  const { data } = await db.from('user_roles').select('user_id').eq('role', 'admin');
  return (data ?? []).map((a) => a['user_id'] as string);
}

export async function notifyAdminsOfRequest(part: string, city: string): Promise<void> {
  try {
    const db = await pushDb();
    if (!db) return;
    const message = { title: 'طلب قطعة ينتظر موافقتك', body: `${part} · ${city}`, url: '/admin' };
    await pushToUsers(db, new Map((await admins(db)).map((id) => [id, message])));
  } catch (error) {
    console.error('Request notification failed', error instanceof Error ? error.name : 'unknown');
  }
}

/** Verified sellers hear about a request once the admin has published it. */
export async function notifySellersOfRequest(id: string): Promise<void> {
  const db = await pushDb();
  if (!db) return;
  const { data: request } = await db.from('part_requests').select('part,vehicle,city').eq('id', id).eq('status', 'approved').maybeSingle();
  if (!request) return;
  const { data: stores } = await db.from('vendors').select('owner_id').eq('verified', true);
  const message = { title: 'زبون يبحث عن قطعة', body: [request['part'], request['vehicle'], request['city']].filter(Boolean).join(' · '), url: '/vendor' };
  await pushToUsers(db, new Map((stores ?? []).map((s) => [s['owner_id'] as string, message])));
}

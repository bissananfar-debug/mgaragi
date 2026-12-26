import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { isPushEndpoint } from './web-push';

export const getPushKey = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .handler(async () => {
    const { pushDb, vapidKeys } = await import('./push.server');
    const db = await pushDb();
    return { publicKey: db ? (await vapidKeys(db))?.publicKey ?? null : null };
  });

export const savePushSubscription = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({
    endpoint: z.string().max(1000).refine(isPushEndpoint),
    p256dh: z.string().regex(/^[A-Za-z0-9_-]{87}$/),
    auth: z.string().regex(/^[A-Za-z0-9_-]{22}$/),
    test: z.boolean(),
  }).parse(input))
  .handler(async ({ data, context }) => {
    const { pushDb, pushToUsers } = await import('./push.server');
    const db = await pushDb();
    if (!db) return { ok: false };
    const { test, ...subscription } = data;
    const { error } = await db.from('push_subscriptions').upsert({ ...subscription, user_id: context.userId }, { onConflict: 'endpoint' });
    if (error) return { ok: false };
    if (test) await pushToUsers(db, new Map([[context.userId, { title: 'كراجي', body: 'التنبيهات تعمل ✅', url: '/vendor' }]]));
    return { ok: true };
  });

export const removePushSubscription = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ endpoint: z.string().max(1000) }).parse(input))
  .handler(async ({ data, context }) => {
    const { pushDb } = await import('./push.server');
    const db = await pushDb();
    await db?.from('push_subscriptions').delete().eq('endpoint', data.endpoint).eq('user_id', context.userId);
    return { ok: true };
  });

export const announcePartRequest = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' });
    if (!isAdmin) throw new Error('forbidden');
    const { notifySellersOfRequest } = await import('./push.server');
    await notifySellersOfRequest(data.id);
    return { ok: true };
  });

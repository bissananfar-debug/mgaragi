import { createServerFn } from '@tanstack/react-start';
import { getRequest } from '@tanstack/react-start/server';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { buildCaption, isPublicJpeg, postToFacebook, postToInstagram, type SocialConfig } from './social-post';

const config = (): SocialConfig => ({
  pageId: process.env['META_PAGE_ID'], pageToken: process.env['META_PAGE_TOKEN'], igUserId: process.env['META_IG_USER_ID'], version: process.env['META_GRAPH_VERSION'] || 'v26.0',
});
const origin = () => new URL(getRequest().url).origin;

type Admin = (typeof import('@/integrations/supabase/client.server'))['supabaseAdmin'];

async function isAdmin(context: { supabase: { rpc: (name: 'has_role', args: { _user_id: string; _role: 'admin' }) => PromiseLike<{ data: boolean | null }> }; userId: string }) {
  const { data } = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' });
  return Boolean(data);
}

// Shares one product on each configured network. A claim row is written first so a part is never posted twice.
async function shareOne(admin: Admin, productId: string, retryFailed: boolean) {
  const cfg = config();
  const { data: product } = await admin.from('products').select('id, name_fr, name_ar, brand, oem, price, old_price, image_url, stock, vendors(name, city)').eq('id', productId).eq('active', true).maybeSingle();
  if (!product) return { shared: [] as string[], failed: ['product'] };
  const vendor = product.vendors as { name?: string; city?: string } | null;
  const caption = buildCaption({ ...product, price: Number(product.price), old_price: product.old_price === null ? null : Number(product.old_price), vendor: vendor?.name ?? null, city: vendor?.city ?? null }, `${origin()}/product/${product.id}`);
  const targets = [
    { platform: 'facebook' as const, enabled: Boolean(cfg.pageId && cfg.pageToken), run: () => postToFacebook(fetch, cfg, product.image_url ?? '', caption) },
    { platform: 'instagram' as const, enabled: Boolean(cfg.igUserId && cfg.pageToken), run: () => postToInstagram(fetch, cfg, product.image_url ?? '', caption) },
  ];
  const shared: string[] = []; const failed: string[] = [];
  for (const target of targets) {
    if (!target.enabled) continue;
    const { data: existing } = await admin.from('social_posts').select('status').eq('product_id', productId).eq('platform', target.platform).maybeSingle();
    if (existing && (existing.status !== 'failed' || !retryFailed)) continue;
    if (existing) await admin.from('social_posts').update({ status: 'pending', error: null, created_at: new Date().toISOString() }).eq('product_id', productId).eq('platform', target.platform);
    else if ((await admin.from('social_posts').insert({ product_id: productId, platform: target.platform, status: 'pending' })).error) continue;
    try {
      if (!product.image_url || !/^https:\/\//.test(product.image_url)) throw new Error('No public photo yet');
      if (target.platform === 'instagram' && !isPublicJpeg(product.image_url)) throw new Error('Instagram needs a public JPEG photo');
      const postId = await target.run();
      await admin.from('social_posts').update({ status: 'posted', post_id: postId }).eq('product_id', productId).eq('platform', target.platform);
      shared.push(target.platform);
    } catch (e) {
      const error = e instanceof Error ? e.message.slice(0, 200) : 'unknown';
      console.error('Social post failed', target.platform, error);
      await admin.from('social_posts').update({ status: 'failed', error }).eq('product_id', productId).eq('platform', target.platform);
      failed.push(target.platform);
    }
  }
  return { shared, failed };
}

export const socialStatus = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  if (!(await isAdmin(context as never))) return { ok: false as const, reason: 'forbidden' as const };
  const cfg = config();
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { data: settings } = await supabaseAdmin.from('platform_settings').select('settings').eq('id', 'main').maybeSingle();
  const auto = Boolean((settings?.settings as { socialAuto?: boolean } | null)?.socialAuto);
  const check = async (path: string, fields: string) => {
    try {
      const response = await fetch(`https://graph.facebook.com/${cfg.version}/${path}?${new URLSearchParams({ fields, access_token: cfg.pageToken ?? '' })}`);
      const body = (await response.json()) as { name?: string; username?: string; error?: { message?: string } };
      return response.ok && !body.error ? { name: body.name ?? body.username ?? '✓' } : { error: String(body.error?.message ?? response.status).slice(0, 140) };
    } catch { return { error: 'network' }; }
  };
  return {
    ok: true as const, auto,
    facebook: cfg.pageId && cfg.pageToken ? await check(cfg.pageId, 'name') : null,
    instagram: cfg.igUserId && cfg.pageToken ? await check(cfg.igUserId, 'username') : null,
  };
});

export const setSocialAuto = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator((value: unknown) => z.object({ enabled: z.boolean() }).parse(value))
  .handler(async ({ data, context }) => {
    if (!(await isAdmin(context as never))) return { ok: false as const };
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { data: row } = await supabaseAdmin.from('platform_settings').select('settings').eq('id', 'main').maybeSingle();
    const settings = { ...((row?.settings as Record<string, unknown> | null) ?? {}), socialAuto: data.enabled };
    const { error } = await supabaseAdmin.from('platform_settings').upsert({ id: 'main', settings: settings as never });
    return { ok: !error };
  });

export const shareProduct = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator((value: unknown) => z.object({ productId: z.string().uuid() }).parse(value))
  .handler(async ({ data, context }) => {
    if (!(await isAdmin(context as never))) return { ok: false as const, shared: [], failed: [] };
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    return { ok: true as const, ...(await shareOne(supabaseAdmin, data.productId, true)) };
  });

// Called after a part is published: when automatic sharing is on, posts the newest parts that were not shared yet.
export const shareRecentProducts = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).handler(async () => {
  const cfg = config();
  if (!(cfg.pageToken && (cfg.pageId || cfg.igUserId))) return { ok: false as const, reason: 'not-configured' as const };
  const { supabaseAdmin: admin } = await import('@/integrations/supabase/client.server');
  const { data: settings } = await admin.from('platform_settings').select('settings').eq('id', 'main').maybeSingle();
  if (!(settings?.settings as { socialAuto?: boolean } | null)?.socialAuto) return { ok: false as const, reason: 'off' as const };
  const since = new Date(Date.now() - 48 * 3_600_000).toISOString();
  const { data: recent } = await admin.from('products').select('id').eq('active', true).gt('stock', 0).gte('created_at', since).order('created_at', { ascending: false }).limit(10);
  const { data: done } = await admin.from('social_posts').select('product_id').in('product_id', (recent ?? []).map(r => r.id));
  const seen = new Set((done ?? []).map(r => r.product_id));
  const fresh = (recent ?? []).filter(r => !seen.has(r.id)).slice(0, 3);
  for (const product of fresh) await shareOne(admin, product.id, false);
  return { ok: true as const, count: fresh.length };
});

import { createServerFn } from '@tanstack/react-start';
import { getRequest } from '@tanstack/react-start/server';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { collectImages, isOwnStorageUrl } from './oem-review';

const MAX_BYTES = 1_500_000;

// Turns a stored photo into the JPEG data address the analysis expects. Anything else is skipped.
async function toJpegDataUrl(url: string): Promise<string | null> {
  if (url.startsWith('data:image/jpeg;base64,')) return url.length <= 1_600_000 ? url : null;
  if (!isOwnStorageUrl(url, process.env['SUPABASE_URL'])) return null;
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!response.ok || !(response.headers.get('content-type') ?? '').startsWith('image/jpeg')) return null;
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes.length === 0 || bytes.length > MAX_BYTES) return null;
    let binary = '';
    for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return `data:image/jpeg;base64,${btoa(binary)}`;
  } catch { return null; }
}

// Admin only: reads the stored photos of one part and suggests its OEM reference (and a market price). Nothing is saved here.
export const suggestOemForProduct = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((value: unknown) => z.object({ productId: z.string().uuid() }).parse(value))
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' });
    if (!isAdmin) return { ok: false as const, reason: 'forbidden' as const };
    const { data: product } = await context.supabase.from('products').select('id, name_fr, brand, oem, image_url, specs').eq('id', data.productId).maybeSingle();
    if (!product) return { ok: false as const, reason: 'not-found' as const };
    const photos = (await Promise.all(collectImages(product.image_url, product.specs).map(toJpegDataUrl))).filter((value): value is string => Boolean(value));
    if (!photos.length) return { ok: false as const, reason: 'no-photo' as const };
    try {
      const { analyzeConfiguredPartImages } = await import('./photo-provider.server');
      const hint = `Listing: ${product.name_fr}; brand: ${product.brand}${product.oem ? `; current reference (unverified): ${product.oem}` : ''}`.slice(0, 280);
      const result = await analyzeConfiguredPartImages(getRequest(), photos, hint) as { oem?: string | null; oem_suggestions?: { oem: string; confidence: 'low' | 'medium' | 'high'; basis: string }[]; price_estimate?: { low: number; high: number; confidence: string; basis: string } | null };
      return { ok: true as const, read: result.oem ?? null, suggestions: result.oem_suggestions ?? [], price: result.price_estimate ?? null, photos: photos.length };
    } catch (error) {
      const { photoProviderCode } = await import('./photo-provider.server');
      console.error('OEM review failed', photoProviderCode(error));
      return { ok: false as const, reason: 'analysis' as const, code: photoProviderCode(error) };
    }
  });

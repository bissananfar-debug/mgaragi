import { createServerFn } from '@tanstack/react-start';
import { getRequest } from '@tanstack/react-start/server';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';

export const analyzePartPhoto = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((value: unknown) => z.object({ images: z.array(z.string().max(550000).regex(/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/)).min(1).max(4), context: z.string().max(300).optional() }).parse(value))
  .handler(async ({ data, context }) => {
    const { data: vendor } = await context.supabase.from('vendors').select('id').eq('owner_id', context.userId).maybeSingle();
    const { data: isAdmin } = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' });
    if (!vendor && !isAdmin) return { error: 'Ouvrez votre boutique avant l’analyse · افتح متجرك أولا', suggestions: null };
    try {
      const { analyzeConfiguredPartImages } = await import('./photo-provider.server');
      const suggestions = await analyzeConfiguredPartImages(getRequest(), data.images, data.context ?? '');
      return { error: null, suggestions };
    } catch (error) {
      const { photoProviderMessage } = await import('./photo-provider.server');
      const { photoProviderCode } = await import('./photo-provider.server');
      console.error('Photo analysis failed', photoProviderCode(error));
      return { error: photoProviderMessage(error), suggestions: null };
    }
  });

/** A buyer's photo of the part they need. Signed-in callers only: each call uses the site's AI key. */
export const identifyPartPhoto = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((value: unknown) => z.object({ image: z.string().max(550000).regex(/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/) }).parse(value))
  .handler(async ({ data }) => {
    try {
      const { analyzeConfiguredPartImages } = await import('./photo-provider.server');
      const s = await analyzeConfiguredPartImages(getRequest(), [data.image], '');
      // Price guesses stay out: buyers see the real prices of the listings.
      return { error: null, part: { name_fr: s.name_fr, name_ar: s.name_ar, oem: s.oem, candidates: (s.oem_suggestions ?? []).map((o) => o.oem), category: s.category, vehicleType: s.vehicle_type } };
    } catch (error) {
      const { photoProviderCode } = await import('./photo-provider.server');
      const code = photoProviderCode(error);
      console.error('Photo search failed', code);
      return { error: code, part: null };
    }
  });

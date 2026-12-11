import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { normalizeVin } from './vin';
import { parseNhtsa, resolveVinLookup, type LookupResult } from './vin-lookup';

export const lookupVehicleVin = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ vin: z.string().transform(normalizeVin).pipe(z.string().regex(/^[A-HJ-NPR-Z0-9]{17}$/)) }).parse(input))
  .handler(async ({ data }): Promise<LookupResult> => {
    try {
      const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
      const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(data.vin));
      const hash = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
      return await resolveVinLookup({
        read: async () => {
          const { data: row } = await supabaseAdmin.from('vin_cache').select('make,model,year,engine,fetched_at').eq('vin_hash', hash).maybeSingle();
          return row ? { vehicle: { make: row.make, model: row.model, year: row.year, engine: row.engine }, fetchedAt: row.fetched_at } : null;
        },
        fetch: async () => {
          const response = await fetch(`https://vpic.nhtsa.dot.gov/api/vehicles/DecodeVinValues/${encodeURIComponent(data.vin)}?format=json`, { signal: AbortSignal.timeout(8000) });
          if (!response.ok) return null;
          const payload = z.object({ Results: z.array(z.record(z.unknown())).max(10) }).parse(await response.json());
          const row = payload.Results[0];
          return row ? parseNhtsa(row) : null;
        },
        write: async vehicle => {
          await supabaseAdmin.from('vin_cache').upsert({ vin_hash: hash, ...vehicle, source: 'nhtsa', fetched_at: new Date().toISOString() });
        },
      });
    } catch {
      // Never log the VIN or provider payload. Manual selection remains available.
      return { vehicle: null, source: 'unavailable' };
    }
  });

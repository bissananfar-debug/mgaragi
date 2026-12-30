import { createServerFn } from '@tanstack/react-start';
import type { SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { BACKUP_PAGE, BACKUP_TABLES } from './backup';

/** One page of one table, for the administration only. */
export const backupPage = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((value: unknown) => z.object({ table: z.string().refine((t) => Object.hasOwn(BACKUP_TABLES, t)), from: z.number().int().min(0).max(1_000_000) }).parse(value))
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' });
    if (isAdmin !== true) throw new Error('forbidden');
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    let query = (supabaseAdmin as unknown as SupabaseClient).from(data.table).select('*');
    for (const column of BACKUP_TABLES[data.table]!) query = query.order(column);
    const { data: rows, error } = await query.range(data.from, data.from + BACKUP_PAGE - 1);
    // A table from a migration that was never run.
    if (error && (error.code === '42P01' || error.code === 'PGRST205')) return { rows: '[]', missing: true };
    if (error) throw new Error(error.message);
    return { rows: JSON.stringify(rows ?? []), missing: false };
  });

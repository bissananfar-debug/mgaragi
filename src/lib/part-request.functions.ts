import { createServerFn } from '@tanstack/react-start';
import { getRequestHeader } from '@tanstack/react-start/server';
import type { SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { publicClient } from './public-client';

const text = (max: number) => z.string().max(max);

/** Saves the request with the visitor's own rights (same database limits), then alerts the admins. */
export const submitPartRequest = createServerFn({ method: 'POST' })
  .inputValidator((input: unknown) => z.object({ name: text(80), phone: text(30), city: text(60), part: text(120), vehicle: text(120), note: text(500) }).parse(input))
  .handler(async ({ data: r }) => {
    const db = publicClient() as unknown as SupabaseClient | null;
    if (!db) throw new Error('unavailable');
    let call = db.rpc('request_part', { _name: r.name, _phone: r.phone, _city: r.city, _part: r.part, _vehicle: r.vehicle, _note: r.note });
    const auth = getRequestHeader('authorization');
    if (auth?.startsWith('Bearer ')) call = call.setHeader('Authorization', auth);
    const { error } = await call;
    if (error) throw new Error(error.message);
    const { notifyAdminsOfRequest } = await import('./push.server');
    await notifyAdminsOfRequest(r.part, r.city);
    return { ok: true };
  });

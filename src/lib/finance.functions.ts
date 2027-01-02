import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
export type Finance = { price: number; visits: { id: string; name: string; day: string; amount: number }[]; expenses: { id: string; label: string; day: string; amount: number }[] };
export type FollowUp = { id: string; name: string; phone: string | null; start_at: string };
const rpc = async (name: string, input: Record<string, unknown>) => (await import('./external.server')).externalRpc(name, input, true);
export const getFinance = createServerFn({ method: 'GET' }).inputValidator(z.object({ month: z.string().regex(/^\d{4}-\d{2}$/) }))
  .handler(async ({ data }) => await rpc('finance', { p_month: `${data.month}-01` }) as Finance);
export const financeAction = createServerFn({ method: 'POST' }).inputValidator(z.object({ action: z.enum(['price', 'paid', 'expense', 'delete']), id: z.string().uuid().optional(), amount: z.number().int().min(0).max(10000000).optional(), day: z.string().max(10).optional(), label: z.string().max(150).optional() }))
  .handler(async ({ data: { action, ...rest } }) => { await rpc('finance_action', { p_action: action, p_data: rest }); });
export const getFollowUps = createServerFn({ method: 'GET' }).handler(async () => await rpc('followups', {}) as FollowUp[]);
export const confirmFollowUp = createServerFn({ method: 'POST' }).inputValidator(z.object({ id: z.string().uuid(), start: z.string().max(25).nullable() }))
  .handler(async ({ data }) => { await rpc('confirm_followup', { p_id: data.id, p_start: data.start }); });

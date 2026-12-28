import { isLoginName } from './store-login';

export type AccountType = 'buyer' | 'seller';

type WithMeta = { email?: string | undefined; user_metadata?: Record<string, unknown> } | null | undefined;

/** Chosen at sign-up, or a store login created by the administration. */
export const wantsToSell = (user: WithMeta) =>
  user?.user_metadata?.['account_type'] === 'seller' || isLoginName(user?.email ?? '');

export const acceptedCharter = (user: WithMeta) => Boolean(user?.user_metadata?.['charter_accepted_at']);

export type OrderStage = 'pending' | 'confirmed' | 'shipping' | 'delivered' | 'cancelled';

export const ORDER_STAGES: { id: OrderStage; ar: string; fr: string }[] = [
  { id: 'pending', ar: 'بانتظار التأكيد', fr: 'En attente' },
  { id: 'confirmed', ar: 'مؤكدة', fr: 'Confirmées' },
  { id: 'shipping', ar: 'قيد التسليم', fr: 'En livraison' },
  { id: 'delivered', ar: 'مسلمة', fr: 'Livrées' },
  { id: 'cancelled', ar: 'ملغاة', fr: 'Annulées' },
];

/** An order is only as far along as its slowest part; refused parts do not hold it back. */
export function orderStage(items: { vendor_status?: string | null }[]): OrderStage {
  const rank: Record<string, number> = { pending: 0, accepted: 1, shipped: 2, delivered: 3, returned: 3 };
  const live = items.map((item) => item.vendor_status ?? 'pending').filter((s) => s !== 'rejected');
  if (items.length && !live.length) return 'cancelled';
  const stages: OrderStage[] = ['pending', 'confirmed', 'shipping', 'delivered'];
  return stages[live.length ? Math.min(...live.map((s) => rank[s] ?? 0)) : 0] ?? 'pending';
}

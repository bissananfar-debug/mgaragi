import { createServerFn } from '@tanstack/react-start';
import { getRequestHeader } from '@tanstack/react-start/server';
import { CITIES, GARAGES } from './data';
import { checkoutSchema } from './checkout-rules';
export { FREE_SHIPPING_FROM, SHIPPING_FEE, shippingFor } from './checkout-rules';
export const placeOrder = createServerFn({ method: 'POST' }).inputValidator((input: unknown) => checkoutSchema.parse(input)).handler(async ({ data }) => {
  if (!CITIES[data.region]?.includes(data.city)) throw new Error('Ville invalide');
  const garage = data.mode === 'install' ? GARAGES.find(g => g.id === data.garageId && g.city === data.city) : undefined;
  if (data.mode === 'install' && !garage) throw new Error('Garage invalide');
  if (data.mode === 'ship' && !data.address?.trim()) throw new Error('Adresse requise');
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { normalizeSettings, enabledCarriers, carrierFee } = await import('./platform-settings');
  const { data: srow } = await supabaseAdmin.from('platform_settings').select('settings').eq('id', 'main').maybeSingle();
  const settings = normalizeSettings(srow?.settings);
  if (!settings.payments.cod) throw new Error('Paiement à la livraison désactivé');
  if (data.mode === 'install' && !settings.install) throw new Error('Livraison + montage désactivé');
  const carriers = enabledCarriers(settings);
  if (data.mode === 'ship' && carriers.length && !carriers.some(c => c.id === data.carrier)) throw new Error('Transporteur invalide');
  let userId: string | null = null;
  const auth = getRequestHeader('authorization');
  if (auth?.startsWith('Bearer ')) { const { data: u, error } = await supabaseAdmin.auth.getUser(auth.slice(7)); if (error || !u.user) throw new Error('Reconnectez-vous'); userId = u.user.id; }
  const { data: result, error } = await supabaseAdmin.rpc('checkout_atomic', { payload: { ...data, installFee: garage?.fee ?? 0, shipFee: data.mode === 'ship' && data.carrier ? carrierFee(settings, data.carrier, data.items.reduce((n, i) => n + i.qty, 0), 0, Infinity) : null }, buyer_id: userId as string, demo_lines: [] });
  if (error) { console.error('Checkout failed', error.code); if (error.message.includes('order_limit')) throw new Error('ORDER_LIMIT'); throw new Error('Commande impossible : vérifiez le stock et réessayez.'); }
  if (!result || typeof result !== 'object' || Array.isArray(result) || typeof result['code'] !== 'string' || typeof result['total'] !== 'number') throw new Error('Commande impossible');
  if (data.mode === 'ship' && data.carrier) await supabaseAdmin.from('orders').update({ carrier: data.carrier }).eq('code', result['code'] as string);
  const { notifyNewOrder } = await import('./push.server');
  await notifyNewOrder(result['code'] as string, result['total'] as number);
  return { code: result['code'] as string, total: result['total'] as number, signedIn: Boolean(userId) };
});

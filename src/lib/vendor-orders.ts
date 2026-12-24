import { queryOptions } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export type VendorStatus = 'pending' | 'accepted' | 'rejected' | 'shipped' | 'delivered' | 'returned';
export type VendorLine = {
  id: string; order_id: string; product_id: string; name: string; oem: string; unit_price: number; qty: number;
  vendor_status: VendorStatus; vendor_note: string | null; updated_at: string;
  orders: { code: string; created_at: string; buyer_name: string; phone: string; city: string; address: string | null; delivery_mode: string; carrier: string | null } | null;
};

export const STATUS_LABEL: Record<VendorStatus, { ar: string; fr: string }> = {
  pending: { ar: 'في الانتظار', fr: 'En attente' },
  accepted: { ar: 'مقبول', fr: 'Accepté' },
  rejected: { ar: 'مرفوض', fr: 'Refusé' },
  shipped: { ar: 'تم الشحن', fr: 'Expédié' },
  delivered: { ar: 'تم التسليم', fr: 'Livré' },
  returned: { ar: 'مرتجع', fr: 'Retourné' },
};

export const NEXT: Record<VendorStatus, { to: VendorStatus; ar: string; fr: string; danger?: boolean }[]> = {
  pending: [{ to: 'accepted', ar: 'قبول', fr: 'Accepter' }, { to: 'rejected', ar: 'رفض', fr: 'Refuser', danger: true }],
  accepted: [{ to: 'shipped', ar: 'تم الشحن', fr: 'Marquer expédié' }, { to: 'rejected', ar: 'إلغاء الطلب', fr: 'Annuler', danger: true }],
  shipped: [{ to: 'delivered', ar: 'تم التسليم', fr: 'Marquer livré' }],
  delivered: [{ to: 'returned', ar: 'تأكيد الإرجاع', fr: 'Confirmer le retour' }],
  rejected: [], returned: [],
};

export const vendorOrdersOptions = (vendorId: string) => queryOptions({
  queryKey: ['vendor-orders', vendorId],
  queryFn: async () => {
    const [lines, returns, settings] = await Promise.all([
      supabase.from('order_items').select('id, order_id, product_id, name, oem, unit_price, qty, vendor_status, vendor_note, updated_at, orders(code, created_at, buyer_name, phone, city, address, delivery_mode, carrier)').eq('vendor_id', vendorId).order('updated_at', { ascending: false }).limit(500),
      supabase.from('return_requests').select('order_id, reason, details'),
      supabase.from('platform_settings').select('settings').eq('id', 'main').maybeSingle(),
    ]);
    if (lines.error) throw lines.error;
    const percent = Number((settings.data?.settings as { commissionPercent?: unknown } | null)?.commissionPercent);
    return {
      lines: (lines.data ?? []) as unknown as VendorLine[],
      returns: new Map((returns.data ?? []).map(r => [r.order_id, r])),
      commissionPercent: Number.isFinite(percent) && percent >= 0 && percent <= 100 ? percent : 0,
    };
  },
});

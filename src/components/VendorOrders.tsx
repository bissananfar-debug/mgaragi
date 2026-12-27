import { useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { mad } from '@/lib/data';
import { Button } from '@/components/ui/button';
import { InvoicePanel } from '@/components/InvoicePanel';
import { buyerNotice } from '@/lib/order-notice';
import { NEXT, STATUS_LABEL, vendorOrdersOptions, type VendorLine, type VendorStatus } from '@/lib/vendor-orders';

export function VendorOrders({ vendorId, storeName, ar }: { vendorId: string; storeName: string; ar: boolean }) {
  const qc = useQueryClient();
  const { data, isLoading, error } = useQuery(vendorOrdersOptions(vendorId));
  const [filter, setFilter] = useState<VendorStatus | 'all'>('pending');
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState('');
  const [invoiceOrder, setInvoiceOrder] = useState('');

  async function change(line: VendorLine, to: VendorStatus) {
    if ((to === 'rejected' || to === 'returned') && !window.confirm(ar ? 'هل أنت متأكد؟ سيرجع المخزون تلقائيا.' : 'Confirmer ? Le stock sera restitué.')) return;
    setBusy(line.id); setMessage('');
    const { error: rpcError } = await supabase.rpc('vendor_update_order_item', { _item_id: line.id, _status: to });
    setBusy('');
    if (rpcError) { setMessage(ar ? 'تعذر تغيير الحالة.' : 'Changement impossible.'); return; }
    await Promise.all([qc.invalidateQueries({ queryKey: ['vendor-orders', vendorId] }), qc.invalidateQueries({ queryKey: ['own-vendor'] }), qc.invalidateQueries({ queryKey: ['market-products'] })]);
  }

  if (isLoading) return <p className="py-6 text-center text-sm">…</p>;
  if (error || !data) return <p role="alert" className="py-6 text-center text-sm">{ar ? 'تعذر تحميل الطلبات.' : 'Commandes indisponibles.'}</p>;
  const shown = data.lines.filter(line => filter === 'all' || line.vendor_status === filter);
  const counts = (s: VendorStatus) => data.lines.filter(l => l.vendor_status === s).length;
  const filters: (VendorStatus | 'all')[] = ['pending', 'accepted', 'shipped', 'delivered', 'returned', 'rejected', 'all'];

  return <div className="mt-4">
    <div className="mb-4 flex flex-wrap gap-2">{filters.map(f => <Button key={f} size="sm" variant={filter === f ? 'default' : 'outline'} onClick={() => setFilter(f)}>{f === 'all' ? (ar ? 'الكل' : 'Toutes') : STATUS_LABEL[f][ar ? 'ar' : 'fr']}{f !== 'all' && ` (${counts(f)})`}</Button>)}</div>
    {message && <p role="status" className="mb-3 rounded-lg bg-secondary p-3 text-sm font-semibold">{message}</p>}
    {!shown.length && <p className="py-8 text-center text-muted-foreground">{ar ? 'لا توجد طلبات هنا.' : 'Aucune commande ici.'}</p>}
    <div className="grid gap-3">{shown.map(line => {
      const o = line.orders; const ret = data.returns.get(line.order_id);
      const actions = NEXT[line.vendor_status].filter(a => a.to !== 'returned' || ret);
      const tell = o ? buyerNotice({ code: o.code, buyer: o.buyer_name, phone: o.phone, part: line.name, qty: line.qty, status: line.vendor_status, carrier: o.carrier, store: storeName, origin: window.location.origin }) : '';
      return <article key={line.id} className="rounded-xl border p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div><p className="font-semibold">{line.name} <span className="font-mono text-xs text-muted-foreground">{line.oem}</span></p><p className="text-sm text-muted-foreground">{line.qty} × {mad(Number(line.unit_price))} = <b>{mad(line.qty * Number(line.unit_price))}</b></p></div>
          <span className="rounded-full bg-secondary px-3 py-1 text-xs font-bold">{STATUS_LABEL[line.vendor_status][ar ? 'ar' : 'fr']}</span>
        </div>
        {o && <p className="mt-2 text-sm"><span className="font-mono">{o.code}</span> · {new Date(o.created_at).toLocaleDateString(ar ? 'ar-MA' : 'fr-MA')} · {o.buyer_name} · <a dir="ltr" className="underline" href={`tel:${o.phone}`}>{o.phone}</a> · {o.city}{o.address ? ` · ${o.address}` : ''}{o.delivery_mode === 'install' ? (ar ? ' · مع التركيب' : ' · avec pose') : ''}</p>}
        {ret && <p className="mt-2 rounded-md bg-destructive/10 p-2 text-sm">{ar ? 'طلب إرجاع من الزبون: ' : 'Retour demandé : '}{ret.reason}{ret.details ? ` — ${ret.details}` : ''}</p>}
        {['accepted', 'shipped', 'delivered'].includes(line.vendor_status) && <div className="mt-3"><Button size="sm" variant="outline" aria-expanded={invoiceOrder === line.order_id} onClick={() => setInvoiceOrder(invoiceOrder === line.order_id ? '' : line.order_id)}>{ar ? 'الفاتورة' : 'Facture'}</Button></div>}
        {invoiceOrder === line.order_id && <InvoicePanel orderId={line.order_id} ar={ar} />}
        {tell && <Button asChild size="sm" variant="outline" className="mt-3 border-green-600 text-green-800"><a href={tell} target="_blank" rel="noopener noreferrer"><MessageCircle />{line.vendor_status === 'pending' ? (ar ? 'أكّد الطلب مع الزبون (واتساب)' : 'Confirmer avec le client (WhatsApp)') : ar ? 'أبلغ الزبون عبر واتساب' : 'Prévenir le client (WhatsApp)'}</a></Button>}
        {!!actions.length && <div className="mt-3 flex flex-wrap gap-2">{actions.map(a => <Button key={a.to} size="sm" variant={a.danger ? 'outline' : 'default'} disabled={busy === line.id} onClick={() => change(line, a.to)}>{ar ? a.ar : a.fr}</Button>)}</div>}
      </article>;
    })}</div>
  </div>;
}

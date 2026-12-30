import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { mad } from '@/lib/data';
import { matchesOrder } from '@/lib/order-search';
import { NEXT, STATUS_LABEL, type VendorStatus } from '@/lib/vendor-orders';
import { buyerNotice, orderNotices } from '@/lib/order-notice';

type Order = { id: string; code: string; total: number; city: string; buyer_name: string; phone: string; created_at: string; order_items: { id: string; vendor_id: string; name: string; qty: number; vendor_status: VendorStatus }[] };

export function AdminOrders({ ar }: { ar: boolean }) {
  const qc = useQueryClient();
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState('');
  const [q, setQ] = useState('');
  const { data, isLoading, error } = useQuery({ queryKey: ['admin-orders'], queryFn: async () => {
    const { data, error } = await supabase.from('orders').select('id,code,total,city,buyer_name,phone,created_at,order_items(id,vendor_id,name,qty,vendor_status)').order('created_at', { ascending: false }).limit(200);
    if (error) throw error;
    return data as unknown as Order[];
  } });
  const stores = useQuery({ queryKey: ['admin-order-stores'], queryFn: async () => {
    const { data, error } = await supabase.from('vendors').select('id,name,phone,whatsapp');
    if (error) throw error;
    return data ?? [];
  } });
  if (isLoading) return <p className="py-4">…</p>;
  if (error || !data) return <p role="alert" className="py-4">{ar ? 'تعذر تحميل الطلبات.' : 'Commandes indisponibles.'}</p>;
  if (!data.length) return <p className="py-6 text-center text-muted-foreground">{ar ? 'لا توجد طلبات بعد.' : 'Aucune commande.'}</p>;
  const shown = data.filter(o => matchesOrder(o, q));
  return <>
  <input type="search" aria-label={ar ? 'بحث في الطلبات' : 'Rechercher une commande'} placeholder={ar ? 'رقم الطلب أو الهاتف أو اسم الزبون…' : 'Code, téléphone ou nom du client…'} value={q} onChange={e => setQ(e.target.value)} className="mb-2 w-full rounded-md border bg-background px-3 py-2 text-sm" />
  <p className="py-2 text-xs text-muted-foreground">{ar ? `${shown.length} طلب (البحث في آخر 200 طلب)` : `${shown.length} commande(s), parmi les 200 dernières`}</p>
  {shown.map(o => <article key={o.id} className="py-4">
    <div className="flex flex-wrap justify-between gap-2"><strong dir="ltr">{o.code}</strong><time className="text-sm text-muted-foreground" dateTime={o.created_at}>{new Date(o.created_at).toLocaleString('fr-MA', { dateStyle: 'short', timeStyle: 'short' })}</time><span>{o.buyer_name} · {o.city} · <a dir="ltr" className="underline" href={`tel:${o.phone}`}>{o.phone}</a></span><span>{mad(Number(o.total))}</span></div>
    {o.order_items.map(line => <div key={line.id} className="mt-2 flex flex-wrap items-center gap-2 text-sm">
      <span className="flex-1">{line.qty} × {line.name}</span>
      <span className="rounded-full bg-secondary px-3 py-1 text-xs font-bold">{STATUS_LABEL[line.vendor_status][ar ? 'ar' : 'fr']}</span>
      {NEXT[line.vendor_status].filter(a => a.to !== 'returned').map(a => <Button key={a.to} size="sm" variant={a.danger ? 'outline' : 'default'} disabled={busy === line.id} onClick={async () => {
        if (a.danger && !window.confirm(ar ? 'هل أنت متأكد؟ سيرجع المخزون تلقائيا.' : 'Confirmer ? Le stock sera restitué.')) return;
        setBusy(line.id); setMessage('');
        const { error: rpcError } = await supabase.rpc('vendor_update_order_item', { _item_id: line.id, _status: a.to });
        setBusy('');
        if (rpcError) setMessage(ar ? 'تعذر تغيير الحالة (تأكد من تشغيل ملف 0018).' : 'Changement impossible (migration 0018 ?).');
        else await qc.invalidateQueries({ queryKey: ['admin-orders'] });
      }}>{ar ? a.ar : a.fr}</Button>)}
      {(() => {
        const href = buyerNotice({ code: o.code, buyer: o.buyer_name, phone: o.phone, part: line.name, qty: line.qty, status: line.vendor_status, store: stores.data?.find(s => s.id === line.vendor_id)?.name ?? 'Garagima', origin: window.location.origin });
        return href ? <Button asChild size="sm" variant="outline"><a href={href} target="_blank" rel="noopener noreferrer">{ar ? 'أبلغ الزبون' : 'Prévenir le client'}</a></Button> : null;
      })()}
    </div>)}
    <div className="mt-3 flex flex-wrap gap-2">{orderNotices(o.code, o.order_items, stores.data ?? []).map(n => n.href
      ? <Button key={n.id} asChild size="sm" variant="outline"><a href={n.href} target="_blank" rel="noopener noreferrer">{ar ? `إشعار ${n.name} عبر واتساب` : `Prévenir ${n.name} (WhatsApp)`}</a></Button>
      : <span key={n.id} className="text-xs text-muted-foreground">{n.name}: {ar ? 'لا يوجد رقم واتساب صالح' : 'pas de numéro WhatsApp valide'}</span>)}</div>
  </article>)}{message && <p role="status" className="py-2 text-sm font-semibold text-destructive">{message}</p>}</>;
}

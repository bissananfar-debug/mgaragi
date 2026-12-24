import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { emailInvoice } from '@/lib/invoice-email.functions';
import { invoiceLink, whatsappNumber, type InvoiceData } from '@/lib/invoice';

export function InvoicePanel({ orderId, ar }: { orderId: string; ar: boolean }) {
  const qc = useQueryClient();
  const [vat, setVat] = useState(0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const key = ['invoice-for', orderId];
  const { data: invoice, isLoading } = useQuery({
    queryKey: key,
    queryFn: async () => {
      const { data, error } = await supabase.from('invoices').select('id, number, token, sent_at, buyer, total').eq('order_id', orderId).maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  async function issue() {
    setBusy(true); setMessage('');
    const { error } = await supabase.rpc('vendor_issue_invoice', { _order_id: orderId, _vat_rate: vat });
    setBusy(false);
    if (error) { setMessage(ar ? 'تعذر إصدار الفاتورة. يجب أن يكون الطلب مقبولا.' : "Impossible d'émettre la facture : la commande doit être acceptée."); return; }
    await qc.invalidateQueries({ queryKey: key });
  }
  async function sendEmail() {
    if (!invoice) return;
    setBusy(true); setMessage('');
    try {
      const r = await emailInvoice({ data: { invoiceId: invoice.id } });
      setMessage(r.ok ? (ar ? 'تم إرسال الفاتورة بالبريد ✓' : 'Facture envoyée par e-mail ✓')
        : r.reason === 'no-email' ? (ar ? 'لا يوجد بريد للزبون.' : "Pas d'e-mail pour ce client.")
        : r.reason === 'not-configured' ? (ar ? 'الإرسال بالبريد غير مفعّل بعد. استعمل واتساب أو انسخ الرابط.' : "L'envoi par e-mail n'est pas encore activé. Utilisez WhatsApp ou copiez le lien.")
        : (ar ? 'تعذر إرسال البريد.' : "Envoi de l'e-mail impossible."));
      if (r.ok) await qc.invalidateQueries({ queryKey: key });
    } catch { setMessage(ar ? 'تعذر إرسال البريد.' : "Envoi de l'e-mail impossible."); }
    setBusy(false);
  }
  async function markSent() { if (invoice) { await supabase.rpc('vendor_mark_invoice_sent', { _invoice_id: invoice.id }); await qc.invalidateQueries({ queryKey: key }); } }

  if (isLoading) return <p className="mt-3 text-sm">…</p>;
  const field = 'rounded-md border bg-background px-3 py-2 text-sm';
  if (!invoice) return <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg bg-secondary p-3">
    <label className="text-sm font-semibold" htmlFor={`vat-${orderId}`}>{ar ? 'الضريبة (TVA)' : 'TVA'}</label>
    <select id={`vat-${orderId}`} className={field} value={vat} onChange={e => setVat(Number(e.target.value))}><option value={0}>{ar ? 'بدون ضريبة' : 'Sans TVA'}</option><option value={20}>20%</option></select>
    <Button size="sm" disabled={busy} onClick={issue}>{ar ? 'إصدار الفاتورة' : 'Émettre la facture'}</Button>
    {message && <p role="alert" className="w-full text-sm text-destructive">{message}</p>}
  </div>;

  const buyer = invoice.buyer as InvoiceData['buyer'];
  const link = invoiceLink(window.location.origin, invoice.token);
  const text = `${ar ? 'فاتورتك رقم' : 'Votre facture'} ${invoice.number}: ${link}`;
  return <div className="mt-3 rounded-lg bg-secondary p-3 text-sm">
    <p className="font-semibold">{ar ? 'الفاتورة' : 'Facture'} <span className="font-mono">{invoice.number}</span>{invoice.sent_at ? (ar ? ' · أُرسلت ✓' : ' · envoyée ✓') : ''}</p>
    <div className="mt-2 flex flex-wrap gap-2">
      <Button size="sm" variant="outline" asChild><a href={link} target="_blank" rel="noopener noreferrer">{ar ? 'فتح / طباعة' : 'Ouvrir / imprimer'}</a></Button>
      <Button size="sm" variant="outline" onClick={() => navigator.clipboard.writeText(link).then(() => setMessage(ar ? 'تم نسخ الرابط ✓' : 'Lien copié ✓'), () => setMessage(link))}>{ar ? 'نسخ الرابط' : 'Copier le lien'}</Button>
      {buyer.phone && <Button size="sm" variant="outline" asChild><a href={`https://wa.me/${whatsappNumber(buyer.phone)}?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer" onClick={markSent}>WhatsApp</a></Button>}
      {buyer.email && <Button size="sm" variant="outline" asChild><a href={`mailto:${buyer.email}?subject=${encodeURIComponent(`Facture ${invoice.number}`)}&body=${encodeURIComponent(text)}`} onClick={markSent}>{ar ? 'بريدي' : 'Mon e-mail'}</a></Button>}
      <Button size="sm" disabled={busy} onClick={sendEmail}>{ar ? 'إرسال بالبريد' : 'Envoyer par e-mail'}</Button>
    </div>
    {message && <p role="status" className="mt-2 break-all">{message}</p>}
  </div>;
}

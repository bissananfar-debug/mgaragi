import { createFileRoute } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { Printer } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { mad } from '@/lib/data';
import { vatBreakdown, type InvoiceData } from '@/lib/invoice';
import { Button } from '@/components/ui/button';

export const Route = createFileRoute('/invoice/$token')({
  head: () => ({ meta: [{ title: 'Facture · فاتورة' }, { name: 'robots', content: 'noindex, nofollow' }] }),
  component: InvoicePage,
});

function InvoicePage() {
  const { token } = Route.useParams();
  const { data, isLoading } = useQuery({
    queryKey: ['invoice', token], retry: false, staleTime: 5 * 60_000,
    queryFn: async () => {
      if (!/^[0-9a-f-]{36}$/i.test(token)) return null;
      const { data: invoice, error } = await supabase.rpc('get_invoice', { _token: token });
      if (error) throw error;
      return (invoice as InvoiceData | null) ?? null;
    },
  });

  if (isLoading) return <p className="py-20 text-center">…</p>;
  if (!data) return <p role="alert" className="py-20 text-center text-lg">Facture introuvable · الفاتورة غير موجودة</p>;
  const { net, vat } = vatBreakdown(data.total, data.vat_rate);
  const s = data.seller; const b = data.buyer;
  return <main className="mx-auto max-w-3xl px-4 py-8">
    <style>{'@media print { header, footer, [data-no-print] { display: none !important; } body { background: #fff !important; } }'}</style>
    <div data-no-print className="mb-4 flex justify-end"><Button onClick={() => window.print()}><Printer />Imprimer · طباعة</Button></div>
    <article className="rounded-xl border bg-card p-6 sm:p-8">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b pb-4">
        <div><h1 className="font-display text-2xl font-extrabold">Facture · فاتورة</h1><p className="font-mono text-lg">{data.number}</p><p className="text-sm text-muted-foreground">{new Date(data.issued_at).toLocaleDateString('fr-MA')}</p></div>
        <div className="text-end text-sm"><p className="text-base font-bold">{s.legal_name ?? s.name}</p>{s.legal_name && s.name !== s.legal_name && <p>{s.name}</p>}<p>{s.city}</p>{s.phone && <p dir="ltr">{s.phone}</p>}{s.ice && <p>ICE : <span dir="ltr">{s.ice}</span></p>}{s.rc_number && <p>RC : {s.rc_number}{s.rc_city ? ` (${s.rc_city})` : ''}</p>}</div>
      </header>
      <section className="grid gap-1 border-b py-4 text-sm"><p className="font-semibold">Client · الزبون</p><p>{b.name}</p><p>{[b.address, b.city].filter(Boolean).join(', ')}</p>{b.phone && <p dir="ltr">{b.phone}</p>}{b.order_code && <p>Commande · الطلب : <span className="font-mono">{b.order_code}</span></p>}</section>
      <div className="overflow-x-auto"><table className="mt-4 w-full text-sm"><thead className="bg-secondary"><tr>{['Désignation · البيان', 'Réf. OEM', 'Qté', 'P.U.', 'Total'].map(h => <th key={h} className="p-2 text-start">{h}</th>)}</tr></thead>
        <tbody>{data.lines.map((line, i) => <tr key={i} className="border-b"><td className="p-2">{line.name}</td><td className="p-2 font-mono text-xs">{line.oem}</td><td className="p-2">{line.qty}</td><td className="p-2">{mad(line.unit_price)}</td><td className="p-2">{mad(line.qty * line.unit_price)}</td></tr>)}</tbody></table></div>
      <dl className="mt-4 ms-auto grid max-w-xs grid-cols-2 gap-1 text-sm">
        <dt>Sous-total</dt><dd className="text-end">{mad(data.subtotal)}</dd>
        {data.extras > 0 && <><dt>Livraison / pose</dt><dd className="text-end">{mad(data.extras)}</dd></>}
        {data.vat_rate > 0 && <><dt>Montant HT</dt><dd className="text-end">{mad(net)}</dd><dt>TVA {data.vat_rate}%</dt><dd className="text-end">{mad(vat)}</dd></>}
        <dt className="border-t pt-1 text-base font-bold">Total TTC · الإجمالي</dt><dd className="border-t pt-1 text-end text-base font-bold">{mad(data.total)}</dd>
      </dl>
      {data.vat_rate === 0 && <p className="mt-4 text-xs text-muted-foreground">TVA non applicable. Prix en dirhams marocains (MAD).</p>}
    </article>
  </main>;
}

import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { mad } from '@/lib/data';
import { vendorOrdersOptions } from '@/lib/vendor-orders';

export function VendorFinance({ vendorId, costs, ar }: { vendorId: string; costs: Map<string, number>; ar: boolean }) {
  const { data, isLoading, error } = useQuery(vendorOrdersOptions(vendorId));
  const [days, setDays] = useState(30);

  const stats = useMemo(() => {
    if (!data) return null;
    const since = days ? Date.now() - days * 86_400_000 : 0;
    const lines = data.lines.filter(l => Date.parse(l.updated_at) >= since);
    const total = (list: typeof lines) => list.reduce((sum, l) => sum + l.qty * Number(l.unit_price), 0);
    const delivered = lines.filter(l => l.vendor_status === 'delivered');
    const revenue = total(delivered);
    const known = delivered.filter(l => costs.has(l.product_id));
    const cost = known.reduce((sum, l) => sum + l.qty * (costs.get(l.product_id) ?? 0), 0);
    const commission = revenue * data.commissionPercent / 100;
    const byProduct = new Map<string, { name: string; qty: number; revenue: number; profit: number | null }>();
    for (const l of delivered) {
      const row = byProduct.get(l.product_id) ?? { name: l.name, qty: 0, revenue: 0, profit: costs.has(l.product_id) ? 0 : null };
      row.qty += l.qty; row.revenue += l.qty * Number(l.unit_price);
      if (row.profit !== null) row.profit += l.qty * (Number(l.unit_price) - (costs.get(l.product_id) ?? 0));
      byProduct.set(l.product_id, row);
    }
    return {
      revenue, cost, commission, profit: revenue - cost - commission, missingCost: delivered.length - known.length,
      inProgress: total(lines.filter(l => ['pending', 'accepted', 'shipped'].includes(l.vendor_status))),
      returned: total(lines.filter(l => l.vendor_status === 'returned')),
      rejected: lines.filter(l => l.vendor_status === 'rejected').length,
      deliveredCount: delivered.length, percent: data.commissionPercent,
      products: [...byProduct.values()].sort((a, b) => b.revenue - a.revenue),
    };
  }, [data, costs, days]);

  if (isLoading) return <p className="py-6 text-center text-sm">…</p>;
  if (error || !stats) return <p role="alert" className="py-6 text-center text-sm">{ar ? 'تعذر تحميل المالية.' : 'Finances indisponibles.'}</p>;
  const card = (label: string, value: string, tone = '') => <div className="rounded-xl border p-4"><p className="text-xs text-muted-foreground">{label}</p><p className={`mt-1 text-xl font-bold ${tone}`}>{value}</p></div>;

  return <div className="mt-4">
    <div className="mb-4 flex items-center gap-2"><label className="text-sm font-semibold" htmlFor="range">{ar ? 'الفترة' : 'Période'}</label>
      <select id="range" value={days} onChange={e => setDays(Number(e.target.value))} className="rounded-md border bg-background px-3 py-2 text-sm">
        <option value={7}>{ar ? '7 أيام' : '7 jours'}</option><option value={30}>{ar ? '30 يوما' : '30 jours'}</option><option value={90}>{ar ? '90 يوما' : '90 jours'}</option><option value={0}>{ar ? 'الكل' : 'Tout'}</option>
      </select></div>
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {card(ar ? 'المبيعات المسلّمة' : 'Ventes livrées', mad(stats.revenue))}
      {card(ar ? 'تكلفة الشراء' : "Coût d'achat", mad(stats.cost))}
      {card(`${ar ? 'عمولة المنصة' : 'Commission'} (${stats.percent}%)`, mad(stats.commission))}
      {card(ar ? 'الربح الصافي' : 'Bénéfice net', mad(stats.profit), stats.profit >= 0 ? 'text-green-700' : 'text-destructive')}
      {card(ar ? 'قيد التنفيذ' : 'En cours', mad(stats.inProgress))}
      {card(ar ? 'مرتجعات' : 'Retours', mad(stats.returned))}
      {card(ar ? 'طلبات مرفوضة' : 'Refusées', String(stats.rejected))}
      {card(ar ? 'طلبات مسلّمة' : 'Livrées', String(stats.deliveredCount))}
    </div>
    {stats.missingCost > 0 && <p className="mt-3 rounded-lg bg-secondary p-3 text-sm">{ar ? `${stats.missingCost} سطر مسلّم بدون سعر شراء، فالربح غير دقيق. أضف «سعر الشراء» في تبويب المخزون.` : `${stats.missingCost} ligne(s) livrée(s) sans prix d'achat : le bénéfice est incomplet. Renseignez le prix d'achat dans l'inventaire.`}</p>}
    <div className="mt-5 overflow-x-auto rounded-xl border"><table className="w-full text-sm"><thead className="bg-secondary"><tr>{[ar ? 'القطعة' : 'Pièce', ar ? 'الكمية' : 'Qté', ar ? 'المبيعات' : 'Ventes', ar ? 'الربح' : 'Marge'].map(h => <th key={h} className="p-3 text-start">{h}</th>)}</tr></thead>
      <tbody>{stats.products.map(p => <tr key={p.name} className="border-b"><td className="p-3 font-semibold">{p.name}</td><td className="p-3">{p.qty}</td><td className="p-3">{mad(p.revenue)}</td><td className="p-3">{p.profit === null ? '—' : mad(p.profit)}</td></tr>)}</tbody></table>
      {!stats.products.length && <p className="py-6 text-center text-muted-foreground">{ar ? 'لا مبيعات مسلّمة في هذه الفترة.' : 'Aucune vente livrée sur la période.'}</p>}</div>
  </div>;
}

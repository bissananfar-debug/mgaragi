import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, Ban, Banknote, CheckCircle2, ClipboardList, Eye, EyeOff, Megaphone, Package, PackageCheck, Pencil, RotateCcw, Save, Search, ShoppingBag, TrendingUp, Wallet, Settings, ChevronDown, ChevronUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { mad, type Product } from '@/lib/data';
import { marketPosition } from '@/lib/price-compare';
import { isValidOem } from '@/lib/oem';
import { thumbUrl } from '@/lib/thumbs';
import { vendorOrdersOptions } from '@/lib/vendor-orders';

export type VendorTab = 'stock' | 'orders' | 'finance' | 'requests' | 'insights' | 'settings';
export type StockItem = { id: string; vendor_id: string; name_fr: string; name_ar: string | null; oem: string; price: number; old_price: number | null; stock: number; active: boolean; image_url: string | null };
export type StockState = 'out' | 'low' | 'ok';
export const stockState = (stock: number): StockState => (stock < 1 ? 'out' : stock <= 2 ? 'low' : 'ok');

const usePending = (vendorId: string) => useQuery(vendorOrdersOptions(vendorId)).data?.lines.filter(l => l.vendor_status === 'pending').length ?? 0;

export function VendorStats({ items, sales, vendorId, ar }: { items: StockItem[]; sales: { qty: number; unit_price: number; order_id: string }[]; vendorId: string; ar: boolean }) {
  const pending = usePending(vendorId);
  const cards = [
    { I: Package, v: items.length, l: ar ? 'كل القطع' : 'Pièces', c: 'from-blue-500 to-blue-700' },
    { I: CheckCircle2, v: items.filter(i => i.stock > 0).length, l: ar ? 'متوفرة' : 'Disponibles', c: 'from-emerald-500 to-emerald-700' },
    { I: AlertTriangle, v: items.filter(i => stockState(i.stock) === 'low').length, l: ar ? 'قاربت على النفاد' : 'Stock faible', c: 'from-amber-500 to-orange-600' },
    { I: Ban, v: items.filter(i => i.stock < 1).length, l: ar ? 'نفدت' : 'Épuisées', c: 'from-rose-500 to-red-700' },
    { I: ShoppingBag, v: pending, l: ar ? 'طلبات جديدة' : 'Nouvelles commandes', c: 'from-violet-500 to-purple-700' },
    { I: Banknote, v: mad(sales.reduce((total, s) => total + s.qty * Number(s.unit_price), 0)), l: ar ? `مبيعات · ${new Set(sales.map(s => s.order_id)).size} طلب` : `Ventes · ${new Set(sales.map(s => s.order_id)).size} cmd`, c: 'from-teal-500 to-cyan-700' },
  ];
  return <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">{cards.map(({ I, v, l, c }) => <div key={l} className={`rounded-2xl bg-linear-to-br ${c} p-4 text-white shadow-md`}>
    <I className="size-6 opacity-90" /><p className="mt-2 font-display text-xl font-extrabold">{v}</p><p className="text-xs font-semibold opacity-90">{l}</p>
  </div>)}</div>;
}

export function VendorTabs({ tab, onChange, vendorId, ar }: { tab: VendorTab; onChange: (t: VendorTab) => void; vendorId: string; ar: boolean }) {
  const pending = usePending(vendorId);
  const tabs = [
    ['stock', ar ? 'المخزون' : 'Inventaire', Package, 'bg-blue-600 border-blue-600', 'text-blue-600'],
    ['orders', ar ? 'الطلبات' : 'Commandes', ClipboardList, 'bg-violet-600 border-violet-600', 'text-violet-600'],
    ['finance', ar ? 'المالية' : 'Finances', Wallet, 'bg-emerald-600 border-emerald-600', 'text-emerald-600'],
    ['requests', ar ? 'طلبات الزبائن' : 'Demandes', Megaphone, 'bg-orange-500 border-orange-500', 'text-orange-500'],
    ['insights', ar ? 'الأكثر طلباً' : 'Tendances', TrendingUp, 'bg-sky-600 border-sky-600', 'text-sky-600'],
    ['settings', ar ? 'إعدادات المتجر' : 'Ma boutique', Settings, 'bg-slate-700 border-slate-700', 'text-slate-600'],
  ] as const;
  return <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6" role="tablist">{tabs.map(([key, label, I, active, color]) => <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => onChange(key)} className={`flex items-center justify-center gap-2 rounded-xl border-2 p-3 text-sm font-bold transition ${tab === key ? `${active} text-white shadow-md` : 'bg-card hover:shadow'}`}>
    <I className={`size-5 ${tab === key ? '' : color}`} />{label}
    {key === 'orders' && pending > 0 && <span className="rounded-full bg-destructive px-2 text-xs text-destructive-foreground">{pending}</span>}
  </button>)}</div>;
}

type Props = {
  items: StockItem[]; costs: Map<string, number>; market: Product[]; busy: boolean; ar: boolean;
  onUpdate: (id: string, values: { price?: number; old_price?: number | null; stock?: number; active?: boolean }) => Promise<void>;
  onCost: (id: string, cost: number) => Promise<void>;
  onEdit: (id: string) => void;
};
type Filter = 'all' | 'ok' | 'low' | 'out' | 'hidden';

export function VendorStock(props: Props) {
  const { items, ar } = props;
  const [filter, setFilter] = useState<Filter>('all');
  const [q, setQ] = useState('');
  const match = (i: StockItem, f: Filter) => f === 'all' || (f === 'hidden' ? !i.active : f === 'ok' ? i.stock > 0 : stockState(i.stock) === f);
  const shown = items.filter(i => match(i, filter) && `${i.name_fr} ${i.name_ar ?? ''} ${i.oem}`.toLowerCase().includes(q.trim().toLowerCase()));
  const filters: [Filter, string][] = [['all', ar ? 'الكل' : 'Toutes'], ['ok', ar ? 'متوفرة' : 'Disponibles'], ['low', ar ? 'قليلة' : 'Stock faible'], ['out', ar ? 'نفدت' : 'Épuisées'], ['hidden', ar ? 'مخفية' : 'Masquées']];
  return <div className="mt-4">
    <label className="flex items-center gap-2 rounded-xl border bg-card px-3"><Search className="size-4 text-muted-foreground" /><input value={q} onChange={e => setQ(e.target.value)} aria-label={ar ? 'بحث في المخزون' : 'Rechercher dans le stock'} placeholder={ar ? 'بحث بالاسم أو OEM…' : 'Nom ou OEM…'} className="w-full bg-transparent py-3 text-sm outline-none" /></label>
    <div className="mt-3 flex flex-wrap gap-2">{filters.map(([key, label]) => <Button key={key} size="sm" variant={filter === key ? 'default' : 'outline'} aria-pressed={filter === key} onClick={() => setFilter(key)}>{label} ({items.filter(i => match(i, key)).length})</Button>)}</div>
    <div className="mt-4 grid gap-4 lg:grid-cols-2">{shown.map(item => <StockCard key={item.id} item={item} {...props} />)}</div>
    {!shown.length && <p className="py-8 text-center text-muted-foreground">{items.length ? (ar ? 'لا توجد نتائج.' : 'Aucun résultat.') : (ar ? 'لا توجد قطع بعد.' : 'Aucune pièce publiée.')}</p>}
  </div>;
}

function StockCard({ item, costs, market, busy, ar, onUpdate, onCost, onEdit }: Props & { item: StockItem }) {
  const [restock, setRestock] = useState(false);
  const [open, setOpen] = useState(false);
  const state = stockState(item.stock);
  const badge = state === 'out' ? { c: 'bg-red-600 text-white', t: ar ? 'غير متوفر' : 'Indisponible' } : state === 'low' ? { c: 'bg-amber-400 text-amber-950', t: ar ? `بقي ${item.stock}` : `Plus que ${item.stock}` } : { c: 'bg-emerald-600 text-white', t: ar ? 'متوفر' : 'Disponible' };
  const pos = marketPosition(market, { id: item.id, oem: item.oem, vendorId: item.vendor_id, price: Number(item.price) });
  const field = 'w-full min-w-0 rounded-md border bg-background p-2 text-sm';
  const cost = costs.get(item.id);
  const name = ar ? item.name_ar || item.name_fr : item.name_fr;
  return <article className={`rounded-2xl border-2 bg-card p-3 shadow-sm ${state === 'out' ? 'border-red-300 bg-red-50/60' : state === 'low' ? 'border-amber-300' : 'border-emerald-200'}`}>
    <div className="flex gap-3">
      {item.image_url ? <img src={thumbUrl(item.image_url)} alt="" loading="lazy" width={64} height={64} onError={e => { if (e.currentTarget.getAttribute('src') !== item.image_url) e.currentTarget.src = item.image_url!; }} className="size-16 shrink-0 rounded-xl object-cover" /> : <span className="grid size-16 shrink-0 place-items-center rounded-xl bg-muted"><Package /></span>}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-start justify-between gap-2"><h3 className="font-bold leading-snug">{name}</h3><span className={`rounded-full px-3 py-0.5 text-xs font-bold ${badge.c}`}>{badge.t}</span></div>
        {!item.oem?.trim() ? <p className="mt-1 text-xs text-muted-foreground">{ar ? 'بدون رقم OEM' : 'Sans référence OEM'}</p> : isValidOem(item.oem) ? <p className="mt-1 font-mono text-xs text-muted-foreground">OEM {item.oem}</p> : <button type="button" onClick={() => onEdit(item.id)} className="mt-1 inline-flex items-center gap-1 rounded bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-900"><AlertTriangle className="size-3" />{ar ? 'رقم OEM غير صحيح — صححه' : 'Référence OEM à corriger'}</button>}
        <p className="mt-1 text-xs">{!pos ? <span className="text-muted-foreground">{ar ? 'لا منافس' : 'Aucun concurrent'}</span> : <span className={pos.diff <= 0 ? 'font-bold text-green-700' : 'font-bold text-destructive'}>{pos.diff <= 0 ? (ar ? 'الأرخص ✓' : 'Le moins cher ✓') : `+${mad(pos.diff)}`} <span className="font-normal text-muted-foreground">{ar ? `أقل سعر ${mad(pos.lowest)} · ${pos.offers} بائع` : `Min ${mad(pos.lowest)} · ${pos.offers} vendeur(s)`}</span></span>}</p>
      </div>
    </div>

    <p className="mt-2 flex flex-wrap items-baseline gap-x-3 text-sm">
      <strong className="text-base">{mad(Number(item.price))}</strong>
      {Number(item.old_price) > Number(item.price) && <s className="text-muted-foreground">{mad(Number(item.old_price))}</s>}
      <span className="text-muted-foreground">{ar ? 'الكمية' : 'Quantité'}: <b className="text-foreground">{item.stock}</b></span>
    </p>
    {open && <>
    <form className="mt-3 flex items-end gap-2" onSubmit={async e => { e.preventDefault(); const form = new FormData(e.currentTarget); const price = Number(form.get('price')); const old = Number(form.get('old')); if (!(price > 0)) return; await onUpdate(item.id, { price, old_price: old > price ? old : null }); }}>
      <label className="flex-1 text-xs font-semibold">{ar ? 'الثمن' : 'Prix'}<input key={`price-${item.price}`} name="price" aria-label={`Prix ${item.name_fr}`} type="number" min="0.01" step="0.01" required defaultValue={Number(item.price)} className={`${field} font-bold`} /></label>
      <label className="flex-1 text-xs font-semibold">{ar ? 'قبل التخفيض' : 'Avant remise'}<input key={`old-${item.old_price}`} name="old" aria-label={`Prix avant remise ${item.name_fr}`} type="number" min="0" step="0.01" defaultValue={item.old_price ?? ''} className={field} /></label>
      <Button disabled={busy} size="icon" aria-label={`Enregistrer prix ${item.name_fr}`} title={ar ? 'حفظ الثمن' : 'Enregistrer le prix'}><Save /></Button>
    </form>
    <div className="mt-2 grid gap-2 sm:grid-cols-2">
      <form className="flex items-end gap-2" onSubmit={async e => { e.preventDefault(); await onUpdate(item.id, { stock: Number(new FormData(e.currentTarget).get('stock')) }); setRestock(false); }}>
        <label className="flex-1 text-xs font-semibold">{ar ? 'الكمية' : 'Quantité'}<input key={item.stock} name="stock" aria-label={`Stock ${item.name_fr}`} type="number" min="0" step="1" required defaultValue={item.stock} className={field} /></label>
        <Button disabled={busy} size="icon" aria-label={`Enregistrer ${item.name_fr}`} title={ar ? 'حفظ الكمية' : 'Enregistrer le stock'}><Save /></Button>
      </form>
      <form className="flex items-end gap-2" onSubmit={async e => { e.preventDefault(); await onCost(item.id, Number(new FormData(e.currentTarget).get('cost'))); }}>
        <label className="flex-1 text-xs font-semibold">{ar ? 'سعر الشراء (خاص)' : "Prix d'achat (privé)"}<input key={`cost-${cost}`} name="cost" aria-label={`Prix d'achat ${item.name_fr}`} type="number" min="0" step="0.01" required defaultValue={cost ?? ''} className={field} /></label>
        <Button disabled={busy} size="icon" variant="outline" aria-label={`Enregistrer prix d'achat ${item.name_fr}`}><Save /></Button>
      </form>
    </div>
    <Button type="button" size="sm" variant="outline" className="mt-2" disabled={busy} aria-pressed={item.active} onClick={() => void onUpdate(item.id, { active: !item.active })}>{item.active ? <Eye className="text-emerald-600" /> : <EyeOff className="text-muted-foreground" />}{item.active ? (ar ? 'ظاهرة للزبائن' : 'Visible') : (ar ? 'مخفية' : 'Masquée')}</Button>
    </>}
    {!item.active && !open && <p className="mt-2 flex items-center gap-1 text-xs font-bold text-muted-foreground"><EyeOff className="size-4" />{ar ? 'مخفية عن الزبائن' : 'Masquée aux clients'}</p>}

    {restock && <form className="mt-3 flex items-end gap-2 rounded-xl bg-emerald-50 p-2 text-emerald-950" onSubmit={async e => { e.preventDefault(); const n = Number(new FormData(e.currentTarget).get('qty')); if (!(n > 0)) return; await onUpdate(item.id, { stock: n }); setRestock(false); }}>
      <label className="flex-1 text-xs font-semibold">{ar ? 'كم قطعة وصلتك؟' : 'Quantité reçue ?'}<input name="qty" type="number" min="1" step="1" required defaultValue={1} autoFocus className={`${field} text-foreground`} /></label>
      <Button disabled={busy} className="bg-emerald-600 text-white hover:bg-emerald-700"><PackageCheck />{ar ? 'تأكيد' : 'Confirmer'}</Button>
    </form>}
    <div className="mt-3 flex flex-wrap gap-2 border-t pt-3">
      {item.stock > 0
        ? <Button size="sm" disabled={busy} className="bg-red-600 text-white hover:bg-red-700" onClick={() => { if (window.confirm(ar ? `تأكيد: «${name}» نفدت الكمية؟` : `Confirmer : « ${name} » est épuisée ?`)) void onUpdate(item.id, { stock: 0 }); }}><Ban />{ar ? 'نفدت الكمية' : 'Stock épuisé'}</Button>
        : <Button size="sm" disabled={busy} className="bg-emerald-600 text-white hover:bg-emerald-700" onClick={() => setRestock(v => !v)}><RotateCcw />{ar ? 'متوفر من جديد' : 'De nouveau en stock'}</Button>}
      <Button type="button" size="sm" variant="outline" aria-expanded={open} onClick={() => setOpen(v => !v)}>{open ? <ChevronUp /> : <ChevronDown />}{ar ? 'الثمن والكمية' : 'Prix et stock'}</Button>
      <Button size="sm" variant="outline" className="ms-auto" onClick={() => onEdit(item.id)}><Pencil className="text-blue-600" />{ar ? 'تعديل' : 'Modifier'}</Button>
    </div>
  </article>;
}

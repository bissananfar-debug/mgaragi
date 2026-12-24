import { RequestsInbox } from '@/components/RequestsInbox';
import { createFileRoute } from '@tanstack/react-router';
import { useMemo, useState } from 'react';
import { queryOptions, useSuspenseQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';
import { useStore } from '@/lib/store';
import { CITIES, mad } from '@/lib/data';
import { Button } from '@/components/ui/button';
import { Plus, Save, Package, Pencil, X } from 'lucide-react';
import { StoreAvatar } from '@/components/StoreAvatar';
import { VendorOrders } from '@/components/VendorOrders';
import { VendorFinance } from '@/components/VendorFinance';
import { useMarketProducts } from '@/lib/market';
import { marketPosition } from '@/lib/price-compare';
import { PartEditor } from '@/components/PartEditor';
import { VendorVerification } from '@/components/VendorVerification';
import { VendorContact } from '@/components/VendorContact';
import { normalizeWhatsappNumber } from '@/lib/contact';
import { galleryFromSpecs, productToDraft, type ProductDraft } from '@/lib/product-draft';

const vendorOptions = queryOptions({
  queryKey: ['own-vendor'],
  queryFn: async () => {
    const { data: user } = await supabase.auth.getUser();
    if (!user.user) throw new Error('Connexion requise');
    const { data: vendor, error } = await supabase.from('vendors').select('id,owner_id,name,city,verified,created_at,verified_at,phone,whatsapp,managed_by_admin,cover_url,description,avatar_url').eq('owner_id', user.user.id).maybeSingle();
    if (error) throw error;
    const { data: items, error: itemsError } = vendor ? await supabase.from('products').select('*').eq('vendor_id', vendor.id).order('created_at', { ascending: false }) : { data: [], error: null };
    if (itemsError) throw itemsError;
    const { data: sales, error: salesError } = vendor ? await supabase.from('order_items').select('qty, unit_price, order_id').eq('vendor_id', vendor.id) : { data: [], error: null };
    if (salesError) throw salesError;
    const { data: costRows } = vendor ? await supabase.from('product_costs').select('product_id, cost_price').eq('vendor_id', vendor.id) : { data: [] };
    return { vendor, items: items ?? [], sales: sales ?? [], costs: Object.fromEntries((costRows ?? []).map(row => [row.product_id, Number(row.cost_price)])) as Record<string, number>, userId: user.user.id };
  },
});

export const Route = createFileRoute('/_authenticated/vendor')({
  loader: ({ context }) => context.queryClient.ensureQueryData(vendorOptions),
  head: () => ({ meta: [{ title: 'Espace vendeur — Garagi' }, { name: 'description', content: 'Ouvrez votre boutique et gérez votre stock de pièces auto et moto.' }, { property: 'og:title', content: 'Espace vendeur — Garagi' }, { property: 'og:description', content: 'Votre boutique et vos ventes au Maroc.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' }] }),
  errorComponent: () => <p role="alert" className="p-6">Impossible de charger votre boutique.</p>,
  notFoundComponent: () => <p>Boutique introuvable.</p>,
  component: Vendor,
});

function Vendor() {
  const { lang, t } = useStore();
  const ar = lang === 'ar';
  const { data } = useSuspenseQuery(vendorOptions);
  const qc = useQueryClient();
  const { products: marketProducts } = useMarketProducts();
  const costs = useMemo(() => new Map(Object.entries(data.costs)), [data.costs]);
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [tab, setTab] = useState<'stock' | 'orders' | 'finance' | 'requests'>('stock');
  const inp = 'w-full rounded-md border bg-background px-3 py-2 text-sm';
  const editingProduct = data.items.find(item => item.id === editingId);

  async function refresh() {
    await qc.invalidateQueries({ queryKey: ['own-vendor'] });
    await qc.invalidateQueries({ queryKey: ['market-products'] });
  }

  async function updateProduct(id: string, values: { price?: number; old_price?: number | null; stock?: number; active?: boolean }) {
    if (!data.vendor) return;
    setBusy(true);
    const { error } = await supabase.from('products').update(values).eq('id', id).eq('vendor_id', data.vendor.id);
    setBusy(false);
    if (error) setMessage(ar ? 'تعذر الحفظ.' : 'Enregistrement impossible.');
    else { setMessage(ar ? 'تم الحفظ ✓' : 'Enregistré ✓'); await refresh(); }
  }

  async function saveCost(productId: string, cost: number) {
    if (!data.vendor || !(cost >= 0)) return;
    setBusy(true);
    const { error } = await supabase.from('product_costs').upsert({ product_id: productId, vendor_id: data.vendor.id, cost_price: cost, updated_at: new Date().toISOString() });
    setBusy(false);
    if (error) setMessage(ar ? 'تعذر حفظ سعر الشراء.' : "Prix d'achat non enregistré."); else { setMessage(ar ? 'تم الحفظ ✓' : 'Enregistré ✓'); await refresh(); }
  }

  async function saveFullProduct(d: ProductDraft, images: string[]) {
    if (!editingProduct || !data.vendor) throw new Error('store');
    const { description, ...fields } = d;
    const existingSpecs = editingProduct.specs && typeof editingProduct.specs === 'object' && !Array.isArray(editingProduct.specs) ? editingProduct.specs as Record<string, Json> : {};
    const { error } = await supabase.from('products').update({
      ...fields,
      old_price: d.old_price > d.price ? d.old_price : null,
      fits: d.fits.split(',').map(value => value.trim()).filter(Boolean),
      image_url: images[0] ?? null,
      specs: { ...existingSpecs, gallery: images, description },
    }).eq('id', editingProduct.id).eq('vendor_id', data.vendor.id);
    if (error) throw error;
    return editingProduct.id;
  }

  return <div className="mx-auto max-w-6xl px-4 py-8">
    <h1 className="font-display text-2xl font-bold">{data.vendor?.name ?? (ar ? 'فتح متجر بائع' : 'Ouvrir ma boutique')}</h1>
    {message && <p role="status" className="my-3 rounded-lg bg-secondary p-3 text-sm font-semibold">{message}</p>}
    {!data.vendor ? <form className="mt-6 grid max-w-lg gap-3" onSubmit={async e => {
      e.preventDefault();
      const form = new FormData(e.currentTarget);
      const phone = String(form.get('phone') ?? '').trim();
      const rawWhatsapp = String(form.get('whatsapp') ?? '').trim();
      const source = rawWhatsapp || phone;
      const whatsapp = source ? normalizeWhatsappNumber(source) : '';
      if (source && !whatsapp) { setMessage(ar ? 'رقم واتساب خاصو يكون هاتفا مغربيا صحيحا.' : 'Indiquez un numéro WhatsApp mobile marocain valide.'); return; }
      setBusy(true);
      const { error } = await supabase.from('vendors').insert({ owner_id: data.userId, name: String(form.get('name')), city: String(form.get('city')), phone: phone || null, whatsapp: whatsapp || null });
      setBusy(false);
      if (error) setMessage(ar ? 'تعذر فتح المتجر.' : 'Création impossible.'); else await refresh();
    }}>
      <input name="name" aria-label="Nom de la boutique" placeholder={ar ? 'اسم المتجر' : 'Nom de la boutique'} required minLength={2} maxLength={80} className={inp} />
      <select name="city" aria-label="Ville du magasin" required className={inp}><option value="">{t('city')}</option>{Object.values(CITIES).flat().map(city => <option key={city}>{city}</option>)}</select>
      <input name="phone" aria-label={ar ? 'هاتف المتجر' : 'Téléphone de la boutique'} placeholder={ar ? 'هاتف المتجر أو البائع' : 'Téléphone de la boutique'} type="tel" dir="ltr" maxLength={30} className={inp} />
      <input name="whatsapp" aria-label={ar ? 'واتساب المتجر' : 'WhatsApp de la boutique'} placeholder={ar ? 'رقم واتساب (اختياري)' : 'WhatsApp (optionnel)'} type="tel" dir="ltr" maxLength={30} className={inp} />
      <Button disabled={busy}>{ar ? 'فتح المتجر' : 'Créer ma boutique'}</Button>
    </form> : <>
      <div className="mt-4"><StoreAvatar vendorId={data.vendor.id} name={data.vendor.name} avatarUrl={data.vendor.avatar_url} ar={ar} onSaved={refresh} /></div>
      <VendorVerification vendor={data.vendor} ar={ar} />
      <VendorContact vendor={data.vendor} ar={ar} onSaved={refresh} />
      <div className="mt-5 flex flex-wrap gap-8 border-y py-4"><span><Package className="inline size-4" /> {data.items.length} {ar ? 'قطعة' : 'produits'}</span><span>{new Set(data.sales.map(sale => sale.order_id)).size} {t('orders')}</span><span>{mad(data.sales.reduce((total, sale) => total + sale.qty * Number(sale.unit_price), 0))}</span></div>
      <div className="mt-6 flex flex-wrap gap-2" role="tablist">{([['stock', ar ? 'المخزون' : 'Inventaire'], ['orders', ar ? 'الطلبات' : 'Commandes'], ['finance', ar ? 'المالية' : 'Finances'], ['requests', ar ? 'طلبات الزبائن' : 'Demandes']] as const).map(([key, label]) => <Button key={key} role="tab" aria-selected={tab === key} variant={tab === key ? 'default' : 'outline'} onClick={() => setTab(key)}>{label}</Button>)}</div>
      {tab === 'orders' && <VendorOrders vendorId={data.vendor.id} ar={ar} />}
      {tab === 'requests' && <RequestsInbox ar={ar} verified={Boolean(data.vendor.verified)} />}
      {tab === 'finance' && <VendorFinance vendorId={data.vendor.id} costs={costs} ar={ar} />}
      {tab === 'stock' && <>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-bold">{ar ? 'المخزون' : 'Inventaire'}</h2><Button onClick={() => { setOpen(!open); setEditingId(null); }}><Plus />{ar ? 'إضافة قطعة' : 'Ajouter une pièce'}</Button></div>
      {open && <PartEditor vendorId={data.vendor.id} onPublished={async warning => { setOpen(false); setMessage(warning ?? (ar ? 'تم نشر القطعة.' : 'Pièce publiée.')); await refresh(); }} />}
      {editingProduct && <div className="relative"><Button variant="ghost" size="sm" className="absolute end-3 top-3 z-10" onClick={() => setEditingId(null)}><X />{ar ? 'إلغاء' : 'Annuler'}</Button><PartEditor key={editingProduct.id} productId={editingProduct.id} vendorId={data.vendor.id} editing initialDraft={productToDraft(editingProduct)} initialImages={galleryFromSpecs(editingProduct.specs, editingProduct.image_url)} submit={saveFullProduct} onPublished={async warning => { setEditingId(null); setMessage(warning ?? (ar ? 'تم حفظ تعديلات القطعة ✓' : 'Modifications enregistrées ✓')); await refresh(); }} /></div>}
      <div className="mt-4 overflow-x-auto rounded-xl border"><table className="w-full text-sm"><thead className="bg-secondary"><tr>{['Produit', 'OEM', 'Prix MAD', ar ? 'السوق' : 'Marché', ar ? 'سعر الشراء' : "Prix d'achat", 'Stock', 'Visible', ''].map((heading, index) => <th className="p-3 text-start" key={`${heading}-${index}`}>{heading}</th>)}</tr></thead><tbody>{data.items.map(product => <tr key={product.id} className="border-b align-middle">
        <td className="min-w-48 p-3 font-semibold">{ar ? product.name_ar || product.name_fr : product.name_fr}</td>
        <td className="p-3 font-mono">{product.oem}</td>
        <td className="p-3"><form className="flex items-center gap-1" onSubmit={async e => { e.preventDefault(); const form = new FormData(e.currentTarget); const price = Number(form.get('price')); const old = Number(form.get('old')); if (!(price > 0)) return; await updateProduct(product.id, { price, old_price: old > price ? old : null }); }}><input key={`old-${product.old_price}`} name="old" aria-label={`Prix avant remise ${product.name_fr}`} title={ar ? 'الثمن قبل التخفيض' : 'Prix avant remise'} placeholder={ar ? 'قبل' : 'Avant'} type="number" min="0" step="0.01" defaultValue={product.old_price ?? ''} className="w-20 rounded-md border p-2 line-through" /><input key={`price-${product.price}`} name="price" aria-label={`Prix ${product.name_fr}`} type="number" min="0.01" step="0.01" required defaultValue={Number(product.price)} className="w-20 rounded-md border p-2 font-bold" /><Button disabled={busy} size="icon" title="Enregistrer le prix" aria-label={`Enregistrer prix ${product.name_fr}`}><Save /></Button></form></td>
        <td className="p-3 text-xs">{(() => {
          const pos = marketPosition(marketProducts, { id: product.id, oem: product.oem, vendorId: product.vendor_id, price: Number(product.price) });
          if (!pos) return <span className="text-muted-foreground">{ar ? 'لا منافس' : 'Aucun concurrent'}</span>;
          return <span className={pos.diff <= 0 ? 'font-bold text-green-700' : 'font-bold text-destructive'}>{pos.diff <= 0 ? (ar ? 'الأرخص ✓' : 'Le moins cher ✓') : `+${mad(pos.diff)}`}<span className="block font-normal text-muted-foreground">{ar ? `أقل سعر ${mad(pos.lowest)} · ${pos.offers} بائع` : `Min ${mad(pos.lowest)} · ${pos.offers} vendeur(s)`}</span></span>;
        })()}</td>
        <td className="p-3"><form className="flex items-center gap-1" onSubmit={async e => { e.preventDefault(); await saveCost(product.id, Number(new FormData(e.currentTarget).get('cost'))); }}><input key={`cost-${costs.get(product.id)}`} name="cost" aria-label={`Prix d'achat ${product.name_fr}`} type="number" min="0" step="0.01" required defaultValue={costs.get(product.id) ?? ''} className="w-20 rounded-md border p-2" /><Button disabled={busy} size="icon" title="Enregistrer" aria-label={`Enregistrer prix d'achat ${product.name_fr}`}><Save /></Button></form></td>
        <td className="p-3"><form className="flex gap-2" onSubmit={async e => { e.preventDefault(); const form = new FormData(e.currentTarget); await updateProduct(product.id, { stock: Number(form.get('stock')) }); }}><input key={product.stock} name="stock" aria-label={`Stock ${product.name_fr}`} type="number" min="0" step="1" required defaultValue={product.stock} className="w-20 rounded-md border p-2" /><Button disabled={busy} size="icon" title="Enregistrer le stock" aria-label={`Enregistrer ${product.name_fr}`}><Save /></Button></form></td>
        <td className="p-3"><input aria-label={`Visible ${product.name_fr}`} type="checkbox" checked={product.active} disabled={busy} onChange={e => updateProduct(product.id, { active: e.target.checked })} /></td>
        <td className="p-3"><Button variant="outline" size="sm" onClick={() => { setEditingId(product.id); setOpen(false); }}><Pencil />{ar ? 'تعديل كامل' : 'Modifier'}</Button></td>
      </tr>)}</tbody></table>{!data.items.length && <p className="py-8 text-center text-muted-foreground">{ar ? 'لا توجد قطع بعد.' : 'Aucune pièce publiée.'}</p>}</div>
      </>}
    </>}
  </div>;
}

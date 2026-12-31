import { BatchAdd } from '@/components/BatchAdd';
import { RequestsInbox } from '@/components/RequestsInbox';
import { storeSaveError } from '@/lib/store-errors';
import { createFileRoute, Link } from '@tanstack/react-router';
import { useMemo, useState } from 'react';
import { queryOptions, useSuspenseQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';
import { useStore } from '@/lib/store';
import { CITIES } from '@/lib/data';
import { Button } from '@/components/ui/button';
import { Plus, Store, X } from 'lucide-react';
import { VendorInsights } from '@/components/VendorInsights';
import { StoreAvatar } from '@/components/StoreAvatar';
import { VendorOrders } from '@/components/VendorOrders';
import { VendorFinance } from '@/components/VendorFinance';
import { useMarketProducts } from '@/lib/market';
import { VendorStats, VendorStock, VendorTabs, type VendorTab } from '@/components/VendorDashboard';
import { PartEditor } from '@/components/PartEditor';
import { VendorVerification } from '@/components/VendorVerification';
import { VendorContact } from '@/components/VendorContact';
import { normalizeWhatsappNumber } from '@/lib/contact';
import { PushToggle } from '@/components/PushToggle';
import { BulkImport } from '@/components/BulkImport';
import { PhotoQueue } from '@/components/PhotoQueue';
import { StoreCard } from '@/components/StoreCard';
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
  const [tab, setTab] = useState<VendorTab>('stock');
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
    const { description, warranty, ...fields } = d;
    const existingSpecs = editingProduct.specs && typeof editingProduct.specs === 'object' && !Array.isArray(editingProduct.specs) ? editingProduct.specs as Record<string, Json> : {};
    const { error } = await supabase.from('products').update({
      ...fields,
      old_price: d.old_price > d.price ? d.old_price : null,
      fits: d.fits.split(',').map(value => value.trim()).filter(Boolean),
      image_url: images[0] ?? null,
      specs: { ...existingSpecs, gallery: images, description, warranty },
    }).eq('id', editingProduct.id).eq('vendor_id', data.vendor.id);
    if (error) throw error;
    return editingProduct.id;
  }

  return <div className="mx-auto max-w-6xl px-4 py-8">
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-linear-to-r from-primary via-sky-600 to-emerald-500 p-5 text-white shadow-lg">
      <div><p className="text-xs font-bold uppercase opacity-85">{ar ? 'لوحة البائع' : 'Espace vendeur'}</p><h1 className="font-display text-2xl font-extrabold">{data.vendor?.name ?? (ar ? 'فتح متجر بائع' : 'Ouvrir ma boutique')}</h1></div>
      {data.vendor && <Button asChild variant="secondary"><Link to="/store/$id" params={{ id: data.vendor.id }}><Store />{ar ? 'شاهد متجرك' : 'Voir ma boutique'}</Link></Button>}
    </div>
    <p className="mt-3 text-sm"><Link to="/guide" className="inline-flex min-h-11 items-center font-bold text-primary underline">{ar ? 'دليل البائع: كيف تضيف القطع بالذكاء الاصطناعي' : 'Guide : ajouter des pièces avec l’IA'}</Link></p>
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
      if (error) setMessage(storeSaveError(error, ar, ar ? 'تعذر فتح المتجر.' : 'Création impossible.')); else { await qc.invalidateQueries({ queryKey: ['role'] }); await refresh(); }
    }}>
      <input name="name" aria-label="Nom de la boutique" placeholder={ar ? 'اسم المتجر' : 'Nom de la boutique'} required minLength={2} maxLength={80} className={inp} />
      <select name="city" aria-label="Ville du magasin" required className={inp}><option value="">{t('city')}</option>{Object.values(CITIES).flat().map(city => <option key={city}>{city}</option>)}</select>
      <input name="phone" aria-label={ar ? 'هاتف المتجر' : 'Téléphone de la boutique'} placeholder={ar ? 'هاتف المتجر أو البائع' : 'Téléphone de la boutique'} type="tel" dir="ltr" maxLength={30} className={inp} />
      <input name="whatsapp" aria-label={ar ? 'واتساب المتجر' : 'WhatsApp de la boutique'} placeholder={ar ? 'رقم واتساب (اختياري)' : 'WhatsApp (optionnel)'} type="tel" dir="ltr" maxLength={30} className={inp} />
      <Button disabled={busy}>{ar ? 'فتح المتجر' : 'Créer ma boutique'}</Button>
    </form> : <>
      {!data.vendor.whatsapp && <p className="mt-4 flex flex-wrap items-center gap-2 rounded-xl border-2 border-green-600 bg-green-50 p-3 text-sm font-semibold text-green-900">{ar ? 'أضف رقم واتساب المتجر: الزبائن المغاربة يراسلون قبل الشراء.' : 'Ajoutez le WhatsApp de la boutique : vos clients écrivent avant d’acheter.'}<Button type="button" size="sm" variant="outline" onClick={() => setTab('settings')}>{ar ? 'أضفه الآن' : 'Ajouter'}</Button></p>}
      <VendorTabs tab={tab} onChange={setTab} vendorId={data.vendor.id} ar={ar} />
      {tab === 'settings' && <>
        <div className="mt-4"><StoreAvatar vendorId={data.vendor.id} name={data.vendor.name} avatarUrl={data.vendor.avatar_url} ar={ar} onSaved={refresh} /></div>
        <PushToggle ar={ar} />
        <VendorContact vendor={data.vendor} ar={ar} onSaved={refresh} />
        <StoreCard store={data.vendor} ar={ar} />
        <VendorVerification vendor={data.vendor} ar={ar} />
      </>}
      {tab === 'finance' && <VendorStats items={data.items} sales={data.sales} vendorId={data.vendor.id} ar={ar} />}
      {tab === 'orders' && <PushToggle ar={ar} />}
      {tab === 'orders' && <VendorOrders vendorId={data.vendor.id} storeName={data.vendor.name} ar={ar} />}
      {tab === 'requests' && <RequestsInbox ar={ar} verified={Boolean(data.vendor.verified)} vendorId={data.vendor.id} />}
      {tab === 'insights' && <VendorInsights ar={ar} />}
      {tab === 'finance' && <VendorFinance vendorId={data.vendor.id} costs={costs} ar={ar} />}
      <div hidden={tab !== 'stock'}>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-bold">{ar ? 'المخزون' : 'Inventaire'}</h2><Button className="bg-green-600 text-white hover:bg-green-700" onClick={() => { setOpen(!open); setEditingId(null); }}><Plus />{ar ? 'إضافة قطعة' : 'Ajouter une pièce'}</Button></div>
      {open && <PartEditor vendorId={data.vendor.id} onPublished={async warning => { setOpen(false); setMessage(warning ?? (ar ? 'تم نشر القطعة.' : 'Pièce publiée.')); await refresh(); }} />}
      {editingProduct && <div id="part-edit" className="relative scroll-mt-52"><Button variant="ghost" size="sm" className="absolute end-3 top-3 z-10" onClick={() => setEditingId(null)}><X />{ar ? 'إلغاء' : 'Annuler'}</Button><PartEditor key={editingProduct.id} productId={editingProduct.id} vendorId={data.vendor.id} editing initialDraft={productToDraft(editingProduct)} initialImages={galleryFromSpecs(editingProduct.specs, editingProduct.image_url)} submit={saveFullProduct} onPublished={async warning => { setEditingId(null); setMessage(warning ?? (ar ? 'تم حفظ تعديلات القطعة ✓' : 'Modifications enregistrées ✓')); await refresh(); }} /></div>}
      <PhotoQueue ar={ar} vendorId={data.vendor.id} />
      <BatchAdd save={async ({ description, warranty: _warranty, ...fields }, images) => {
        const { data: saved, error } = await supabase.from('products').insert({ vendor_id: data.vendor!.id, ...fields, old_price: null, fits: fields.fits.split(',').map(s => s.trim()).filter(Boolean), image_url: images[0] ?? null, specs: { gallery: images, ...(description ? { description } : {}) }, active: true }).select('id').single();
        if (error) throw error;
        return saved.id;
      }} onDone={refresh} />
      <BulkImport ar={ar} existing={async () => data.items} onDone={async () => { await refresh(); await qc.invalidateQueries({ queryKey: ['photo-queue'] }); }} add={async ({ description, warranty: _warranty, ...fields }, images) => {
        const { data: saved, error } = await supabase.from('products').insert({ vendor_id: data.vendor!.id, ...fields, old_price: null, fits: fields.fits.split(',').map(s => s.trim()).filter(Boolean), image_url: images[0] ?? null, specs: { ...(description ? { description } : {}), ...(images.length ? { gallery: images } : {}) }, active: true }).select('id').single();
        if (error) throw error;
        return saved.id;
      }} />
      <VendorStock items={data.items} costs={costs} market={marketProducts} busy={busy} ar={ar} onUpdate={updateProduct} onCost={saveCost} onEdit={id => { setEditingId(id); setOpen(false); requestAnimationFrame(() => document.getElementById('part-edit')?.scrollIntoView({ behavior: 'smooth' })); }} />
      </div>
    </>}
  </div>;
}

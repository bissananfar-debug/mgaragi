import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Eye, EyeOff, Package, Pencil, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PartEditor } from '@/components/PartEditor';
import { supabase } from '@/integrations/supabase/client';
import type { Json, Tables } from '@/integrations/supabase/types';
import { mad } from '@/lib/data';
import { isAcceptableOem } from '@/lib/oem';
import { classifyOem } from '@/lib/oem-review';
import { OemAssist } from '@/components/OemAssist';
import { galleryFromSpecs, productToDraft, type ProductDraft } from '@/lib/product-draft';

type Item = { id: string; name_fr: string; oem: string; price: number; stock: number; active: boolean; vendor_id: string };

/** The part's photo through the site's own address, so the list never downloads full pictures. */
function Thumb({ id }: { id: string }) {
  const [failed, setFailed] = useState(false);
  return failed
    ? <span className="grid size-16 shrink-0 place-items-center rounded-lg bg-muted"><Package className="size-6 text-muted-foreground" /></span>
    : <img src={`/product-image/${id}/thumb`} alt="" loading="lazy" width={64} height={64} onError={() => setFailed(true)} className="size-16 shrink-0 rounded-lg border object-cover" />;
}

export function AdminProducts({ products, vendors, ar }: { products: Item[]; vendors: { id: string; name: string }[]; ar: boolean }) {
  const qc = useQueryClient();
  const [q, setQ] = useState('');
  const [oemFilter, setOemFilter] = useState<'all' | 'missing' | 'doubtful'>('all');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [editing, setEditing] = useState<Tables<'products'> | null>(null);
  const storeName = (id: string) => vendors.find((v) => v.id === id)?.name ?? '—';
  const shown = products.filter((p) => (oemFilter === 'all' || classifyOem(p.oem) === oemFilter) && `${p.name_fr} ${p.oem} ${storeName(p.vendor_id)}`.toLowerCase().includes(q.trim().toLowerCase()));

  const refresh = async () => {
    await qc.invalidateQueries({ queryKey: ['admin-content'] });
    await qc.invalidateQueries({ queryKey: ['market-products'] });
  };

  async function change(work: PromiseLike<{ error: unknown }>) {
    setBusy(true);
    const { error } = await work;
    if (error) setMessage(ar ? 'تعذر الحفظ.' : 'Enregistrement impossible.');
    else { setMessage(ar ? 'تم الحفظ ✓' : 'Enregistré ✓'); await refresh(); }
    setBusy(false);
  }

  async function open(id: string) {
    setMessage('');
    setBusy(true);
    const { data, error } = await supabase.from('products').select('*').eq('id', id).single();
    setBusy(false);
    if (error) setMessage(ar ? 'تعذر فتح القطعة.' : 'Pièce indisponible.');
    else setEditing(data);
  }

  async function save(draft: ProductDraft, images: string[]) {
    if (!editing) throw new Error('part');
    const { description, warranty, ...fields } = draft;
    const specs = editing.specs && typeof editing.specs === 'object' && !Array.isArray(editing.specs) ? editing.specs as Record<string, Json> : {};
    const { error } = await supabase.from('products').update({
      ...fields,
      old_price: draft.old_price > draft.price ? draft.old_price : null,
      fits: draft.fits.split(',').map((value) => value.trim()).filter(Boolean),
      image_url: images[0] ?? null,
      specs: { ...specs, gallery: images, description, warranty },
    }).eq('id', editing.id);
    if (error) throw error;
    return editing.id;
  }

  return (
    <div className="py-2">
      <input type="search" aria-label={ar ? 'بحث في القطع' : 'Rechercher une pièce'} placeholder={ar ? 'بحث بالاسم أو OEM أو المتجر…' : 'Nom, OEM ou boutique…'} value={q} onChange={(e) => setQ(e.target.value)} className="mb-2 w-full rounded-md border bg-background px-3 py-2 text-sm" />
      {products.some((p) => classifyOem(p.oem) !== 'ok') && (
        <div className="flex flex-wrap gap-2" role="group" aria-label={ar ? 'فلتر رقم OEM' : 'Filtre référence OEM'}>
          {([['all', ar ? 'كل القطع' : 'Toutes', products.length], ['missing', ar ? 'بدون OEM' : 'Sans OEM', products.filter((p) => classifyOem(p.oem) === 'missing').length], ['doubtful', ar ? 'OEM مشبوه' : 'OEM douteux', products.filter((p) => classifyOem(p.oem) === 'doubtful').length]] as const).map(([key, label, count]) => (
            <Button key={key} size="sm" variant={oemFilter === key ? 'default' : 'outline'} aria-pressed={oemFilter === key} onClick={() => setOemFilter(key)}>{label} ({count})</Button>
          ))}
        </div>
      )}
      {message && <p role="status" className="my-2 text-sm font-semibold">{message}</p>}
      <ul className="divide-y">
        {shown.map((p) => (
          <li key={p.id} className="py-3">
            <div className="flex gap-3">
              <Thumb id={p.id} />
              <div className="min-w-0 flex-1">
                <strong className="leading-snug">{p.name_fr}</strong>
                <p className="text-sm font-semibold text-primary">{storeName(p.vendor_id)}</p>
                <p className="text-sm text-muted-foreground">OEM {p.oem || '—'} · {mad(p.price)} · {ar ? 'الكمية' : 'Qté'} {p.stock}</p>
                {!isAcceptableOem(p.oem) && <span className="rounded bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-900">{ar ? 'رقم غير صحيح' : 'Référence douteuse'}</span>}
              </div>
            </div>
            <div className="mt-2 flex flex-wrap justify-end gap-2">
              <Button size="sm" variant="outline" disabled={busy} onClick={() => (editing?.id === p.id ? setEditing(null) : void open(p.id))}>{editing?.id === p.id ? <X /> : <Pencil />}{editing?.id === p.id ? (ar ? 'إغلاق' : 'Fermer') : (ar ? 'تعديل' : 'Modifier')}</Button>
              {!isAcceptableOem(p.oem) && <Button size="sm" variant="outline" disabled={busy} onClick={() => void change(supabase.from('products').update({ oem: '' }).eq('id', p.id))}>{ar ? 'مسح الرقم' : 'Effacer la réf.'}</Button>}
              <Button size="sm" variant="outline" disabled={busy} onClick={() => void change(supabase.from('products').update({ active: !p.active }).eq('id', p.id))}>{p.active ? <EyeOff /> : <Eye />}{p.active ? (ar ? 'إخفاء' : 'Masquer') : (ar ? 'إظهار' : 'Afficher')}</Button>
              <Button size="sm" variant="destructive" disabled={busy} aria-label={`Supprimer ${p.name_fr}`} onClick={() => { if (window.confirm(ar ? 'حذف القطعة؟' : 'Supprimer cette pièce ?')) void change(supabase.from('products').delete().eq('id', p.id)); }}><Trash2 /></Button>
            </div>
            {classifyOem(p.oem) !== 'ok' && editing?.id !== p.id && <OemAssist productId={p.id} ar={ar} onSaved={refresh} />}
            {editing?.id === p.id && (
              <div className="mt-2">
                <PartEditor key={editing.id} productId={editing.id} vendorId={editing.vendor_id} editing initialDraft={productToDraft(editing)} initialImages={galleryFromSpecs(editing.specs, editing.image_url)} submit={save}
                  onPublished={async (warning) => { setEditing(null); setMessage(warning ?? (ar ? 'تم حفظ تعديلات القطعة ✓' : 'Modifications enregistrées ✓')); await refresh(); }} />
              </div>
            )}
          </li>
        ))}
      </ul>
      {!shown.length && <p className="py-6 text-center text-muted-foreground">{ar ? 'لا توجد نتائج.' : 'Aucun résultat.'}</p>}
    </div>
  );
}

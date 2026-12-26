import { useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { SupabaseClient } from '@supabase/supabase-js';
import { Copy, Download, IdCard, Printer, QrCode, Share2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { CARD_HEIGHT, CARD_WIDTH, DESIGNS, SPECIALTIES, drawCard, drawQr, drawSheet, isValidSlug, loadCardFonts, loadCardPhotos, toSlug, type CardData, type Design, type Specialty } from '@/lib/store-card';

// The generated types do not include migration 0023 yet.
const db = () => supabase as unknown as SupabaseClient;

type Store = { id: string; name: string; city: string; phone: string | null; whatsapp: string | null };
type Details = { slug: string | null; owner_name: string | null; address: string | null; specialty: string | null };

function save(canvas: HTMLCanvasElement, name: string) {
  canvas.toBlob((blob) => {
    if (!blob) return;
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
  }, 'image/png');
}

export function StoreCard({ store, ar }: { store: Store; ar: boolean }) {
  const qc = useQueryClient();
  const { data, isError } = useQuery({
    queryKey: ['store-card', store.id],
    retry: false,
    queryFn: async () => {
      const { data: row, error } = await db().from('vendors').select('slug,owner_name,address,specialty').eq('id', store.id).single();
      if (error) throw error;
      return row as Details;
    },
  });
  const [form, setForm] = useState({ slug: '', owner: '', address: '', specialty: 'mechanic' as Specialty });
  const [shopPhoto, setShopPhoto] = useState('');
  useEffect(() => () => { if (shopPhoto) URL.revokeObjectURL(shopPhoto); }, [shopPhoto]);
  const [design, setDesign] = useState<Design>('classic');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!data) return;
    setForm({ slug: data.slug ?? toSlug(store.name), owner: data.owner_name ?? '', address: data.address ?? '', specialty: data.specialty && data.specialty in SPECIALTIES ? (data.specialty as Specialty) : 'mechanic' });
  }, [data, store.name]);

  const saved = data?.slug ?? '';
  const link = saved ? `${typeof window === 'undefined' ? '' : window.location.origin}/s/${saved}` : '';
  const phone = store.phone || store.whatsapp || '';

  useEffect(() => {
    if (!link || !data) return;
    let live = true;
    void Promise.all([loadCardPhotos(form.specialty, shopPhoto), loadCardFonts()]).then(([photos]) => {
      const ctx = live ? canvas.current?.getContext('2d') : null;
      const card: CardData = { store: store.name, owner: data.owner_name ?? '', phone, address: [data.address, store.city].filter(Boolean).join('، '), link, specialty: form.specialty };
      if (ctx) drawCard(ctx, card, design, photos, Boolean(shopPhoto));
    }).catch(() => { if (live) setMessage(ar ? 'تعذر رسم البطاقة، أعد تحميل الصفحة.' : 'Carte indisponible, rechargez la page.'); });
    return () => { live = false; };
  }, [link, data, store.name, store.city, phone, design, form.specialty, shopPhoto, ar]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const slug = saved || form.slug.replace(/-+$/, '');
    if (!isValidSlug(slug)) return setMessage(ar ? 'اسم الرابط: من 3 إلى 40 حرفاً لاتينياً أو رقماً أو شرطة.' : 'Lien : 3 à 40 lettres latines, chiffres ou tirets.');
    if (!saved && !window.confirm(ar ? `رابط متجرك سيكون /s/${slug} ولا يمكن تغييره بعد الحفظ. متأكد؟` : `Votre lien sera /s/${slug} et ne pourra plus changer. Confirmer ?`)) return;
    setBusy(true); setMessage('');
    const { error } = await db().from('vendors').update({ slug, owner_name: form.owner.trim() || null, address: form.address.trim() || null, specialty: form.specialty }).eq('id', store.id);
    setBusy(false);
    if (error) return setMessage(error.code === '23505' ? (ar ? 'هذا الاسم مأخوذ، اختر غيره.' : 'Ce nom est déjà pris.') : ar ? 'تعذر الحفظ.' : 'Enregistrement impossible.');
    setMessage(ar ? 'تم الحفظ ✓' : 'Enregistré ✓');
    await qc.invalidateQueries({ queryKey: ['store-card', store.id] });
  }

  function downloadQr() {
    const qr = document.createElement('canvas');
    qr.width = qr.height = 1200;
    drawQr(qr.getContext('2d')!, link, 0, 0, 1200);
    save(qr, `qr-${saved}.png`);
  }

  function downloadSheet() {
    const sheet = document.createElement('canvas');
    sheet.width = 2480; sheet.height = 3508;
    drawSheet(sheet.getContext('2d')!, canvas.current!);
    save(sheet, `cartes-a4-${saved}.png`);
  }

  async function share() {
    try {
      if (navigator.share) await navigator.share({ title: store.name, url: link });
      else { await navigator.clipboard.writeText(link); setMessage(ar ? 'تم نسخ الرابط ✓' : 'Lien copié ✓'); }
    } catch { /* the visitor closed the share sheet */ }
  }

  const input = 'w-full rounded-md border bg-background px-3 py-2 text-sm';
  return (
    <details className="my-4 rounded-xl border bg-card p-3 text-sm">
      <summary className="flex cursor-pointer items-center gap-2 font-bold"><IdCard className="size-5 text-primary" />{ar ? 'رابط متجري و QR وبطاقة العمل' : 'Mon lien, QR et carte de visite'}</summary>
      {isError ? <p className="mt-3">{ar ? 'هذه الميزة تحتاج إلى تشغيل ملف 0023_store_card.sql.' : 'Exécutez la migration 0023_store_card.sql.'}</p> : data && (
        <div className="mt-3 grid gap-4 lg:grid-cols-2">
          <form className="grid content-start gap-2" onSubmit={(e) => void submit(e)}>
            <label>{ar ? 'اسم الرابط الدائم (بحروف لاتينية)' : 'Nom du lien permanent'}
              <input dir="ltr" className={input} value={saved || form.slug} readOnly={Boolean(saved)} onChange={(e) => setForm({ ...form, slug: toSlug(e.target.value) })} placeholder="garage-amine" />
            </label>
            <label>{ar ? 'اسم البائع' : 'Nom du vendeur'}<input className={input} maxLength={60} value={form.owner} onChange={(e) => setForm({ ...form, owner: e.target.value })} /></label>
            <label>{ar ? 'العنوان (الحي والشارع)' : 'Adresse (quartier, rue)'}<input className={input} maxLength={120} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></label>
            <label>{ar ? 'التخصص' : 'Spécialité'}
              <select className={input} value={form.specialty} onChange={(e) => setForm({ ...form, specialty: e.target.value as Specialty })}>
                {Object.entries(SPECIALTIES).map(([id, s]) => <option key={id} value={id}>{ar ? s.ar : s.fr}</option>)}
              </select>
            </label>
            {!phone && <p className="text-destructive">{ar ? 'أضف رقم هاتف المتجر في معلومات المتجر أعلاه ليظهر على البطاقة.' : 'Ajoutez le téléphone de la boutique ci-dessus.'}</p>}
            <Button disabled={busy}>{ar ? 'حفظ' : 'Enregistrer'}</Button>
            {message && <p role="status">{message}</p>}
          </form>
          {link && <div className="space-y-2">
            <p dir="ltr" className="break-all font-mono text-xs">{link}</p>
            <div className="flex flex-wrap gap-2">{Object.entries(DESIGNS).map(([id, d]) => <Button key={id} type="button" size="sm" variant={design === id ? 'default' : 'outline'} onClick={() => setDesign(id as Design)}>{ar ? d.ar : d.fr}</Button>)}</div>
            <label className="block">{ar ? 'أو ضع صورة محلك أنت مكان الصورة العليا (اختياري)' : 'Ou mettez la photo de votre boutique (facultatif)'}
              <input type="file" accept="image/jpeg,image/png,image/webp" className="block w-full" onChange={(e) => { const file = e.target.files?.[0]; setShopPhoto(file ? URL.createObjectURL(file) : ''); }} />
            </label>
            <canvas ref={canvas} width={CARD_WIDTH} height={CARD_HEIGHT} className="w-full rounded-lg border shadow" aria-label={ar ? 'معاينة بطاقة العمل' : 'Aperçu de la carte'} />
            <div className="flex flex-wrap gap-2">
              <Button type="button" onClick={() => save(canvas.current!, `carte-${saved}.png`)}><Download />{ar ? 'تحميل البطاقة' : 'Carte'}</Button>
              <Button type="button" variant="outline" onClick={downloadSheet}><Printer />{ar ? 'ورقة A4 للطباعة (10)' : 'Planche A4 (10)'}</Button>
              <Button type="button" variant="outline" onClick={downloadQr}><QrCode />QR</Button>
              <Button type="button" variant="outline" onClick={() => void share()}><Share2 />{ar ? 'مشاركة الرابط' : 'Partager'}</Button>
              <Button type="button" variant="ghost" onClick={() => void navigator.clipboard.writeText(link).then(() => setMessage(ar ? 'تم نسخ الرابط ✓' : 'Lien copié ✓'))}><Copy />{ar ? 'نسخ' : 'Copier'}</Button>
            </div>
          </div>}
        </div>
      )}
    </details>
  );
}

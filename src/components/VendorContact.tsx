import { useState, type FormEvent } from 'react';
import { ImagePlus, MessageCircle, Phone, Save, Store, X } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { normalizeWhatsappNumber } from '@/lib/contact';
import { CITIES } from '@/lib/data';
import { prepareProductImage } from '@/lib/product-images';
import { storeSaveError } from '@/lib/store-errors';
import { storeImage } from '@/lib/image-storage';

type EditableVendor = {
  id: string;
  name: string;
  city: string;
  phone: string | null;
  whatsapp: string | null;
  cover_url: string | null;
  description: string | null;
};

export function VendorContact({ vendor, ar, onSaved }: { vendor: EditableVendor; ar: boolean; onSaved: () => Promise<void> }) {
  const [name, setName] = useState(vendor.name);
  const [city, setCity] = useState(vendor.city);
  const [phone, setPhone] = useState(vendor.phone ?? '');
  const [whatsapp, setWhatsapp] = useState(vendor.whatsapp ?? '');
  const [cover, setCover] = useState(vendor.cover_url ?? '');
  const [description, setDescription] = useState(vendor.description ?? '');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const input = 'w-full rounded-md border bg-background px-3 py-2.5 text-sm';

  async function chooseCover(file?: File) {
    if (!file) return;
    setBusy(true);
    setMessage('');
    try {
      setCover(await prepareProductImage(file));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : (ar ? 'تعذر تجهيز الصورة' : 'Image indisponible'));
    } finally {
      setBusy(false);
    }
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    const source = whatsapp.trim() || phone.trim();
    const normalized = source ? normalizeWhatsappNumber(source) : '';
    if (source && !normalized) {
      setMessage(ar ? 'رقم واتساب خاصو يكون هاتفا مغربيا، مثل 0612345678.' : 'WhatsApp doit être un mobile marocain, par exemple 0612345678.');
      return;
    }
    if (name.trim().length < 2 || !city) {
      setMessage(ar ? 'اكتب اسم المتجر واختر المدينة.' : 'Indiquez le nom et la ville de la boutique.');
      return;
    }
    setBusy(true);
    setMessage('');
    const coverUrl = cover ? await storeImage(cover) : '';
    setCover(coverUrl);
    const { error } = await supabase.from('vendors').update({
      name: name.trim(),
      city,
      description: description.trim() || null,
      cover_url: coverUrl || null,
      phone: phone.trim() || null,
      whatsapp: normalized || null,
    }).eq('id', vendor.id);
    setBusy(false);
    if (error) {
      setMessage(storeSaveError(error, ar, ar ? 'تعذر حفظ معلومات المتجر.' : 'Impossible d’enregistrer la boutique.'));
      return;
    }
    setWhatsapp(normalized);
    setMessage(ar ? 'تم حفظ معلومات المتجر ✓' : 'Boutique enregistrée ✓');
    await onSaved();
  }

  return (
    <form onSubmit={save} className="mt-5 rounded-xl border bg-card p-4 sm:p-5">
      <h2 className="flex items-center gap-2 font-display text-lg font-bold"><Store className="size-5 text-primary" />{ar ? 'معلومات المتجر والتواصل' : 'Boutique et contact clients'}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{ar ? 'هذه المعلومات تظهر للزبناء في صفحة متجرك وقطعك.' : 'Ces informations publiques apparaissent sur votre boutique et vos pièces.'}</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="grid gap-1.5 text-sm font-medium">{ar ? 'اسم المتجر' : 'Nom de la boutique'}<input aria-label={ar ? 'اسم المتجر' : 'Nom de la boutique'} required minLength={2} maxLength={80} value={name} onChange={e => setName(e.target.value)} className={input} /></label>
        <label className="grid gap-1.5 text-sm font-medium">{ar ? 'المدينة' : 'Ville'}<select aria-label={ar ? 'مدينة المتجر' : 'Ville de la boutique'} required value={city} onChange={e => setCity(e.target.value)} className={input}><option value="">—</option>{Object.values(CITIES).flat().map(item => <option key={item}>{item}</option>)}</select></label>
        <label className="grid gap-1.5 text-sm font-medium sm:col-span-2">{ar ? 'وصف المتجر' : 'Description de la boutique'}<textarea aria-label={ar ? 'وصف المتجر' : 'Description de la boutique'} rows={3} maxLength={1200} value={description} onChange={e => setDescription(e.target.value)} placeholder={ar ? 'التخصص، نوع القطع، الخبرة ومنطقة الخدمة…' : 'Spécialité, types de pièces, expérience et zone desservie…'} className={input} /></label>
        <div className="sm:col-span-2">
          <span className="mb-1.5 block text-sm font-medium">{ar ? 'صورة غلاف المتجر' : 'Photo de couverture'}</span>
          {cover ? <div className="relative overflow-hidden rounded-lg border"><img src={cover} alt={ar ? 'غلاف المتجر' : 'Couverture de la boutique'} className="h-44 w-full object-cover" /><Button type="button" size="icon" variant="secondary" aria-label={ar ? 'حذف صورة الغلاف' : 'Supprimer la couverture'} className="absolute end-2 top-2" onClick={() => setCover('')}><X /></Button></div> : <label className="flex min-h-28 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed bg-muted p-4 text-center"><ImagePlus className="size-6 text-primary" /><span className="text-sm font-semibold">{ar ? 'إضافة صورة الغلاف' : 'Ajouter une couverture'}</span><input aria-label={ar ? 'صورة غلاف المتجر' : 'Photo de couverture'} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={busy} onChange={e => { void chooseCover(e.target.files?.[0]); e.target.value = ''; }} /></label>}
        </div>
        <label className="grid gap-1.5 text-sm font-medium"><span className="flex items-center gap-2"><Phone className="size-4" />{ar ? 'هاتف المتجر أو البائع' : 'Téléphone de la boutique'}</span><input aria-label={ar ? 'هاتف المتجر' : 'Téléphone de la boutique'} type="tel" dir="ltr" maxLength={30} placeholder="0612345678" value={phone} onChange={e => setPhone(e.target.value)} className={input} /></label>
        <label className="grid gap-1.5 text-sm font-medium"><span className="flex items-center gap-2"><MessageCircle className="size-4" />{ar ? 'رقم واتساب' : 'Numéro WhatsApp'}</span><input aria-label={ar ? 'واتساب المتجر' : 'WhatsApp de la boutique'} type="tel" dir="ltr" maxLength={30} placeholder="0612345678" value={whatsapp} onChange={e => setWhatsapp(e.target.value)} className={input} /><span className="text-xs font-normal text-muted-foreground">{ar ? 'إذا تركته فارغًا سنستعمل رقم الهاتف.' : 'Si vide, le numéro de téléphone sera utilisé.'}</span></label>
      </div>
      <Button type="submit" disabled={busy} className="mt-4"><Save />{busy ? (ar ? 'جاري الحفظ…' : 'Enregistrement…') : (ar ? 'حفظ معلومات المتجر' : 'Enregistrer la boutique')}</Button>
      {message && <p role="status" className="mt-3 text-sm font-medium">{message}</p>}
    </form>
  );
}

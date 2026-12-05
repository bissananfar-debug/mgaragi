import { useState } from 'react';
import { MessageCircle, Phone, Save } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { normalizeWhatsappNumber } from '@/lib/contact';

export function VendorContact({ vendor, ar, onSaved }: { vendor: { id: string; phone: string | null; whatsapp: string | null }; ar: boolean; onSaved: () => Promise<void> }) {
  const [phone, setPhone] = useState(vendor.phone ?? '');
  const [whatsapp, setWhatsapp] = useState(vendor.whatsapp ?? '');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const input = 'w-full rounded-md border bg-background px-3 py-2 text-sm';

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const source = whatsapp.trim() || phone.trim();
    const normalized = source ? normalizeWhatsappNumber(source) : '';
    if (source && !normalized) {
      setMessage(ar ? 'رقم واتساب خاصو يكون هاتفا مغربيا، مثل 0612345678.' : 'WhatsApp doit être un mobile marocain, par exemple 0612345678.');
      return;
    }
    setBusy(true);
    setMessage('');
    const { error } = await supabase.from('vendors').update({ phone: phone.trim() || null, whatsapp: normalized || null }).eq('id', vendor.id);
    setBusy(false);
    if (error) {
      setMessage(ar ? 'تعذر حفظ أرقام التواصل.' : 'Impossible d’enregistrer les coordonnées.');
      return;
    }
    setWhatsapp(normalized);
    setMessage(ar ? 'تم حفظ أرقام التواصل ✓' : 'Coordonnées enregistrées ✓');
    await onSaved();
  }

  return (
    <form onSubmit={save} className="mt-5 rounded-xl border bg-card p-4">
      <h2 className="font-display text-lg font-bold">{ar ? 'التواصل مع الزبناء' : 'Contact clients'}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{ar ? 'تظهر هذه الأرقام في صفحة متجرك وقطعك، ويستطيع الزبون مراسلتك مباشرة.' : 'Ces coordonnées apparaissent sur votre boutique et vos pièces pour permettre le contact direct.'}</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1.5 text-sm font-medium"><span className="flex items-center gap-2"><Phone className="size-4" />{ar ? 'هاتف المتجر أو البائع' : 'Téléphone de la boutique'}</span><input aria-label={ar ? 'هاتف المتجر' : 'Téléphone de la boutique'} type="tel" dir="ltr" maxLength={30} placeholder="0612345678" value={phone} onChange={e => setPhone(e.target.value)} className={input} /></label>
        <label className="grid gap-1.5 text-sm font-medium"><span className="flex items-center gap-2"><MessageCircle className="size-4" />{ar ? 'رقم واتساب' : 'Numéro WhatsApp'}</span><input aria-label={ar ? 'واتساب المتجر' : 'WhatsApp de la boutique'} type="tel" dir="ltr" maxLength={30} placeholder="0612345678" value={whatsapp} onChange={e => setWhatsapp(e.target.value)} className={input} /><span className="text-xs font-normal text-muted-foreground">{ar ? 'إذا تركته فارغًا سنستعمل رقم الهاتف.' : 'Si vide, le numéro de téléphone sera utilisé.'}</span></label>
      </div>
      <Button type="submit" disabled={busy} className="mt-4"><Save />{busy ? (ar ? 'جاري الحفظ…' : 'Enregistrement…') : (ar ? 'حفظ أرقام التواصل' : 'Enregistrer les coordonnées')}</Button>
      {message && <p role="status" className="mt-3 text-sm font-medium">{message}</p>}
    </form>
  );
}

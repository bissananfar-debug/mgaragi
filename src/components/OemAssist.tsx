import { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { suggestOemForProduct } from '@/lib/oem-review.functions';
import { isValidOem } from '@/lib/oem';

type Result = Awaited<ReturnType<typeof suggestOemForProduct>>;
const LEVEL = { low: { ar: 'ثقة منخفضة', fr: 'confiance faible' }, medium: { ar: 'ثقة متوسطة', fr: 'confiance moyenne' }, high: { ar: 'ثقة جيدة', fr: 'confiance bonne' } } as const;

const REASONS = {
  'no-photo': { ar: 'لا توجد صورة محفوظة يمكن تحليلها (يلزم JPEG في تخزين الموقع).', fr: "Aucune photo analysable (JPEG du stockage du site requis)." },
  analysis: { ar: 'تعذر التحليل، حاول لاحقا.', fr: "Analyse impossible, réessayez plus tard." },
  forbidden: { ar: 'للمدير فقط.', fr: 'Réservé aux administrateurs.' },
  'not-found': { ar: 'القطعة غير موجودة.', fr: 'Pièce introuvable.' },
} as const;

/** AI help for a part whose reference is missing or made up. The reference is saved only when the admin chooses it. */
export function OemAssist({ productId, ar, onSaved }: { productId: string; ar: boolean; onSaved: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [manual, setManual] = useState('');
  const [message, setMessage] = useState('');
  const l = ar ? 'ar' : 'fr';

  async function analyze() {
    setBusy(true); setMessage(''); setResult(null);
    try { setResult(await suggestOemForProduct({ data: { productId } })); }
    catch { setMessage(ar ? 'تعذر الاتصال بالخادم.' : 'Serveur injoignable.'); }
    setBusy(false);
  }
  async function save(oem: string) {
    if (!isValidOem(oem)) { setMessage(ar ? 'هذا الرقم غير صالح: يلزم 4 رموز على الأقل مع رقم واحد، ولا يُقبل رقم وهمي.' : 'Référence refusée : 4 caractères minimum dont un chiffre, pas de numéro factice.'); return; }
    setBusy(true);
    const { error } = await supabase.from('products').update({ oem: oem.trim() }).eq('id', productId);
    setBusy(false);
    if (error) { setMessage(ar ? 'تعذر الحفظ.' : 'Enregistrement impossible.'); return; }
    setResult(null); setManual(''); setMessage(ar ? 'تم حفظ الرقم ✓' : 'Référence enregistrée ✓');
    await onSaved();
  }

  const ok = result && result.ok ? result : null;
  const candidates = ok ? [...(ok.read ? [{ oem: ok.read, confidence: 'high' as const, basis: ar ? 'مقروء من الصورة' : 'lu sur la photo', fromPhoto: true }] : []), ...ok.suggestions.filter(s => s.oem !== ok.read).map(s => ({ ...s, fromPhoto: false }))] : [];
  return <div className="mt-2 rounded-lg border border-dashed border-primary/40 bg-secondary/40 p-3">
    <Button type="button" size="sm" disabled={busy} onClick={analyze}><Sparkles />{busy ? (ar ? 'جاري التحليل…' : 'Analyse…') : (ar ? 'تعرّف على OEM بالذكاء الاصطناعي' : "Trouver l'OEM avec l'IA")}</Button>
    {message && <p role="status" className="mt-2 text-sm font-semibold">{message}</p>}
    {result && !result.ok && <p role="alert" className="mt-2 text-sm text-destructive">{REASONS[result.reason][l]}{result.reason === 'analysis' && 'code' in result ? ` [${result.code}]` : ''}</p>}
    {ok && <div className="mt-2 space-y-2 text-sm">
      {candidates.length ? <><p className="font-semibold">{ar ? 'أرقام محتملة (اختر ما تتأكد منه):' : 'Références possibles (choisissez celle dont vous êtes sûr) :'}</p>
        <div className="flex flex-wrap gap-2">{candidates.map(c => <Button key={c.oem} type="button" size="sm" variant="outline" disabled={busy} title={c.basis} onClick={() => void save(c.oem)}><span dir="ltr" className="font-mono">{c.oem}</span><span className="text-xs text-muted-foreground">{c.fromPhoto ? c.basis : LEVEL[c.confidence][l]}</span></Button>)}</div></>
        : <p className="text-muted-foreground">{ar ? 'لم يجد الذكاء الاصطناعي رقما موثوقا في الصور. أدخله يدويا إن كنت تعرفه.' : "L'IA n'a trouvé aucune référence fiable sur les photos. Saisissez-la si vous la connaissez."}</p>}
      {ok.price && <p className="text-xs text-muted-foreground">{ar ? `سعر تقريبي في المغرب: ${ok.price.low} – ${ok.price.high} درهم (تقدير)` : `Prix indicatif au Maroc : ${ok.price.low} – ${ok.price.high} MAD (estimation)`}</p>}
      <p className="text-xs text-muted-foreground">{ar ? 'اقتراحات تقريبية: قارنها بالقطعة قبل الحفظ.' : 'Suggestions approximatives : comparez avec la pièce avant de valider.'}</p>
    </div>}
    <form className="mt-2 flex gap-2" onSubmit={e => { e.preventDefault(); void save(manual); }}>
      <input value={manual} onChange={e => setManual(e.target.value)} dir="ltr" maxLength={40} placeholder={ar ? 'أو اكتب الرقم يدويا' : 'ou saisissez la référence'} aria-label={ar ? 'رقم OEM' : 'Référence OEM'} className="min-w-0 flex-1 rounded-md border bg-background px-3 py-2 text-sm" />
      <Button type="submit" size="sm" variant="outline" disabled={busy || !manual.trim()}>{ar ? 'حفظ' : 'Enregistrer'}</Button>
    </form>
  </div>;
}

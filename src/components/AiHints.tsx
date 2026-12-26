import { Lightbulb } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { z } from 'zod';
import type { photoAnalysisSchema } from '@/lib/product-draft';

type Analysis = z.infer<typeof photoAnalysisSchema>;
export type AiHintData = Pick<Analysis, 'oem_suggestions' | 'price_estimate'>;

const LEVEL = { low: { ar: 'ثقة منخفضة', fr: 'confiance faible' }, medium: { ar: 'ثقة متوسطة', fr: 'confiance moyenne' }, high: { ar: 'ثقة جيدة', fr: 'confiance bonne' } } as const;

/** AI guesses the seller can accept with one tap. Nothing is filled in without a click. */
export function AiHints({ hints, currentOem, ar, onOem, onPrice }: { hints: AiHintData | null; currentOem: string; ar: boolean; onOem: (oem: string) => void; onPrice: (price: number) => void }) {
  if (!hints) return null;
  const oems = currentOem.trim() ? [] : hints.oem_suggestions;
  const missing = !currentOem.trim() && !oems.length;
  const price = hints.price_estimate && hints.price_estimate.high >= hints.price_estimate.low ? hints.price_estimate : null;
  if (!oems.length && !price && !missing) return null;
  const middle = price ? Math.round((price.low + price.high) / 2) : 0;
  return <div role="region" aria-label={ar ? 'اقتراحات الذكاء الاصطناعي' : 'Suggestions IA'} className="mt-3 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">
    <p className="flex items-center gap-2 font-bold"><Lightbulb aria-hidden className="size-4" />{ar ? 'اقتراحات تقريبية، تحقق منها قبل النشر' : 'Suggestions approximatives, à vérifier avant de publier'}</p>
    {missing && <p className="mt-2">{ar ? 'لم يتعرف الذكاء الاصطناعي على رقم. اكتب نوع السيارة في خانة «السيارات المتوافقة» ثم أعد التحليل، أو صوّر الملصق المطبوع على القطعة.' : 'Aucune référence reconnue. Indiquez le véhicule puis relancez, ou photographiez l’étiquette de la pièce.'}</p>}
    {!!oems.length && <div className="mt-2"><p className="font-semibold">{ar ? 'أرقام OEM محتملة (لم تُقرأ من الصورة):' : 'Références OEM possibles (non lues sur la photo) :'}</p>
      <div className="mt-1 flex flex-wrap gap-2">{oems.map(s => <Button key={s.oem} type="button" size="sm" variant="outline" title={s.basis} onClick={() => onOem(s.oem)}><span dir="ltr" className="font-mono">{s.oem}</span><span className="text-xs text-muted-foreground">{LEVEL[s.confidence][ar ? 'ar' : 'fr']}</span></Button>)}</div>
      <p className="mt-1 flex flex-wrap gap-2 text-xs">{ar ? 'تأكد من الرقم:' : 'Vérifier :'} {oems.map(s => <a key={s.oem} className="underline" target="_blank" rel="noreferrer" href={`https://www.google.com/search?q=${encodeURIComponent(`${s.oem} OEM`)}`}><span dir="ltr">{s.oem} ↗</span></a>)}</p></div>}
    {price && <div className="mt-2"><p className="font-semibold">{ar ? `السعر التقريبي في السوق المغربية: ${price.low} – ${price.high} درهم` : `Prix estimé au Maroc : ${price.low} – ${price.high} MAD`} <span className="text-xs font-normal">({LEVEL[price.confidence][ar ? 'ar' : 'fr']})</span></p>
      <p className="text-xs">{price.basis}</p>
      <Button type="button" size="sm" variant="outline" className="mt-1" onClick={() => onPrice(middle)}>{ar ? `استعمال ${middle} درهم` : `Utiliser ${middle} MAD`}</Button></div>}
  </div>;
}

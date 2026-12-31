import { useEffect, useRef, useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { ChevronUp, Images, Send, Sparkles, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AiHints } from '@/components/AiHints';
import { BatchFitment } from '@/components/BatchFitment';
import { MAX_BATCH, editDraft, mergeUp, missingFields, newPart, readPart, type BatchPart } from '@/lib/batch-parts';
import { CATEGORIES } from '@/lib/data';
import { suggestFitments } from '@/lib/fitment-suggest.functions';
import { saveExtras } from '@/lib/part-fitment';
import { storeImages } from '@/lib/image-storage';
import { claimPhotos, DuplicatePhotoError } from '@/lib/photo-hash';
import { analyzePartPhoto } from '@/lib/photo-analysis.functions';
import { prepareProductImage } from '@/lib/product-images';
import { productDraftSchema, type ProductDraft } from '@/lib/product-draft';
import { syncSearchIndex } from '@/lib/search-sync.functions';
import { shareRecentProducts } from '@/lib/social.functions';
import { useStore } from '@/lib/store';

type Props = {
  /** Saves one part, with its uploaded photos, in the chosen store, and returns its id. */
  save: (draft: ProductDraft, images: string[]) => Promise<string>;
  onDone: () => Promise<void>;
};

const inp = 'w-full rounded-md border bg-background px-3 py-2 text-sm';

/** Many photos at once: the AI reads each part, the seller corrects them one by one, then publishes. */
export function BatchAdd({ save, onDone }: Props) {
  const { lang, t, vehicleType } = useStore();
  const ar = lang === 'ar';
  const analyze = useServerFn(analyzePartPhoto);
  const suggest = useServerFn(suggestFitments);
  const [parts, setParts] = useState<BatchPart[]>([]);
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const stop = useRef(false);
  // Leaving the page would lose the unpublished cards.
  useEffect(() => {
    if (!parts.length) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [parts.length]);
  useEffect(() => () => { stop.current = true; }, []);

  const change = (key: string, next: (p: BatchPart) => BatchPart) => { setParts((all) => all.map((p) => (p.key === key ? next(p) : p))); setConfirmed(false); };
  const field = <K extends keyof ProductDraft>(key: string, name: K, value: ProductDraft[K]) => change(key, (p) => editDraft(p, name, value));

  async function choose(files: File[]) {
    if (!files.length) return;
    const room = MAX_BATCH - parts.length;
    setBusy(ar ? 'جاري تجهيز الصور…' : 'Préparation des photos…');
    setMessage(files.length > room ? (ar ? `حتى ${MAX_BATCH} قطعة في المرة؛ أخذت أول ${room}.` : `${MAX_BATCH} pièces au maximum ; les ${room} premières sont prises.`) : '');
    const added: BatchPart[] = [];
    let bad = 0;
    for (const file of files.slice(0, room)) {
      try { added.push(newPart(crypto.randomUUID(), await prepareProductImage(file), vehicleType)); } catch { bad += 1; }
    }
    if (bad) setMessage(ar ? `تعذرت قراءة ${bad} صورة.` : `${bad} photo(s) illisible(s).`);
    setParts((all) => [...all, ...added]);
    setConfirmed(false);
    setBusy('');
  }

  async function findVehicles({ key, draft: d }: BatchPart) {
    if (!d.oem.trim()) return;
    change(key, (p) => ({ ...p, suggestions: [], suggestNote: '' }));
    // The reference may have been changed while waiting for the answer.
    const still = (next: (p: BatchPart) => BatchPart) => change(key, (p) => (p.draft.oem === d.oem ? next(p) : p));
    try {
      const r = await suggest({ data: { oem: d.oem, brand: d.brand, name: d.name_fr, category: d.category, vehicleType: d.vehicle_type } });
      if (r.error) { still((p) => ({ ...p, suggestNote: r.error! })); return; }
      still((p) => ({
        ...p, suggestions: r.vehicles,
        suggestNote: r.vehicles.length ? '' : ar ? 'لا توجد اقتراحات موثوقة لهذا الرقم. اختر السيارات يدوياً إن كنت متأكداً.' : 'Aucune suggestion fiable pour cette référence.',
        // Only fill what the seller left empty.
        extras: { ...p.extras, partType: p.extras.partType || r.partType, position: p.extras.position || r.position },
      }));
    } catch { still((p) => ({ ...p, suggestNote: ar ? 'تعذر البحث عن السيارات.' : 'Recherche des véhicules impossible.' })); }
  }

  async function suggestFor(part: BatchPart) {
    setBusy(ar ? 'جاري البحث عن السيارات المتوافقة…' : 'Recherche des véhicules compatibles…');
    await findVehicles(part);
    setBusy('');
  }

  async function readAll() {
    const waiting = parts.filter((p) => p.status !== 'read');
    stop.current = false;
    setMessage('');
    // One request at a time: the AI service limits how many it accepts per minute.
    for (const [i, part] of waiting.entries()) {
      if (stop.current) break;
      setBusy(ar ? `الذكاء الاصطناعي يقرأ القطعة ${i + 1} من ${waiting.length}…` : `Lecture de la pièce ${i + 1} sur ${waiting.length}…`);
      change(part.key, (p) => ({ ...p, status: 'reading' }));
      let error = '';
      try {
        const result = await analyze({ data: { images: part.images.slice(0, 4) } });
        if (result.suggestions) {
          const read = readPart(part, result.suggestions);
          change(part.key, (p) => readPart(p, result.suggestions!));
          await findVehicles(read);
        } else error = result.error ?? '';
      } catch { error = ar ? 'تعذر تحليل الصور' : 'Analyse impossible'; }
      if (error) {
        change(part.key, (p) => ({ ...p, status: 'failed', note: error }));
        if (/quota/i.test(error)) { setMessage(ar ? 'انتهت حصة الذكاء الاصطناعي الآن. انتظر قليلاً ثم اضغط «تعرف على الباقي».' : 'Quota de l’IA atteint. Attendez un peu puis relancez.'); break; }
      }
    }
    setBusy('');
  }

  async function publish() {
    const ready = parts.filter((p) => !p.pending && !missingFields(p.draft, ar).length);
    let done = 0;
    let failed = 0;
    let partly = 0;
    let repeated = '';
    setMessage('');
    for (const part of ready) {
      setBusy(ar ? `نشر ${done + failed + 1} من ${ready.length}…` : `Publication ${done + failed + 1} sur ${ready.length}…`);
      try {
        const remember = await claimPhotos(part.images);
        const id = await save(productDraftSchema.parse(part.draft), await storeImages(part.images));
        await remember(id).catch(() => undefined);
        done += 1;
        const { partType, position, fitments } = part.extras;
        // The part is already saved: a failure here must not lead to publishing it again.
        if (partType || position || fitments.length) await saveExtras(id, part.extras).catch(() => { partly += 1; });
        // Removed as soon as it is saved, so a second press never publishes it twice.
        setParts((all) => all.filter((p) => p.key !== part.key));
      } catch (e) { failed += 1; if (e instanceof DuplicatePhotoError) repeated = e.message; }
    }
    if (done) { void syncSearchIndex().catch(() => undefined); void shareRecentProducts().catch(() => undefined); await onDone(); }
    setMessage((ar ? `نشرت ${done} قطعة${failed ? `، وتعذر نشر ${failed} (بقيت في القائمة)` : ''}.` : `${done} pièce(s) publiée(s)${failed ? `, ${failed} en échec (toujours dans la liste)` : ''}.`) + (partly ? (ar ? ` لم يُحفظ النوع أو التوافق لـ${partly} قطعة: افتحها بالتعديل وأعد المحاولة.` : ` Type ou compatibilité non enregistré pour ${partly} pièce(s) : modifiez-les.`) : '') + (repeated ? ` ${repeated}` : ''));
    setConfirmed(false);
    setBusy('');
  }

  const unread = parts.filter((p) => p.status !== 'read').length;
  const readyCount = parts.filter((p) => !p.pending && !missingFields(p.draft, ar).length).length;
  const fitted = parts.some((p) => p.extras.fitments.length);

  return (
    <section className="my-4 rounded-xl border-2 border-primary bg-card p-3 sm:p-4">
      <h3 className="flex items-center gap-2 text-lg font-bold"><Images className="size-5 text-primary" />{ar ? 'إضافة عدة قطع من الصور' : 'Ajouter plusieurs pièces par photos'}</h3>
      <p className="mt-1 text-sm text-muted-foreground">{ar ? `اختر حتى ${MAX_BATCH} صورة، صورة لكل قطعة. راجع كل قطعة ثم انشرها كلها.` : `Jusqu’à ${MAX_BATCH} photos, une par pièce. Vérifiez chaque pièce puis publiez.`}</p>
      <label className={`mt-3 flex min-h-14 cursor-pointer items-center justify-center gap-2 rounded-md border-2 border-dashed bg-muted p-3 font-bold ${busy ? 'pointer-events-none opacity-50' : ''}`}>
        <Images className="size-6 text-primary" />{ar ? 'اختيار الصور' : 'Choisir les photos'}
        <input type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" disabled={Boolean(busy)} onChange={(e) => { void choose(Array.from(e.target.files ?? [])); e.target.value = ''; }} />
      </label>
      {parts.length > 0 && unread > 0 && <Button type="button" size="lg" className="mt-3 w-full" disabled={Boolean(busy)} onClick={() => void readAll()}><Sparkles />{unread === parts.length ? (ar ? `تعرف على الكل (${unread})` : `Reconnaître tout (${unread})`) : (ar ? `تعرف على الباقي (${unread})` : `Reconnaître le reste (${unread})`)}</Button>}
      {busy && <p role="status" className="mt-3 text-sm font-semibold">{busy}</p>}
      {message && <p role="status" className="mt-3 rounded-md bg-secondary p-3 text-sm font-semibold">{message}</p>}

      <ol className="mt-3 grid gap-3">
        {parts.map((part, index) => {
          const d = part.draft;
          const missing = missingFields(d, ar);
          return (
            <li key={part.key} className={`rounded-xl border-2 p-3 ${missing.length || part.pending ? '' : 'border-green-600'}`}>
              <div className="flex flex-wrap items-center gap-2">
                <strong>{ar ? 'قطعة' : 'Pièce'} <bdi>{index + 1}</bdi></strong>
                <span className="text-xs text-muted-foreground">{part.status === 'reading' ? (ar ? 'جاري التعرف…' : 'Lecture…') : part.status === 'read' ? (ar ? 'قرأها الذكاء الاصطناعي' : 'Lue par l’IA') : part.status === 'failed' ? (ar ? 'لم تُقرأ' : 'Non lue') : ''}</span>
                <span className="ms-auto flex gap-2">
                  {index > 0 && <Button type="button" variant="outline" size="sm" disabled={Boolean(busy)} onClick={() => { setParts((all) => mergeUp(all, index)); setConfirmed(false); }}><ChevronUp />{ar ? 'صورة للقطعة السابقة' : 'Joindre à la précédente'}</Button>}
                  <Button type="button" variant="outline" size="icon" aria-label={ar ? `حذف القطعة ${index + 1}` : `Supprimer la pièce ${index + 1}`} disabled={Boolean(busy)} onClick={() => setParts((all) => all.filter((p) => p.key !== part.key))}><Trash2 /></Button>
                </span>
              </div>
              <div className="mt-2 flex gap-2 overflow-x-auto">{part.images.map((src, i) => <img key={i} src={src} alt={`${ar ? 'صورة' : 'Photo'} ${i + 1}`} className="size-24 shrink-0 rounded-md border object-contain" />)}</div>
              {part.note && <p className="mt-2 text-xs text-muted-foreground">{part.note}</p>}
              <AiHints hints={part.hints} currentOem={d.oem} ar={ar} onOem={(v) => change(part.key, (p) => ({ ...editDraft(p, 'oem', v), guessedOem: v }))} onPrice={(v) => field(part.key, 'price', v)} />
              <fieldset disabled={Boolean(busy)} className="mt-2 grid gap-2 sm:grid-cols-3">
                {([['name_fr', ar ? 'اسم القطعة بالفرنسية' : 'Nom de la pièce'], ['name_ar', 'اسم القطعة'], ['brand', ar ? 'الماركة' : 'Marque'], ['oem', ar ? 'رقم OEM (اختياري)' : 'Référence OEM']] as const).map(([name, label]) => <label key={name} className="grid gap-1 text-sm">{label}<input className={inp} value={d[name]} onChange={(e) => field(part.key, name, e.target.value)} /></label>)}
                <label className="grid gap-1 text-sm">{ar ? 'الثمن (MAD)' : 'Prix (MAD)'}<input className={inp} type="number" inputMode="decimal" min="0" step="0.01" value={d.price || ''} onChange={(e) => field(part.key, 'price', Number(e.target.value))} /></label>
                <label className="grid gap-1 text-sm">{ar ? 'الكمية' : 'Quantité'}<input className={inp} type="number" inputMode="numeric" min="0" step="1" value={d.stock} onChange={(e) => field(part.key, 'stock', Number(e.target.value))} /></label>
                <label className="grid gap-1 text-sm">{ar ? 'الحالة' : 'État'}<select className={inp} value={d.condition} onChange={(e) => field(part.key, 'condition', e.target.value as ProductDraft['condition'])}>{(['oem', 'adaptable', 'used'] as const).map((c) => <option key={c} value={c}>{t(c)}</option>)}</select></label>
                <label className="grid gap-1 text-sm">{ar ? 'التصنيف' : 'Catégorie'}<select className={inp} value={d.category} onChange={(e) => field(part.key, 'category', e.target.value as ProductDraft['category'])}>{CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c[lang]}</option>)}</select></label>
                <label className="grid gap-1 text-sm">{ar ? 'نوع المركبة' : 'Véhicule'}<select className={inp} value={d.vehicle_type} onChange={(e) => field(part.key, 'vehicle_type', e.target.value as ProductDraft['vehicle_type'])}><option value="car">{ar ? 'سيارات' : 'Voitures'}</option><option value="moto">{ar ? 'دراجات نارية' : 'Motos'}</option></select></label>
                <label className="grid gap-1 text-sm sm:col-span-3">{ar ? 'الوصف' : 'Description'}<textarea className={inp} rows={2} maxLength={3000} value={d.description} onChange={(e) => field(part.key, 'description', e.target.value)} /></label>
              </fieldset>
              <BatchFitment part={part} ar={ar} busy={Boolean(busy)} onSuggest={() => void suggestFor(part)} onExtras={(extras) => change(part.key, (p) => ({ ...p, extras: { ...p.extras, ...extras } }))} onPending={(pending) => setParts((all) => all.map((p) => (p.key === part.key ? { ...p, pending } : p)))} />
              {part.guessedOem && d.oem === part.guessedOem && <p role="alert" className="mt-2 text-sm font-semibold text-destructive">{ar ? 'رقم OEM من اقتراح الذكاء الاصطناعي، قارنه بالقطعة قبل النشر.' : 'Référence suggérée par l’IA : comparez avec la pièce.'}</p>}
              {part.pending && <p className="mt-2 text-sm font-semibold text-amber-800">{ar ? 'اضغط «إضافة هذه السيارة» أو امسح اختيار الماركة.' : 'Ajoutez le véhicule en cours ou effacez la marque.'}</p>}
              {missing.length > 0 && <p className="mt-2 text-sm font-semibold text-amber-800">{ar ? 'ينقص: ' : 'Manque : '}{missing.join('، ')}</p>}
            </li>
          );
        })}
      </ol>

      {parts.length > 0 && <div className="mt-4">
        <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1 size-5" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />{fitted ? (ar ? 'راجعت كل قطعة: الاسم ورقم OEM والحالة والثمن والكمية، وأؤكد أنها تناسب السيارات المذكورة.' : 'J’ai vérifié chaque pièce : nom, référence, état, prix, stock et véhicules compatibles.') : (ar ? 'راجعت كل قطعة: الاسم ورقم OEM والحالة والثمن والكمية.' : 'J’ai vérifié chaque pièce : nom, référence, état, prix et stock.')}</label>
        <Button type="button" size="lg" className="mt-3 w-full bg-green-600 text-white hover:bg-green-700" disabled={!confirmed || !readyCount || Boolean(busy)} onClick={() => void publish()}><Send />{ar ? `نشر القطع الجاهزة (${readyCount} من ${parts.length})` : `Publier les pièces prêtes (${readyCount}/${parts.length})`}</Button>
      </div>}
    </section>
  );
}

import { storeImages } from '@/lib/image-storage';
import { syncSearchIndex } from '@/lib/search-sync.functions';
import { useEffect, useState } from 'react';
import { FitmentFields, fitmentLabel } from '@/components/FitmentFields';
import { emptyExtras, loadExtras, saveExtras, type PartExtras } from '@/lib/part-fitment';
import { findPartType, POSITIONS, SECTIONS, sectionParts } from '@/lib/part-tree';
import { suggestFitments } from '@/lib/fitment-suggest.functions';
import type { Suggestion } from '@/lib/fitment-suggest';
import { shareRecentProducts } from '@/lib/social.functions';
import { useServerFn } from '@tanstack/react-start';
import { Button } from '@/components/ui/button';
import { CATEGORIES, mad } from '@/lib/data';
import { useStore } from '@/lib/store';
import { supabase } from '@/integrations/supabase/client';
import { analyzePartPhoto } from '@/lib/photo-analysis.functions';
import { prepareProductImage } from '@/lib/product-images';
import { WARRANTY_MONTHS, warrantyLabel } from '@/lib/warranty';
import { otherOffers } from '@/lib/price-compare';
import { applyPhotoSuggestions, emptyDraft, photoEstimate, productDraftSchema, type PhotoEstimate, type ProductDraft } from '@/lib/product-draft';
import { Camera, Sparkles, Eye, ArrowLeft, Send, X } from 'lucide-react';

export function PartEditor({ vendorId, onPublished, submit, initialDraft, initialImages = [], editing = false, productId }: {vendorId:string;onPublished:(warning?:string)=>Promise<void>;submit?:(d:ProductDraft,images:string[])=>Promise<string>;initialDraft?:ProductDraft;initialImages?:string[];editing?:boolean;productId?:string}) {
 const {lang,t,vehicleType} = useStore(); const ar = lang==='ar';
 const [draft,setDraft] = useState<ProductDraft>(initialDraft ? {...initialDraft} : {...emptyDraft,vehicle_type:vehicleType}); const [images,setImages] = useState<string[]>(initialImages.slice(0,6));
 const [busy,setBusy] = useState(false); const [review,setReview] = useState(false); const [message,setMessage] = useState(''); const [notes,setNotes] = useState(''); const [confirmed,setConfirmed] = useState(false);
 const suggest = useServerFn(suggestFitments); const [suggestions,setSuggestions] = useState<Suggestion[]>([]); const [suggestNote,setSuggestNote] = useState(''); const [suggesting,setSuggesting] = useState(false);
 const [estimate,setEstimate] = useState<PhotoEstimate|null>(null); const [guessedOem,setGuessedOem] = useState('');
 const [listed,setListed] = useState<{min:number;max:number;count:number}|null>(null);
 // Real prices other sellers ask on Garagi for the same reference (read or suggested).
 const priceRef = draft.oem.trim() || estimate?.oem || '';
 useEffect(()=>{setListed(null);if(priceRef.length<5)return;let live=true;const timer=setTimeout(async()=>{try{const {data}=await supabase.from('products').select('id, oem, price, stock, vendor_id').eq('active',true).limit(1000);const found=otherOffers((data??[]).map(p=>({id:p.id,oem:p.oem,price:Number(p.price),stock:p.stock,vendorId:p.vendor_id})),{id:productId??'',oem:priceRef,vendorId});if(live&&found.length)setListed({min:found[0]!.price,max:found[found.length-1]!.price,count:found.length});}catch{/* comparison is optional */}},500);return()=>{live=false;clearTimeout(timer);};},[priceRef,productId,vendorId]);
 async function findVehicles(d:ProductDraft) {
  if(!d.oem.trim()){setSuggestNote(ar?'لم أجد رقم OEM. صوّر الرقم المطبوع على القطعة أو اكتبه.':'Référence OEM introuvable : photographiez-la ou saisissez-la.');return;}
  setSuggesting(true);setSuggestNote('');setSuggestions([]);
  try {
   const r=await suggest({data:{oem:d.oem,brand:d.brand,name:d.name_fr,category:d.category,vehicleType:d.vehicle_type}});
   if(r.error){setSuggestNote(r.error);return;}
   setSuggestions(r.vehicles);
   // Only fill what the seller left empty.
   setExtras(x=>({...x,partType:x.partType||r.partType,position:x.position||r.position}));setConfirmed(false);
   if(!r.vehicles.length)setSuggestNote(ar?'لا توجد اقتراحات موثوقة لهذا الرقم. اختر السيارات يدوياً إن كنت متأكداً.':'Aucune suggestion fiable pour cette référence.');
  } catch {setSuggestNote(ar?'تعذر البحث عن السيارات.':'Recherche des véhicules impossible.');}
  finally {setSuggesting(false);}
 }
 const analyze = useServerFn(analyzePartPhoto); const inp='w-full rounded-md border bg-background px-3 py-2.5 text-sm';
 const [extras,setExtras] = useState<PartExtras>(emptyExtras); const [pending,setPending] = useState(false);
 // Stored values must be loaded before saving, otherwise an edit would erase them.
 const [extrasState,setExtrasState] = useState<'loading'|'ready'|'unavailable'>(productId?'loading':'ready');
 useEffect(()=>{if(!productId)return;let live=true;loadExtras(productId).then(x=>{if(live){setExtras(x);setExtrasState('ready');}}).catch(()=>{if(live)setExtrasState('unavailable');});return()=>{live=false;};},[productId]);
 function extra(next:Partial<PartExtras>) {setExtras(x=>({...x,...next}));setConfirmed(false);setMessage('');}
 function field<K extends keyof ProductDraft>(key:K,value:ProductDraft[K]) {if(key==='oem'||key==='vehicle_type'||key==='category'){setSuggestions([]);setSuggestNote('');}setDraft(d=>({...d,[key]:value}));setConfirmed(false);}
 async function create(d:ProductDraft,urls:string[]):Promise<string> {
  const {description,warranty,...fields}=d;
  const {data,error}=await supabase.from('products').insert({vendor_id:vendorId,...fields,old_price:d.old_price>d.price?d.old_price:null,fits:d.fits.split(',').map(s=>s.trim()).filter(Boolean),image_url:urls[0]??null,specs:{gallery:urls,...(description?{description}:{}),...(warranty?{warranty}:{})},active:true}).select('id').single();
  if(error)throw error;
  return data.id;
 }
 async function publish() {
  if(!confirmed)return;setBusy(true);
  try {
   const d=productDraftSchema.parse(draft); const urls=await storeImages(images);
   const id=await (submit??create)(d,urls);
   // The part is already saved here, so a failure below must not invite a second publish.
   let warning:string|undefined;
   const hasExtras=Boolean(extras.partType||extras.position||extras.fitments.length);
   if(extrasState==='ready'&&(editing||hasExtras)) await saveExtras(id,extras).catch(()=>{warning=ar?'حُفظت القطعة، لكن لم يُحفظ النوع أو التوافق. افتحها بالتعديل وأعد المحاولة.':'Pièce enregistrée, mais le type ou la compatibilité ne l’est pas. Modifiez-la pour réessayer.';});
   void syncSearchIndex().catch(()=>undefined);
   void shareRecentProducts().catch(()=>undefined);
   await onPublished(warning);
  } catch {setMessage(ar?'تعذر حفظ القطعة، راجع المعلومات.':'Enregistrement impossible, vérifiez les informations.');}
  finally {setBusy(false);}
 }
 const addPhotos=async (e:React.ChangeEvent<HTMLInputElement>)=>{const files=Array.from(e.target.files??[]);e.target.value='';if(images.length+files.length>6){setMessage(ar?'حتى 6 صور للقطعة':'6 photos maximum');return;}setBusy(true);try{const next=await Promise.all(files.map(prepareProductImage));setImages(prev=>[...prev,...next]);setEstimate(null);setMessage('');}catch(err){setMessage(err instanceof Error?err.message:'Image indisponible');}finally{setBusy(false);}};
 return <section className="mt-5 rounded-xl border bg-card p-4 sm:p-5"><div className="mb-5 flex items-center justify-between"><h3 className="text-lg font-bold">{review?(ar?'راجع القطعة قبل الحفظ':'Vérifier avant enregistrement'):editing?(ar?'تعديل القطعة':'Modifier la pièce'):(ar?'قطعة جديدة':'Nouvelle pièce')}</h3><span className="text-xs text-muted-foreground">{review?'02 / 02':'01 / 02'}</span></div>
 {message&&<p role="alert" className="mb-4 text-sm text-destructive">{message}</p>}
 {!review ? <form onSubmit={e=>{e.preventDefault();const result=productDraftSchema.safeParse(draft);if(images.length<1){setMessage(ar?'زيد صورة واحدة على الأقل للقطعة.':'Ajoutez au moins une photo de la pièce.');return;}if(!result.success){setMessage(result.error.issues.some(x=>x.path[0]==='oem')?(ar?'رقم OEM غير صحيح: اكتب الرقم المطبوع على القطعة (4 خانات على الأقل، وليس 0 أو 1 أو 12).':'Référence OEM invalide : saisissez celle gravée sur la pièce (4 caractères minimum, pas 0, 1 ou 12).'):ar?'كمل اسم القطعة، الماركة، OEM والثمن والكمية الصحيحة.':'Complétez le nom, la marque, l’OEM, un prix et un stock valides.');return;}if(pending){setMessage(ar?'اضغط «إضافة هذه السيارة» أو امسح اختيار الماركة.':'Ajoutez le véhicule en cours ou effacez la marque.');return;}setMessage('');setReview(true);}}>
 <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
 <div><label className="mb-2 flex cursor-pointer items-center justify-center gap-2 rounded-md bg-primary p-3 font-bold text-primary-foreground [@media(pointer:fine)]:hidden"><Camera className="size-5"/>{ar?'صوّر القطعة الآن':'Prendre une photo'}<input type="file" accept="image/jpeg,image/png,image/webp" capture="environment" className="sr-only" disabled={busy} onChange={addPhotos}/></label><label className="flex min-h-40 cursor-pointer flex-col items-center justify-center gap-2 rounded-md border border-dashed bg-muted p-5 text-center"><Camera className="size-7 text-primary"/><span className="text-sm font-semibold">{ar?'إضافة الصور':'Ajouter des photos'}</span><span className="text-xs text-muted-foreground">JPG · PNG · WebP</span><input aria-label={ar?'صور القطعة':'Photos de la pièce'} type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" disabled={busy} onChange={addPhotos}/></label>
 <div className="mt-3 grid grid-cols-3 gap-2">{[0].filter(i=>i>=images.length).map(i=><div key={"e"+i} className="grid aspect-square place-items-center rounded-md border border-dashed bg-muted text-center text-[10px] text-muted-foreground">{ar?"صورة القطعة":"Photo"}</div>)}{images.map((src,i)=><div key={i} className="relative aspect-square overflow-hidden rounded-md border"><img src={src} alt={`${ar?'صورة':'Photo'} ${i+1}`} width={1000} height={1000} className="size-full object-contain"/><Button type="button" variant="secondary" size="icon" aria-label={`Supprimer photo ${i+1}`} className="absolute end-1 top-1 size-7" disabled={busy} onClick={()=>{setImages(images.filter((_,n)=>n!==i));setEstimate(null);}}><X className="size-3"/></Button></div>)}</div>
 <Button type="button" className="mt-3 w-full" variant="outline" disabled={!images.length||busy} onClick={async()=>{setBusy(true);setMessage('');try{const result=await analyze({data:{images:images.slice(0,4)}});if(result.error)setMessage(result.error);else if(result.suggestions){const next=applyPhotoSuggestions(draft,result.suggestions);setDraft(next);setNotes(result.suggestions.notes);setEstimate(photoEstimate(result.suggestions));setConfirmed(false);if(extrasState==='ready')void findVehicles(next);}}catch{setMessage(ar?'تعذر تحليل الصور':'Analyse des photos impossible');}finally{setBusy(false);}}}><Sparkles/>{busy?(ar?'جاري المعالجة…':'Traitement…'):(ar?'تعبئة من الصور':'Remplir depuis les photos')}</Button>{notes&&<p role="status" className="mt-3 text-xs text-muted-foreground">{notes}</p>}
 {estimate&&(estimate.oem||estimate.price)&&<div className="mt-3 space-y-3 rounded-md border border-amber-500 bg-amber-50 p-3 text-xs text-amber-950">
 <p className="font-bold">{ar?'اقتراحات تقديرية من الذكاء الاصطناعي — تحقق منها':'Estimations de l’IA — à vérifier'}</p>
 {estimate.oem&&!draft.oem.trim()&&<div><p>{ar?'رقم OEM محتمل (غير مقروء في الصورة):':'OEM probable (non lu sur la photo) :'} <strong dir="ltr" className="font-mono">{estimate.oem}</strong></p><Button type="button" size="sm" variant="outline" className="mt-1" onClick={()=>{setGuessedOem(estimate.oem!);field('oem',estimate.oem!);}}>{ar?'استعمال هذا الرقم':'Utiliser cette référence'}</Button></div>}
 {estimate.price&&<div><p>{ar?'سعر تقريبي في السوق المغربية:':'Prix estimé au Maroc :'} <strong dir="ltr">{estimate.price.min} – {estimate.price.max} MAD</strong></p><Button type="button" size="sm" variant="outline" className="mt-1" onClick={()=>field('price',Math.round((estimate.price!.min+estimate.price!.max)/2))}>{ar?'استعمال المتوسط':'Utiliser la moyenne'}</Button></div>}
 </div>}
 {listed&&<p role="status" className="mt-3 text-xs">{ar?'أسعار بائعين آخرين على Garagi لنفس الرقم':'Autres vendeurs sur Garagi, même référence'} ({listed.count}): <strong dir="ltr">{listed.min} – {listed.max} MAD</strong></p>}</div>
 <div className="grid content-start gap-4 sm:grid-cols-2">
 {([['name_fr',ar?'اسم القطعة بالفرنسية':'Nom de la pièce'],['name_ar','اسم القطعة'],['brand',ar?'الماركة':'Marque'],['oem','OEM']] as const).map(([key,label])=><label key={key} className="grid gap-1.5 text-sm font-medium">{label}<input className={inp} aria-label={label} value={draft[key]} required={key!=='name_ar'} onChange={e=>field(key,e.target.value)}/></label>)}
 <label className="grid gap-1.5 text-sm font-medium">{ar?'الثمن (MAD)':'Prix (MAD)'}<input className={inp} aria-label="Prix MAD" type="number" min="0.01" step="0.01" required value={draft.price||''} onChange={e=>field('price',Number(e.target.value))}/></label>
 <label className="grid gap-1.5 text-sm font-medium">{ar?'الثمن قبل التخفيض (اختياري)':'Prix avant remise (optionnel)'}<input className={inp} aria-label="Prix avant remise" type="number" min="0" step="0.01" value={draft.old_price||''} onChange={e=>field('old_price',Number(e.target.value))}/></label>
 <label className="grid gap-1.5 text-sm font-medium">{ar?'الكمية':'Quantité'}<input className={inp} aria-label="Quantité" type="number" min="0" step="1" required value={draft.stock} onChange={e=>field('stock',Number(e.target.value))}/></label>
 <label className="grid gap-1.5 text-sm font-medium">{ar?'الحالة':'État'}<select className={inp} aria-label="État" value={draft.condition} onChange={e=>field('condition',e.target.value as ProductDraft['condition'])}>{(['oem','adaptable','used'] as const).map(c=><option key={c} value={c}>{t(c)}</option>)}</select></label>
 <label className="grid gap-1.5 text-sm font-medium">{ar?'التصنيف':'Catégorie'}<select className={inp} aria-label="Catégorie" value={draft.category} onChange={e=>{field('category',e.target.value as ProductDraft['category']);extra({partType:''});}}>{CATEGORIES.map(c=><option key={c.id} value={c.id}>{c[lang]}</option>)}</select></label>
 <label className="grid gap-1.5 text-sm font-medium">{ar?'نوع المركبة':'Type de véhicule'}<select className={inp} aria-label="Type de pièce" value={draft.vehicle_type} onChange={e=>{field('vehicle_type',e.target.value as ProductDraft['vehicle_type']);extra({fitments:[]});setPending(false);}}><option value="car">{ar?'سيارات':'Voitures'}</option><option value="moto">{ar?'دراجات نارية':'Motos'}</option></select></label>
 {extrasState==='ready'&&<>
 <label className="grid gap-1.5 text-sm font-medium">{ar?'نوع القطعة':'Type de pièce'}<select className={inp} aria-label={ar?'نوع القطعة':'Famille de pièce'} value={extras.partType} onChange={e=>{const found=findPartType(e.target.value);extra({partType:e.target.value});if(found)field('category',draft.vehicle_type==='moto'?'moto':found.category);}}><option value="">—</option>{SECTIONS.map(s=>{const parts=sectionParts(s,draft.vehicle_type);return parts.length?<optgroup key={s.id} label={s[lang]}>{parts.map(x=><option key={x.id} value={x.id}>{x[lang]}</option>)}</optgroup>:null;})}</select></label>
 <label className="grid gap-1.5 text-sm font-medium">{ar?'الموضع':'Position'}<select className={inp} aria-label={ar?'الموضع':'Position'} value={extras.position} onChange={e=>extra({position:e.target.value})}><option value="">—</option>{POSITIONS.map(x=><option key={x.id} value={x.id}>{x[lang]}</option>)}</select></label>
 <div className="sm:col-span-2"><Button type="button" variant="outline" disabled={suggesting||busy||!draft.oem.trim()} onClick={()=>findVehicles(draft)}><Sparkles/>{suggesting?(ar?'جاري البحث…':'Recherche…'):(ar?'اقترح السيارات من رقم OEM':'Suggérer les véhicules (OEM)')}</Button>{suggestNote&&<p role="status" className="mt-2 text-xs text-muted-foreground">{suggestNote}</p>}</div>
 <FitmentFields suggestions={suggestions} key={draft.vehicle_type} ar={ar} vehicleType={draft.vehicle_type} value={extras.fitments} onChange={fitments=>extra({fitments})} onPending={setPending}/>
 </>}
 {extrasState!=='ready'&&<p role="status" className="text-sm text-muted-foreground sm:col-span-2">{extrasState==='loading'?(ar?'جاري تحميل بيانات التوافق…':'Chargement de la compatibilité…'):(ar?'تعذر تحميل بيانات التوافق، لن تتغير.':'Compatibilité indisponible : elle ne sera pas modifiée.')}</p>}
 <label className="grid gap-1.5 text-sm font-medium">{ar?'الموديلات المذكورة (غير مؤكدة)':'Modèles déclarés (non vérifiés)'}<input className={inp} aria-label="Modèles déclarés" value={draft.fits} placeholder="Dacia|Logan, Renault|Clio" onChange={e=>field('fits',e.target.value)}/></label>
 <label className="grid gap-1.5 text-sm font-medium">{ar?'الضمان':'Garantie'}<select className={inp} aria-label={ar?'الضمان':'Garantie'} value={draft.warranty} onChange={e=>field('warranty',e.target.value as ProductDraft['warranty'])}><option value="">{ar?'غير محدد':'Non précisée'}</option>{WARRANTY_MONTHS.map(m=><option key={m} value={m}>{warrantyLabel(m,ar)}</option>)}</select></label>
 <label className="grid gap-1.5 text-sm font-medium sm:col-span-2">{ar?'وصف مفصل للقطعة':'Description détaillée'}<textarea className={inp} rows={5} aria-label="Description" maxLength={3000} value={draft.description} placeholder={ar?'الحالة، المادة، الموضع، الضمان، بلد الصنع…':'État, matière, position, garantie, origine…'} onChange={e=>field('description',e.target.value)}/></label>
 </div></div><div className="mt-6 flex justify-end"><Button disabled={busy||extrasState==='loading'}><Eye/>{ar?'مراجعة القطعة':'Vérifier la pièce'}</Button></div></form>:
 <div><div className="grid gap-6 sm:grid-cols-[240px_1fr]">{images[0]?<div><img src={images[0]} alt={draft.name_fr} width={1000} height={1000} className="aspect-square w-full rounded-md border object-contain"/><div className="mt-2 grid grid-cols-3 gap-1">{images.slice(1).map((src,i)=><img key={i} src={src} alt="" className="aspect-square rounded border object-cover"/>)}</div></div>:<div className="grid aspect-square place-items-center bg-muted"><Camera className="size-10 text-muted-foreground"/></div>}<div><h4 className="text-xl font-bold">{ar?draft.name_ar||draft.name_fr:draft.name_fr}</h4><p className="mt-2 font-mono">OEM {draft.oem}</p><p className="mt-3 text-2xl font-bold">{mad(draft.price)}</p><dl className="mt-4 grid grid-cols-2 gap-3 text-sm"><dt>{ar?'الماركة':'Marque'}</dt><dd>{draft.brand}</dd><dt>{ar?'الحالة':'État'}</dt><dd>{t(draft.condition)}</dd><dt>{ar?'الكمية':'Quantité'}</dt><dd>{draft.stock}</dd><dt>{ar?'التصنيف':'Catégorie'}</dt><dd>{CATEGORIES.find(c=>c.id===draft.category)?.[lang]}</dd><dt>{ar?'الموديلات':'Modèles'}</dt><dd>{draft.fits||'—'}</dd><dt>{ar?'نوع القطعة':'Type'}</dt><dd>{findPartType(extras.partType)?.[lang]??'—'}</dd><dt>{ar?'الموضع':'Position'}</dt><dd>{POSITIONS.find(x=>x.id===extras.position)?.[lang]??'—'}</dd></dl>{extras.fitments.length>0&&<div className="mt-3 text-sm"><p className="font-semibold">{ar?'السيارات المتوافقة':'Véhicules compatibles'}</p>{extras.fitments.map((f,i)=><p key={i} dir="ltr">{fitmentLabel(f)}</p>)}</div>}{draft.description&&<p className="mt-4 whitespace-pre-line text-sm">{draft.description}</p>}</div></div>{guessedOem&&draft.oem===guessedOem&&<p role="alert" className="mt-4 text-sm font-semibold text-destructive">{ar?'رقم OEM هذا من اقتراح الذكاء الاصطناعي. قارنه بالقطعة أو بكتالوج الصانع قبل النشر.':'Cette référence OEM est une suggestion de l’IA : comparez-la avec la pièce ou le catalogue constructeur avant de publier.'}</p>}<label className="mt-5 flex items-start gap-2 text-sm"><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)} className="mt-1"/>{extras.fitments.length?(ar?'راجعت رقم OEM والحالة والثمن والكمية، وأؤكد أن القطعة تناسب السيارات المذكورة.':'J’ai vérifié l’OEM, l’état, le prix et le stock, et je confirme la compatibilité avec les véhicules listés.'):(ar?'راجعت رقم OEM والحالة والثمن والكمية؛ التوافق خاصو تأكيد مستقل.':'J’ai vérifié l’OEM, l’état, le prix et le stock ; la compatibilité reste à confirmer.')}</label><div className="mt-5 flex flex-wrap justify-between gap-3"><Button variant="outline" disabled={busy} onClick={()=>{setReview(false);setConfirmed(false);}}><ArrowLeft/>{ar?'تعديل':'Modifier'}</Button><Button disabled={!confirmed||busy} onClick={publish}><Send/>{busy?(ar?'جاري الحفظ…':'Enregistrement…'):editing?(ar?'حفظ التعديلات':'Enregistrer les modifications'):(ar?'نشر القطعة':'Publier la pièce')}</Button></div></div>}
 </section>;
}
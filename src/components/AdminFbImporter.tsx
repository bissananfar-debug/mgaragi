import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { extractPrice, parseFbPost, parseFbPosts, type FbDraft } from "@/lib/fb-import";
import { prepareProductImage } from "@/lib/product-images";
import { storeImage } from "@/lib/image-storage";
import { scanListingPage } from "@/lib/page-import.functions";
import { Zap, Clock, Send, Globe, Image as ImageIcon } from "lucide-react";

const empty: FbDraft = { title: "", price: "", phone: "", description: "", sourceUrl: "" };
const field = "w-full rounded-md border bg-background p-2.5 text-sm";
type Candidate = { draft: FbDraft; image: string; brand?: string; oem?: string };

export function AdminFbImporter({ ar }: { ar: boolean }) {
  const qc = useQueryClient();
  const scan = useServerFn(scanListingPage);
  const [raw, setRaw] = useState("");
  const [pageUrl, setPageUrl] = useState("");
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [selected, setSelected] = useState(-1);
  const [d, setD] = useState<FbDraft>(empty);
  const [image, setImage] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [creditsUsed, setCreditsUsed] = useState(0);
  const set = (key: keyof FbDraft) => (event: { target: { value: string } }) => setD({ ...d, [key]: event.target.value });

  async function onImage(file?: File) {
    if (!file) return;
    try { setImage(await prepareProductImage(file)); }
    catch (error) { setMsg((error as Error).message); }
  }

  function analyzeText() {
    const parsed = parseFbPosts(raw);
    if (parsed.length > 1) {
      setCandidates(parsed.map(draft => ({ draft, image: "" })));
      setSelected(-1);
      setMsg(ar ? `تم استخراج ${parsed.length} إعلانات. اختر إعلانا لمراجعته.` : `${parsed.length} annonces extraites. Choisissez une annonce à vérifier.`);
    } else {
      setD(parsed[0] ?? parseFbPost(raw));
      setCandidates([]);
      setSelected(-1);
      setMsg("");
    }
  }

  async function readPage() {
    setBusy(true);
    setMsg("");
    try {
      const result = await scan({ data: { url: pageUrl } });
      setCreditsUsed(result.creditsUsed);
      if (result.error) { setMsg(result.error); return; }
      const next = result.listings.map(item => ({
        draft: {
          title: item.title,
          price: extractPrice(`${item.price} MAD`),
          phone: item.phone,
          description: [item.description, item.brand && `Marque: ${item.brand}`, item.oem && `OEM: ${item.oem}`].filter(Boolean).join("\n"),
          sourceUrl: pageUrl,
        },
        image: item.image,
        brand: item.brand,
        oem: item.oem,
      }));
      setCandidates(next);
      setSelected(-1);
      setMsg(next.length ? (ar ? `تم العثور على ${next.length} قطع. راجع كل قطعة قبل النشر.` : `${next.length} pièces trouvées. Vérifiez chaque pièce avant publication.`) : (ar ? "لم نجد قطعا واضحة في الصفحة." : "Aucune pièce clairement identifiée."));
    } catch {
      setMsg(ar ? "تعذر قراءة الرابط. فيسبوك قد يمنع الصفحات الخاصة أو التي تتطلب تسجيل الدخول." : "Lecture impossible. Facebook peut bloquer les pages privées ou nécessitant une connexion.");
    } finally { setBusy(false); }
  }

  function chooseCandidate(candidate: Candidate, index: number) {
    setD(candidate.draft);
    setImage(candidate.image);
    setSelected(index);
    setMsg("");
  }

  async function save(publish: boolean) {
    const price = Number(d.price);
    if (!d.title.trim() || !(price > 0) || !d.phone.trim()) {
      setMsg(ar ? "العنوان والسعر ورقم الهاتف ضروريين" : "Titre, prix et téléphone requis");
      return;
    }
    setBusy(true);
    setMsg("");
    const { error } = await supabase.rpc("admin_import_fb_product", {
      _title: d.title.trim(), _price: price, _phone: d.phone.trim(), _description: d.description,
      _image: image ? await storeImage(image) : image, _source_url: d.sourceUrl.trim(), _publish: publish,
    });
    setBusy(false);
    if (error) {
      console.error("Facebook import failed", error.message);
      setMsg(error.message.includes("forbidden") ? (ar ? "هذه العملية مخصصة للإدارة فقط" : "Action réservée aux administrateurs") : (ar ? "تعذر الحفظ، حاول مرة أخرى" : "Enregistrement impossible, réessayez"));
      return;
    }
    setMsg(publish ? (ar ? "تم النشر في السوق ✓" : "Publié sur le marché ✓") : (ar ? "تم الحفظ كمعلق للمراجعة ✓" : "Enregistré en attente ✓"));
    if (selected >= 0) setCandidates(items => items.filter((_, index) => index !== selected));
    setSelected(-1);
    setRaw("");
    setD(empty);
    setImage("");
    await qc.invalidateQueries({ queryKey: ["admin-content"] });
    await qc.invalidateQueries({ queryKey: ["market-products"] });
  }

  return <section className="space-y-6 py-4">
    <div><h2 className="font-display text-xl font-bold">{ar ? "المستورد الذكي لإعلانات فيسبوك والمواقع" : "Import intelligent Facebook et pages web"}</h2><p className="text-sm text-muted-foreground">{ar ? "الصق إعلانا أو عدة إعلانات، أو اقرأ صفحة عمومية. راجع المعلومات قبل الحفظ." : "Collez une ou plusieurs annonces, ou lisez une page publique. Vérifiez avant d’enregistrer."}</p></div>
    <div className="rounded-xl border bg-card p-4">
      <label className="grid gap-2 text-sm font-semibold">{ar ? "رابط صفحة أو إعلان عمومي" : "Lien d’une page ou annonce publique"}<div className="flex flex-col gap-2 sm:flex-row"><input dir="ltr" type="url" aria-label={ar ? "رابط الصفحة" : "Lien de la page"} className={field} value={pageUrl} onChange={event => setPageUrl(event.target.value)} placeholder="https://…" /><Button type="button" variant="outline" disabled={busy || !pageUrl.trim()} onClick={readPage}><Globe />{busy ? (ar ? "جاري القراءة…" : "Lecture…") : (ar ? "قراءة الصفحة" : "Lire la page")}</Button></div></label>
      <p className="mt-2 text-xs text-muted-foreground">{ar ? "الصفحات الخاصة أو التي تطلب تسجيل الدخول قد لا تكون متاحة." : "Les pages privées ou exigeant une connexion peuvent être indisponibles."}</p>
      {creditsUsed > 0 && <p className="mt-2 text-xs text-muted-foreground">{ar ? "استهلاك القراءة" : "Crédits de lecture"}: {creditsUsed} Firecrawl ≈ {(creditsUsed * 0.004).toFixed(3)} Lovable (2/1000 Business)</p>}
    </div>
    <textarea aria-label={ar ? "نص الإعلان" : "Texte de l'annonce"} rows={8} className={field} value={raw} onChange={event => setRaw(event.target.value)} placeholder={ar ? "الصق الإعلانات هنا… افصل بين كل إعلانين بسطر ---" : "Collez les annonces ici… séparez-les par une ligne ---"} />
    <Button size="lg" className="w-full bg-accent text-accent-foreground hover:bg-accent/90" disabled={!raw.trim()} onClick={analyzeText}><Zap />{ar ? "تحليل واستخراج البيانات" : "Analyser et extraire"}</Button>
    {candidates.length > 0 && <div className="grid gap-3 sm:grid-cols-2">{candidates.map((candidate, index) => <button type="button" key={`${candidate.draft.title}-${index}`} onClick={() => chooseCandidate(candidate, index)} className={`flex gap-3 rounded-xl border bg-card p-3 text-start ${selected === index ? "border-primary ring-2 ring-primary/20" : ""}`}>{candidate.image ? <img src={candidate.image} alt="" className="size-20 rounded-md object-cover" /> : <div className="grid size-20 place-items-center rounded-md bg-muted"><ImageIcon /></div>}<span className="min-w-0"><strong className="line-clamp-2 block">{candidate.draft.title}</strong><span className="mt-1 block text-sm">{candidate.draft.price ? `${candidate.draft.price} MAD` : "—"}</span><span dir="ltr" className="block text-xs text-muted-foreground">{candidate.draft.phone || "—"}</span></span></button>)}</div>}
    <div className="grid gap-4 rounded-lg border bg-card p-4 sm:grid-cols-2">
      <label className="space-y-1 text-sm sm:col-span-2">{ar ? "عنوان قطعة الغيار" : "Titre de la pièce"}<input className={field} value={d.title} onChange={set("title")} /></label>
      <label className="space-y-1 text-sm">{ar ? "السعر (درهم)" : "Prix (MAD)"}<input inputMode="numeric" className={field} value={d.price} onChange={set("price")} /></label>
      <label className="space-y-1 text-sm">{ar ? "رقم الهاتف للتواصل" : "Téléphone"}<input dir="ltr" className={field} value={d.phone} onChange={set("phone")} /></label>
      <label className="space-y-1 text-sm sm:col-span-2">{ar ? "الوصف الكامل" : "Description complète"}<textarea rows={5} className={field} value={d.description} onChange={set("description")} /></label>
      <label className="space-y-1 text-sm">{ar ? "صورة القطعة" : "Photo de la pièce"}<input type="file" accept="image/jpeg,image/png,image/webp" className={field} onChange={event => onImage(event.target.files?.[0])} /></label>
      <label className="space-y-1 text-sm">{ar ? "رابط المصدر (اختياري)" : "Lien source (optionnel)"}<input dir="ltr" className={field} value={d.sourceUrl} onChange={set("sourceUrl")} /></label>
      {image && <img src={image} alt="" className="h-32 w-32 rounded-md border object-cover" />}
    </div>
    {msg && <p role="status" className="text-sm font-semibold">{msg}</p>}
    <div className="flex flex-wrap gap-3"><Button variant="outline" disabled={busy} onClick={() => save(false)}><Clock />{busy ? (ar ? "جاري الحفظ…" : "Enregistrement…") : (ar ? "حفظ كمعلق للمراجعة" : "Enregistrer en attente")}</Button><Button disabled={busy} onClick={() => save(true)}><Send />{ar ? "موافقة ونشر فوري" : "Approuver et publier"}</Button></div>
  </section>;
}

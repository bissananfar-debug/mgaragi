import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { parseFbPost, type FbDraft } from "@/lib/fb-import";
import { prepareProductImage } from "@/lib/product-images";
import { Zap, Clock, Send } from "lucide-react";

const empty: FbDraft = { title: "", price: "", phone: "", description: "", sourceUrl: "" };
const field = "w-full rounded-md border bg-background p-2.5 text-sm";

export function AdminFbImporter({ ar }: { ar: boolean }) {
  const qc = useQueryClient();
  const [raw, setRaw] = useState("");
  const [d, setD] = useState<FbDraft>(empty);
  const [image, setImage] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const set = (k: keyof FbDraft) => (e: { target: { value: string } }) => setD({ ...d, [k]: e.target.value });

  async function onImage(f?: File) { if (!f) return; try { setImage(await prepareProductImage(f)); } catch (e) { setMsg((e as Error).message); } }

  async function save(publish: boolean) {
    const price = Number(d.price);
    if (!d.title.trim() || !(price > 0) || !d.phone.trim()) { setMsg(ar ? "العنوان والسعر ورقم الهاتف ضروريين" : "Titre, prix et téléphone requis"); return; }
    setBusy(true); setMsg("");
    try {
      const { data: u } = await supabase.auth.getUser(); if (!u.user) throw new Error("auth");
      let { data: v } = await supabase.from("vendors").select("id").eq("owner_id", u.user.id).eq("name", "Annonces Facebook").maybeSingle();
      if (!v) { const r = await supabase.from("vendors").insert({ name: "Annonces Facebook", city: "Maroc", owner_id: u.user.id, verified: false }).select("id").single(); if (r.error) throw r.error; v = r.data; }
      const { error } = await supabase.from("products").insert({
        vendor_id: v.id, name_fr: d.title.trim(), category: "Divers", condition: "used", price, stock: 1, active: publish,
        image_url: image || null,
        specs: { description: d.description, phone: d.phone.trim(), source_url: d.sourceUrl, source: "facebook", review: publish ? "approved" : "pending", ...(image ? { gallery: [image] } : {}) },
      });
      if (error) throw error;
      setMsg(publish ? (ar ? "تم النشر في السوق ✓" : "Publié sur le marché ✓") : (ar ? "تم الحفظ كمعلق للمراجعة" : "Enregistré en attente"));
      setRaw(""); setD(empty); setImage("");
      await qc.invalidateQueries({ queryKey: ["admin-content"] }); await qc.invalidateQueries({ queryKey: ["market-products"] });
    } catch { setMsg(ar ? "تعذر الحفظ" : "Enregistrement impossible"); } finally { setBusy(false); }
  }

  return (
    <section className="space-y-6 py-4">
      <div>
        <h2 className="font-display text-xl font-bold">{ar ? "المستورد الذكي لإعلانات فيسبوك" : "Smart FB Importer"}</h2>
        <p className="text-sm text-muted-foreground">{ar ? "الصق نص الإعلان المنسوخ من فيسبوك ثم اضغط على التحليل." : "Collez le texte d'une annonce Facebook puis lancez l'analyse."}</p>
      </div>
      <textarea aria-label={ar ? "نص الإعلان" : "Texte de l'annonce"} rows={8} className={field} value={raw} onChange={(e) => setRaw(e.target.value)} placeholder={ar ? "الصق الإعلان هنا…" : "Collez l'annonce ici…"} />
      <Button size="lg" className="w-full bg-accent text-accent-foreground hover:bg-accent/90" disabled={!raw.trim()} onClick={() => { setD(parseFbPost(raw)); setMsg(""); }}>
        <Zap /> {ar ? "⚡ تحليل واستخراج البيانات ذكياً" : "⚡ Analyser et extraire"}
      </Button>
      <div className="grid gap-4 rounded-lg border bg-card p-4 sm:grid-cols-2">
        <label className="sm:col-span-2 space-y-1 text-sm">{ar ? "عنوان قطعة الغيار" : "Titre de la pièce"}<input className={field} value={d.title} onChange={set("title")} /></label>
        <label className="space-y-1 text-sm">{ar ? "السعر (درهم)" : "Prix (MAD)"}<input inputMode="numeric" className={field} value={d.price} onChange={set("price")} /></label>
        <label className="space-y-1 text-sm">{ar ? "رقم الهاتف للتواصل" : "Téléphone"}<input dir="ltr" className={field} value={d.phone} onChange={set("phone")} /></label>
        <label className="sm:col-span-2 space-y-1 text-sm">{ar ? "الوصف الكامل" : "Description complète"}<textarea rows={5} className={field} value={d.description} onChange={set("description")} /></label>
        <label className="space-y-1 text-sm">{ar ? "صورة القطعة" : "Photo de la pièce"}<input type="file" accept="image/jpeg,image/png,image/webp" className={field} onChange={(e) => onImage(e.target.files?.[0])} /></label>
        <label className="space-y-1 text-sm">{ar ? "رابط مجموعة فيسبوك (اختياري)" : "Lien Facebook (optionnel)"}<input dir="ltr" className={field} value={d.sourceUrl} onChange={set("sourceUrl")} /></label>
        {image && <img src={image} alt="" className="h-32 w-32 rounded-md border object-cover" />}
      </div>
      {msg && <p role="status" className="text-sm font-semibold">{msg}</p>}
      <div className="flex flex-wrap gap-3">
        <Button variant="outline" disabled={busy} onClick={() => save(false)}><Clock /> {ar ? "حفظ كمعلق للمراجعة" : "Enregistrer en attente"}</Button>
        <Button disabled={busy} onClick={() => save(true)}><Send /> {ar ? "موافقة ونشر فوري" : "Approuver et publier"}</Button>
      </div>
    </section>
  );
}

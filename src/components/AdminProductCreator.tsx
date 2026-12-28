import { useState } from "react";
import { ShareBar } from "@/components/ShareBar";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { PartEditor } from "@/components/PartEditor";
import { migrateImages } from "@/lib/image-storage";
import { BatchAdd } from "@/components/BatchAdd";
import { BulkImport } from "@/components/BulkImport";
import { PhotoQueue } from "@/components/PhotoQueue";
import { syncSearchIndex } from "@/lib/search-sync.functions";
import { CITIES } from "@/lib/data";
import type { ProductDraft } from "@/lib/product-draft";
import { matchesStore, storeLabel } from "@/lib/store-label";

type V = { id: string; name: string; city: string; phone?: string | null; whatsapp?: string | null };
const inp = "w-full rounded-md border bg-background px-3 py-2.5 text-sm";

export function AdminProductCreator({ ar, vendors }: { ar: boolean; vendors: V[] }) {
  const qc = useQueryClient();
  const [vendorId, setVendorId] = useState("");
  const [find, setFind] = useState("");
  const [store, setStore] = useState({ name: "", city: "", phone: "" });
  const [msg, setMsg] = useState("");
  const [key, setKey] = useState(0);

  const [indexing, setIndexing] = useState("");
  async function reindex() {
    setIndexing("…");
    try {
      const r = await syncSearchIndex();
      setIndexing(r.ok ? (ar ? "تمت الفهرسة ✓" : "Index mis à jour ✓") : r.reason === "not-configured" ? (ar ? "Algolia غير مفعّل في الاستضافة" : "Algolia non configuré sur l'hébergement") : (`${ar ? "تعذرت الفهرسة" : "Indexation impossible"}${"detail" in r && r.detail ? ` — ${r.detail}` : ""}`));
    } catch { setIndexing(ar ? "تعذرت الفهرسة" : "Indexation impossible"); }
  }
  const [moving, setMoving] = useState("");
  async function move() {
    setMoving("…");
    try {
      const r = await migrateImages((done, total) => setMoving(`${done} / ${total}`));
      setMoving(ar ? `انتهى: ${r.total} عنصر، تعذر ${r.failed}` : `Terminé : ${r.total} éléments, ${r.failed} échecs`);
      await qc.invalidateQueries({ queryKey: ["market-products"] });
    } catch { setMoving(ar ? "تعذر النقل، أعد المحاولة" : "Échec, réessayez"); }
  }

  async function submit(d: ProductDraft, images: string[]) {
    if (!vendorId && store.name.trim().length < 2) { setMsg(ar ? "اختر متجرا أو اكتب اسم متجر جديد" : "Choisissez une boutique ou saisissez un nouveau nom"); throw new Error("store"); }
    const { data: id, error } = await supabase.rpc("admin_add_product", {
      _vendor_id: (vendorId || null) as string, _store_name: store.name, _store_city: store.city, _store_phone: store.phone,
      _name_fr: d.name_fr, _name_ar: d.name_ar, _brand: d.brand, _oem: d.oem, _category: d.category, _condition: d.condition,
      _price: d.price, _old_price: d.old_price, _stock: d.stock, _vehicle_type: d.vehicle_type,
      _fits: d.fits.split(",").map((s) => s.trim()).filter(Boolean), _description: d.description, _images: images, _publish: true,
    });
    if (error) { setMsg(ar ? "تعذر إضافة القطعة" : "Ajout impossible"); throw error; }
    // admin_add_product has no warranty argument, so it is added to the saved part.
    if (d.warranty) {
      const { data: row } = await supabase.from("products").select("specs").eq("id", id as string).single();
      const specs = row?.specs && typeof row.specs === "object" && !Array.isArray(row.specs) ? row.specs : {};
      const { error: failed } = await supabase.from("products").update({ specs: { ...specs, warranty: d.warranty } }).eq("id", id as string);
      if (failed) setMsg(ar ? "نشرت القطعة دون الضمان" : "Pièce publiée sans la garantie");
    }
    return id as string;
  }

  return (
    <section className="py-4">
      <h2 className="font-display text-xl font-bold">{ar ? "إضافة قطعة باسم متجر" : "Ajouter une pièce pour une boutique"}</h2>
      <div className="mt-4 grid gap-3 rounded-xl border bg-card p-4 sm:grid-cols-2">
        <input type="search" className={`${inp} sm:col-span-2`} value={find} onChange={(e) => setFind(e.target.value)} aria-label={ar ? "بحث عن متجر" : "Rechercher une boutique"} placeholder={ar ? "ابحث بالاسم أو الهاتف أو المدينة" : "Nom, téléphone ou ville"} />
        {find.trim() && <p role="status" className="text-xs text-muted-foreground sm:col-span-2">{ar ? "النتائج في القائمة" : "Résultats dans la liste"}: {vendors.filter((v) => matchesStore(v, find)).length}</p>}
        <label className="grid gap-1.5 text-sm font-medium sm:col-span-2">{ar ? "المتجر" : "Boutique"}
          <select aria-label="Boutique" className={inp} value={vendorId} onChange={(e) => setVendorId(e.target.value)}>
            <option value="">{ar ? "➕ متجر جديد" : "➕ Nouvelle boutique"}</option>
            {vendors.filter((v) => v.id === vendorId || matchesStore(v, find)).map((v) => <option key={v.id} value={v.id}>{storeLabel(v, ar)}</option>)}
          </select>
        </label>
        {vendors.filter((v) => v.id === vendorId).map((v) => <p key={v.id} className="text-sm font-semibold sm:col-span-2">{storeLabel(v, ar)}</p>)}
        {!vendorId && <>
          <label className="grid gap-1.5 text-sm font-medium">{ar ? "اسم المتجر الجديد" : "Nom de la boutique"}<input className={inp} maxLength={80} value={store.name} onChange={(e) => setStore({ ...store, name: e.target.value })} /></label>
          <label className="grid gap-1.5 text-sm font-medium">{ar ? "هاتف / واتساب المتجر" : "Téléphone / WhatsApp"}<input dir="ltr" type="tel" className={inp} value={store.phone} onChange={(e) => setStore({ ...store, phone: e.target.value })} /></label>
          <label className="grid gap-1.5 text-sm font-medium">{ar ? "المدينة" : "Ville"}<select className={inp} value={store.city} onChange={(e) => setStore({ ...store, city: e.target.value })}><option value="">—</option>{Object.values(CITIES).flat().map((c) => <option key={c}>{c}</option>)}</select></label>
        </>}
      </div>
      <button type="button" className={`${inp} mt-3 font-semibold`} onClick={move}>{ar ? "وضع العلامة المائية على الصور القديمة" : "Ajouter le filigrane aux anciennes photos"}</button>
      <button type="button" className={`${inp} mt-3 font-semibold`} onClick={reindex}>{ar ? "تحديث فهرس البحث (Algolia)" : "Mettre à jour l'index de recherche (Algolia)"}</button>
      {indexing && <p role="status" className="mt-2 text-sm">{indexing}</p>}
      {moving && <p role="status" className="mt-2 text-sm">{moving}</p>}
      {msg && <p role="status" className="mt-3 text-sm font-semibold">{msg}</p>}
      {msg && vendorId && <ShareBar path={`/store/${vendorId}`} text={ar ? "أضفنا قطعاً جديدة في متجرنا على كراجي:" : "Nouvelles pièces dans notre boutique sur Garagi :"} title={ar ? "أخبر زبائنك: شارك متجرك" : "Prévenez vos clients : partagez la boutique"} className="mt-2" />}
      <PhotoQueue ar={ar} vendorId={vendorId || undefined} />
      {(vendorId || store.name.trim().length >= 2) && <BulkImport key={vendorId || store.name.trim()} ar={ar}
        existing={async () => {
          const query = supabase.from("products").select("name_fr, oem, price, vendors!inner(name)");
          const { data, error } = await (vendorId ? query.eq("vendor_id", vendorId) : query.eq("vendors.name", store.name.trim()));
          if (error) throw error;
          return data;
        }}
        add={async (d, images) => { await submit(d, images); }}
        onDone={async () => { await qc.invalidateQueries({ queryKey: ["photo-queue"] }); await qc.invalidateQueries({ queryKey: ["admin-content"] }); await qc.invalidateQueries({ queryKey: ["market-products"] }); }} />}
      {(vendorId || store.name.trim().length >= 2) && <BatchAdd key={`batch-${vendorId || store.name.trim()}`} save={submit} onDone={async () => { await qc.invalidateQueries({ queryKey: ["admin-content"] }); await qc.invalidateQueries({ queryKey: ["market-products"] }); }} />}
      <PartEditor key={key} vendorId={vendorId} submit={submit} onPublished={async (warning) => { setMsg(warning ?? (ar ? "تم نشر القطعة ✓" : "Pièce publiée ✓")); setKey((k) => k + 1); await qc.invalidateQueries({ queryKey: ["admin-content"] }); await qc.invalidateQueries({ queryKey: ["market-products"] }); }} />
    </section>
  );
}

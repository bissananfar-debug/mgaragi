import { useState } from "react";
import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { BadgeCheck, Clock, FileUp, XCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { verificationSchema, documentError, DOC_TYPES } from "@/lib/vendor-verification";

type Vendor = { id: string; owner_id: string; city: string; verified: boolean; verified_at: string | null };

const ownVerificationOptions = (vendorId: string) => queryOptions({
  queryKey: ["own-verification", vendorId],
  queryFn: async () => {
    const { data, error } = await supabase.from("vendor_verifications").select("id,status,admin_note,created_at,legal_name").eq("vendor_id", vendorId).order("created_at", { ascending: false }).limit(1).maybeSingle();
    if (error) throw error;
    return data;
  },
});

export function VendorVerification({ vendor, ar }: { vendor: Vendor; ar: boolean }) {
  const qc = useQueryClient();
  const { data: last, isLoading } = useQuery(ownVerificationOptions(vendor.id));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const inp = "w-full rounded-md border bg-background px-3 py-2 text-sm";

  if (isLoading) return null;

  if (vendor.verified) return (
    <div className="mt-5 flex items-center gap-3 rounded-xl border border-primary/30 bg-primary/5 p-4">
      <BadgeCheck className="size-6 text-primary" />
      <div><strong>{ar ? "متجرك موثّق" : "Boutique vérifiée"}</strong><p className="text-sm text-muted-foreground">{ar ? "الزبناء كيشوفو شارة «تاجر موثوق» على قطعك." : "Les clients voient le badge « Vendeur vérifié » sur vos pièces."}</p></div>
    </div>
  );

  if (last?.status === "pending") return (
    <div className="mt-5 flex items-center gap-3 rounded-xl border bg-secondary p-4">
      <Clock className="size-6 text-primary" />
      <div><strong>{ar ? "طلب التوثيق قيد المراجعة" : "Demande de vérification en cours d'examen"}</strong><p className="text-sm text-muted-foreground">{ar ? "الإدارة كتراجع الوثائق ديالك." : "L'équipe Garagi contrôle vos documents."}</p></div>
    </div>
  );

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setError("");
    const f = new FormData(e.currentTarget);
    const parsed = verificationSchema.safeParse(Object.fromEntries(["legal_name", "ice", "rc_number", "rc_city", "phone"].map((k) => [k, String(f.get(k) ?? "")])));
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Formulaire invalide"); return; }
    const file = f.get("document"); const doc = file instanceof File && file.size > 0 ? file : null;
    const docErr = documentError(doc); if (docErr || !doc) { setError(docErr ?? "Document requis"); return; }
    setBusy(true);
    try {
      const ext = doc.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "pdf";
      const path = `${vendor.owner_id}/${vendor.id}-${Date.now()}.${ext}`;
      const up = await supabase.storage.from("vendor-documents").upload(path, doc, { contentType: doc.type, upsert: false });
      if (up.error) throw up.error;
      const { error: insErr } = await supabase.from("vendor_verifications").insert({ ...parsed.data, vendor_id: vendor.id, owner_id: vendor.owner_id, document_path: path });
      if (insErr) throw insErr;
      setOpen(false);
      await qc.invalidateQueries({ queryKey: ["own-verification", vendor.id] });
    } catch { setError(ar ? "تعذر إرسال الطلب." : "Envoi impossible, réessayez."); }
    finally { setBusy(false); }
  }

  return (
    <div className="mt-5 rounded-xl border p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <strong>{ar ? "وثّق متجرك" : "Faites vérifier votre boutique"}</strong>
          <p className="text-sm text-muted-foreground">{ar ? "أرسل ICE والسجل التجاري باش تبان شارة «تاجر موثوق» للزبناء." : "Envoyez votre ICE et registre de commerce pour afficher le badge « Vendeur vérifié »."}</p>
          {last?.status === "rejected" && <p className="mt-2 flex items-center gap-1 text-sm text-destructive"><XCircle className="size-4" />{ar ? "تم رفض الطلب السابق:" : "Demande refusée :"} {last.admin_note}</p>}
        </div>
        {!open && <Button variant="outline" onClick={() => setOpen(true)}><BadgeCheck />{ar ? "طلب التوثيق" : "Demander la vérification"}</Button>}
      </div>
      {open && (
        <form onSubmit={submit} className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="text-sm">{ar ? "الاسم القانوني للشركة" : "Raison sociale"}<input name="legal_name" required minLength={2} maxLength={120} className={inp} /></label>
          <label className="text-sm">ICE (15 {ar ? "رقم" : "chiffres"})<input name="ice" required inputMode="numeric" placeholder="001234567000089" className={inp} /></label>
          <label className="text-sm">{ar ? "رقم السجل التجاري" : "N° Registre de commerce"}<input name="rc_number" required maxLength={30} className={inp} /></label>
          <label className="text-sm">{ar ? "مدينة السجل" : "Ville du RC"}<input name="rc_city" required defaultValue={vendor.city} maxLength={60} className={inp} /></label>
          <label className="text-sm">{ar ? "الهاتف" : "Téléphone"}<input name="phone" required type="tel" placeholder="06 XX XX XX XX" className={inp} /></label>
          <label className="text-sm">{ar ? "وثيقة (السجل التجاري أو شهادة ICE)" : "Document (RC ou attestation ICE)"}
            <span className="mt-1 flex items-center gap-2 rounded-md border border-dashed p-2"><FileUp className="size-4 text-primary" /><input name="document" type="file" required accept={DOC_TYPES.join(",")} className="w-full text-xs" /></span>
            <span className="text-xs text-muted-foreground">PDF/JPG/PNG · 5 Mo max · {ar ? "ما كيشوفهاش غير الإدارة" : "visible uniquement par l'équipe Garagi"}</span>
          </label>
          {error && <p role="alert" className="text-sm text-destructive sm:col-span-2">{error}</p>}
          <div className="flex gap-2 sm:col-span-2">
            <Button disabled={busy}>{busy ? "…" : ar ? "إرسال الطلب" : "Envoyer la demande"}</Button>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>{ar ? "إلغاء" : "Annuler"}</Button>
          </div>
        </form>
      )}
    </div>
  );
}

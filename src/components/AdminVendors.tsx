import { useState } from "react";
import { queryOptions, useQuery, useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { BadgeCheck, FileText, ShieldOff, Check, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { matchesStore } from "@/lib/store-label";
import { StoreMerge } from "@/components/StoreMerge";
import { StoreEditor } from "@/components/StoreEditor";
import { StoreHandover } from "@/components/StoreHandover";
import { useServerFn } from "@tanstack/react-start";
import { listStoreLogins } from "@/lib/store-handover.functions";
import { FeatureStoreButton } from "@/components/FeatureStoreButton";

const adminVendorsOptions = queryOptions({
  queryKey: ["admin-vendors"],
  queryFn: async () => {
    const [v, r] = await Promise.all([
      supabase.from("vendors").select("id,name,city,verified,verified_at,managed_by_admin,phone,whatsapp").order("created_at", { ascending: false }),
      supabase.from("vendor_verifications").select("id,vendor_id,legal_name,ice,rc_number,rc_city,phone,document_path,status,admin_note,created_at").order("created_at", { ascending: false }),
    ]);
    if (v.error) throw v.error; if (r.error) throw r.error;
    return { vendors: v.data ?? [], requests: r.data ?? [] };
  },
});

export function AdminVendors({ ar }: { ar: boolean }) {
  const { data } = useSuspenseQuery(adminVendorsOptions);
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [find, setFind] = useState("");
  const [editing, setEditing] = useState("");
  const [access, setAccess] = useState("");
  const fetchLogins = useServerFn(listStoreLogins);
  const { data: logins = {} } = useQuery({ queryKey: ["admin-store-logins"], queryFn: () => fetchLogins(), retry: false });
  const [notes, setNotes] = useState<Record<string, string>>({});
  const date = (s: string) => new Date(s).toLocaleDateString(ar ? "ar-MA" : "fr-MA");

  async function run(work: () => PromiseLike<{ error: { message: string } | null }>, ok: string) {
    setBusy(true); setMsg("");
    try {
      const { error } = await work(); if (error) throw error;
      setMsg(ok);
      await Promise.all([qc.invalidateQueries({ queryKey: ["admin-vendors"] }), qc.invalidateQueries({ queryKey: ["admin-content"] }), qc.invalidateQueries({ queryKey: ["market-products"] })]);
    } catch (e) {
      setMsg(e instanceof Error && e.message.includes("note_required") ? (ar ? "كتب سبب الرفض." : "Indiquez le motif du refus.") : ar ? "تعذر الحفظ" : "Action impossible");
    } finally { setBusy(false); }
  }

  async function openDoc(path: string) {
    const { data: s, error } = await supabase.storage.from("vendor-documents").createSignedUrl(path, 300);
    if (error || !s) { setMsg(ar ? "تعذر فتح الوثيقة" : "Document indisponible"); return; }
    window.open(s.signedUrl, "_blank", "noopener");
  }

  const pending = data.requests.filter((r) => r.status === "pending");
  const vendorName = (id: string) => data.vendors.find((v) => v.id === id)?.name ?? "—";

  return (
    <div>
      {msg && <p role="status" className="my-3">{msg}</p>}
      <h2 className="mt-2 text-lg font-bold">{ar ? "طلبات التوثيق" : "Demandes de vérification"} ({pending.length})</h2>
      {!pending.length && <p className="py-3 text-sm text-muted-foreground">{ar ? "لا توجد طلبات معلقة." : "Aucune demande en attente."}</p>}
      <div className="divide-y">
        {pending.map((r) => (
          <div key={r.id} className="grid gap-3 py-4 sm:grid-cols-[1fr_auto]">
            <div className="text-sm">
              <strong className="text-base">{vendorName(r.vendor_id)}</strong> <span className="text-muted-foreground">· {date(r.created_at)}</span>
              <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
                <dt className="text-muted-foreground">{ar ? "الاسم القانوني" : "Raison sociale"}</dt><dd>{r.legal_name}</dd>
                <dt className="text-muted-foreground">ICE</dt><dd className="font-mono">{r.ice}</dd>
                <dt className="text-muted-foreground">RC</dt><dd>{r.rc_number} · {r.rc_city}</dd>
                <dt className="text-muted-foreground">{ar ? "الهاتف" : "Téléphone"}</dt><dd>{r.phone}</dd>
              </dl>
              <Button variant="link" className="px-0" onClick={() => openDoc(r.document_path)}><FileText />{ar ? "شوف الوثيقة" : "Voir le document"}</Button>
            </div>
            <div className="flex flex-col gap-2 sm:w-64">
              <input aria-label={ar ? "سبب الرفض" : "Motif du refus"} placeholder={ar ? "سبب الرفض (إجباري للرفض)" : "Motif (obligatoire pour refuser)"} value={notes[r.id] ?? ""} onChange={(e) => setNotes({ ...notes, [r.id]: e.target.value })} className="rounded-md border bg-background px-3 py-2 text-sm" />
              <Button disabled={busy} onClick={() => run(() => supabase.rpc("review_vendor_verification", { _id: r.id, _approve: true, _note: notes[r.id] ?? "" }), ar ? "تم توثيق التاجر" : "Vendeur vérifié")}><Check />{ar ? "قبول وتوثيق" : "Approuver"}</Button>
              <Button disabled={busy} variant="outline" onClick={() => run(() => supabase.rpc("review_vendor_verification", { _id: r.id, _approve: false, _note: notes[r.id] ?? "" }), ar ? "تم الرفض" : "Demande refusée")}><X />{ar ? "رفض" : "Refuser"}</Button>
            </div>
          </div>
        ))}
      </div>

      <h2 className="mt-8 text-lg font-bold">{ar ? "التجار" : "Vendeurs"}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{ar ? "زر «إضافة لأفضل التجار» يعرض المتجر في الصفحة الرئيسية (12 متجراً على الأكثر)." : "« Mettre en avant » affiche la boutique sur la page d’accueil (12 maximum)."}</p>
      <StoreMerge stores={data.vendors} ar={ar} />
      <input type="search" className="mt-3 w-full rounded-md border bg-background px-3 py-2.5 text-sm" value={find} onChange={(e) => setFind(e.target.value)} aria-label={ar ? "بحث عن متجر" : "Rechercher une boutique"} placeholder={ar ? "ابحث بالاسم أو الهاتف أو المدينة" : "Nom, téléphone ou ville"} />
      <div className="divide-y">
        {data.vendors.filter((v) => matchesStore(v, find)).map((v) => (
          <div key={v.id} className="flex flex-wrap items-center gap-3 py-4">
            <div className="min-w-0 flex-1">
              <strong>{v.name}</strong>
              {v.verified ? <span className="ms-2 inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 text-xs text-primary"><BadgeCheck className="size-3" />Vérifié</span> : <span className="ms-2 text-xs text-muted-foreground">{ar ? "غير موثق" : "Non vérifié"}</span>}
              <p className="text-sm text-muted-foreground">{v.city}{(v.phone || v.whatsapp) && <> · <span dir="ltr">{v.phone || v.whatsapp}</span></>}{v.managed_by_admin ? (ar ? " · متجر تديره الإدارة" : " · Géré par l’admin") : ""}{v.verified && v.verified_at ? ` · ${date(v.verified_at)}` : ""}</p>
            </div>
            {v.verified && <Button disabled={busy} variant="outline" onClick={() => { if (confirm(ar ? "سحب التوثيق؟" : "Retirer le badge vérifié ?")) void run(() => supabase.rpc("revoke_vendor_verification", { _vendor_id: v.id }), ar ? "تم سحب التوثيق" : "Badge retiré"); }}><ShieldOff />{ar ? "سحب التوثيق" : "Retirer"}</Button>}
            <FeatureStoreButton storeId={v.id} ar={ar} onError={setMsg} />
            <Button variant="outline" onClick={() => setEditing(editing === v.id ? "" : v.id)}>{ar ? "تعديل البيانات" : "Modifier"}</Button>
            {v.managed_by_admin && <Button variant="outline" onClick={() => setAccess(access === v.id ? "" : v.id)}>{ar ? "تسليم المتجر لصاحبه" : "Remettre au propriétaire"}</Button>}
            {logins[v.id] && <Button variant="outline" onClick={() => setAccess(access === v.id ? "" : v.id)}>{ar ? "كلمة سر جديدة" : "Nouveau mot de passe"}</Button>}
            {access === v.id && <StoreHandover ar={ar} store={v} resetLogin={v.managed_by_admin ? undefined : logins[v.id]} onDone={() => { void Promise.all(["admin-vendors", "admin-content", "admin-order-stores", "admin-store-logins", "market-products"].map((key) => qc.invalidateQueries({ queryKey: [key] }))); }} />}
            {editing === v.id && <StoreEditor ar={ar} store={v} onDone={async (saved) => {
              setEditing("");
              if (!saved) return;
              setMsg(ar ? "تم حفظ بيانات المتجر" : "Boutique mise à jour");
              await Promise.all(["admin-vendors", "admin-content", "admin-order-stores", "market-products"].map((key) => qc.invalidateQueries({ queryKey: [key] })));
            }} />}
          </div>
        ))}
      </div>
    </div>
  );
}

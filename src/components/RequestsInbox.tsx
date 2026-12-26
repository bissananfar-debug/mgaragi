import { useServerFn } from "@tanstack/react-start";
import { announcePartRequest } from "@/lib/push.functions";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, MessageCircle, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { whatsappHref } from "@/lib/contact";
import { requestsDb, type FullRequest } from "@/lib/part-requests";

/** Admins moderate every request; verified stores see the published ones. */
export function RequestsInbox({ ar, admin = false, verified = true }: { ar: boolean; admin?: boolean; verified?: boolean }) {
  const qc = useQueryClient();
  const [error, setError] = useState("");
  const announce = useServerFn(announcePartRequest);
  const [busy, setBusy] = useState(false);
  const { data, isLoading, isError } = useQuery({
    queryKey: ["part-requests", admin ? "admin" : "seller"],
    enabled: admin || verified,
    retry: false,
    refetchInterval: 30_000,
    queryFn: async () => {
      const db = requestsDb();
      const { data: rows, error: readError } = admin
        ? await db.from("part_requests").select("id, name, phone, city, part, vehicle, note, status, created_at").order("created_at", { ascending: false }).limit(300)
        : await db.rpc("seller_part_requests");
      if (readError) throw readError;
      return (rows ?? []) as FullRequest[];
    },
  });

  async function publish(id: string) {
    await act(requestsDb().from("part_requests").update({ status: "approved" }).eq("id", id));
    // The request is published either way; an alert that fails is not an error for the admin.
    await announce({ data: { id } }).catch(() => undefined);
  }

  async function act(work: PromiseLike<{ error: unknown }>) {
    setBusy(true);
    setError("");
    const { error: failed } = await work;
    setBusy(false);
    if (failed) setError(ar ? "تعذر الحفظ." : "Enregistrement impossible.");
    await qc.invalidateQueries({ queryKey: ["part-requests"] });
    await qc.invalidateQueries({ queryKey: ["public-part-requests"] });
  }

  if (!admin && !verified) return <p className="py-8 text-center text-muted-foreground">{ar ? "طلبات الزبائن متاحة للمتاجر الموثقة فقط. أكمل توثيق متجرك." : "Les demandes sont réservées aux boutiques vérifiées."}</p>;
  if (isLoading) return <p className="py-6 text-center">…</p>;
  if (isError) return <p role="alert" className="py-6 text-center text-destructive">{ar ? "تعذر تحميل الطلبات. تأكد من تشغيل ملف 0017_part_requests.sql." : "Demandes indisponibles. Vérifiez la migration 0017_part_requests.sql."}</p>;
  if (!data?.length) return <p className="py-8 text-center text-muted-foreground">{ar ? "لا توجد طلبات بعد." : "Aucune demande."}</p>;

  const state = (s?: string) => (s === "approved" ? (ar ? "منشور" : "Publiée") : s === "closed" ? (ar ? "مغلق" : "Fermée") : ar ? "في الانتظار" : "En attente");
  return (
    <div className="divide-y">
      {error && <p role="alert" className="py-2 text-sm text-destructive">{error}</p>}
      {data.map((r) => (
        <div key={r.id} className="flex flex-wrap items-center gap-3 py-3">
          <div className="min-w-0 flex-1">
            <p className="font-bold" dir="auto">{r.part}</p>
            <p className="text-sm" dir="auto">{[r.vehicle, r.city, r.note].filter(Boolean).join(" · ")}</p>
            <p className="text-sm text-muted-foreground">{r.name} · <a href={`tel:${r.phone}`} dir="ltr" className="underline">{r.phone}</a>{admin && ` · ${state(r.status)}`}</p>
          </div>
          {whatsappHref(r.phone, "x") && <Button asChild size="sm" variant="outline"><a target="_blank" rel="noreferrer" href={whatsappHref(r.phone, `${ar ? "السلام، بخصوص طلبك في Garagi" : "Bonjour, à propos de votre demande Garagi"}: ${r.part}`)}><MessageCircle />WhatsApp</a></Button>}
          {admin && r.status !== "approved" && <Button size="sm" disabled={busy} onClick={() => void publish(r.id)}><Check />{ar ? "نشر" : "Publier"}</Button>}
          {admin && r.status === "approved" && <Button size="sm" variant="outline" disabled={busy} onClick={() => act(requestsDb().from("part_requests").update({ status: "closed" }).eq("id", r.id))}>{ar ? "إغلاق" : "Fermer"}</Button>}
          {admin && <Button size="icon" variant="outline" disabled={busy} aria-label={ar ? "حذف الطلب" : "Supprimer"} onClick={() => { if (window.confirm(ar ? "حذف هذا الطلب نهائياً؟" : "Supprimer cette demande ?")) void act(requestsDb().from("part_requests").delete().eq("id", r.id)); }}><Trash2 /></Button>}
        </div>
      ))}
    </div>
  );
}

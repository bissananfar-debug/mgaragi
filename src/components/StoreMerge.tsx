import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Combine } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { bestToKeep, duplicateGroups, type StoreRow } from "@/lib/duplicate-stores";
import { storeCountsOptions } from "@/lib/store-counts";
import { storeLabel } from "@/lib/store-label";

const inp = "w-full rounded-md border bg-background px-3 py-2.5 text-sm";

function mergeError(message: string, ar: boolean) {
  if (message.includes("owned_store")) return ar ? "المتجر المراد حذفه له حساب صاحبه. اختره هو ليبقى." : "Cette boutique a son propre compte : gardez-la plutôt.";
  if (message.includes("has_invoices")) return ar ? "المتجر المراد حذفه أصدر فواتير، فلا يمكن حذفه. اختره هو ليبقى." : "Cette boutique a des factures : gardez-la plutôt.";
  if (/admin_merge_stores|PGRST202/.test(message)) return ar ? "شغّل أولاً ملف SQL رقم 0029 في Supabase." : "Exécutez d’abord le fichier SQL 0029 dans Supabase.";
  return ar ? "تعذر الدمج، ولم يتغير شيء." : "Fusion impossible, rien n’a changé.";
}

/** Admin: put the parts of duplicate stores into one of them. */
export function StoreMerge<T extends StoreRow>({ stores, ar }: { stores: T[]; ar: boolean }) {
  const qc = useQueryClient();
  const { data: counts = {} } = useQuery(storeCountsOptions);
  const [keep, setKeep] = useState<Record<string, string>>({});
  const [manual, setManual] = useState({ keep: "", drop: "" });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const groups = duplicateGroups(stores);
  const label = (s: T) => `${storeLabel({ name: s.name, city: s.city ?? null, phone: s.phone ?? null, whatsapp: s.whatsapp ?? null }, ar)} · ${counts[s.id] ?? 0} ${ar ? "قطعة" : "pièces"}`;

  async function merge(into: T, others: T[]) {
    const question = ar
      ? `نقل قطع ${others.length} متجر إلى «${into.name}» ثم حذف الباقي؟ لا يمكن التراجع، ورابط المتجر المحذوف يتوقف عن العمل.`
      : `Déplacer les pièces de ${others.length} boutique(s) vers « ${into.name} » puis les supprimer ? Action définitive ; leurs anciens liens ne marcheront plus.`;
    if (!confirm(question)) return;
    setBusy(true); setMsg("");
    let moved = 0;
    try {
      for (const other of others) {
        const { data, error } = await supabase.rpc("admin_merge_stores" as never, { _keep: into.id, _drop: other.id } as never);
        if (error) throw error;
        moved += Number(data);
      }
      setMsg(ar ? `تم الدمج: انتقلت ${moved} قطعة إلى «${into.name}».` : `Fusion faite : ${moved} pièce(s) vers « ${into.name} ».`);
      setManual({ keep: "", drop: "" });
    } catch (e) {
      setMsg(mergeError((e as { message?: string }).message ?? "", ar));
    } finally {
      setBusy(false);
      await Promise.all(["admin-vendors", "admin-content", "admin-order-stores", "admin-store-counts", "admin-store-logins", "market-products", "platform-settings"].map((key) => qc.invalidateQueries({ queryKey: [key] })));
    }
  }

  const a = stores.find((s) => s.id === manual.keep);
  const b = stores.find((s) => s.id === manual.drop);
  return (
    <details className="my-4 rounded-xl border-2 border-amber-400 bg-card p-3" open={groups.length > 0}>
      <summary className="flex min-h-11 cursor-pointer items-center gap-2 font-bold"><Combine className="size-5 text-primary" />{ar ? `دمج المتاجر المكررة (${groups.length})` : `Fusionner les doublons (${groups.length})`}</summary>
      {msg && <p role="status" className="my-2 rounded-lg bg-secondary p-2 text-sm font-semibold">{msg}</p>}
      <p className="text-sm text-muted-foreground">{ar ? "متاجر تتشارك الاسم أو رقم الهاتف. اختر المتجر الذي يبقى؛ قطع الباقي تنتقل إليه." : "Boutiques au même nom ou numéro. Choisissez celle qui reste ; les pièces des autres y sont déplacées."}</p>
      {groups.map((group) => {
        const key = group.map((s) => s.id).join();
        const into = group.find((s) => s.id === keep[key]) ?? bestToKeep(group, counts);
        return (
          <fieldset key={key} className="mt-3 rounded-lg border p-2">
            {group.map((s) => (
              <label key={s.id} className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
                <input type="radio" name={key} checked={into.id === s.id} onChange={() => setKeep({ ...keep, [key]: s.id })} />
                <span className="min-w-0 flex-1">{label(s)}</span>
                {into.id === s.id && <span className="rounded-full bg-success/15 px-2 text-xs font-bold text-success">{ar ? "يبقى" : "Reste"}</span>}
              </label>
            ))}
            {/* Same name but different numbers can be two real stores: the admin reads before pressing. */}
            <Button disabled={busy} className="mt-2" onClick={() => merge(into, group.filter((s) => s.id !== into.id))}><Combine />{ar ? "دمج هذه المتاجر" : "Fusionner"}</Button>
          </fieldset>
        );
      })}
      <div className="mt-4 grid gap-2 border-t pt-3 sm:grid-cols-2">
        <p className="text-sm font-bold sm:col-span-2">{ar ? "دمج يدوي (اسمان مكتوبان بطريقتين)" : "Fusion manuelle (noms écrits différemment)"}</p>
        {(["keep", "drop"] as const).map((side) => (
          <select key={side} className={inp} aria-label={side === "keep" ? (ar ? "المتجر الذي يبقى" : "Boutique qui reste") : (ar ? "المتجر الذي يُدمج ويُحذف" : "Boutique à supprimer")} value={manual[side]} onChange={(e) => setManual({ ...manual, [side]: e.target.value })}>
            <option value="">{side === "keep" ? (ar ? "— المتجر الذي يبقى —" : "— Celle qui reste —") : (ar ? "— المتجر الذي يُحذف —" : "— Celle à supprimer —")}</option>
            {[...stores].sort((x, y) => x.name.localeCompare(y.name)).map((s) => <option key={s.id} value={s.id}>{label(s)}</option>)}
          </select>
        ))}
        <Button variant="outline" className="sm:col-span-2" disabled={busy || !a || !b || a.id === b.id} onClick={() => a && b && merge(a, [b])}>{ar ? "دمج المتجرين" : "Fusionner les deux"}</Button>
      </div>
    </details>
  );
}

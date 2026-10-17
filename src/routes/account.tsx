import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Car, Trash2, Package, RotateCcw } from "lucide-react";
import { useStore } from "@/lib/store";
import { mad } from "@/lib/data";

export const Route = createFileRoute("/account")({
  head: () => ({ meta: [
    { title: "Mon compte — Pièce.ma" },
    { name: "description", content: "Mon garage, suivi des commandes et retours." },
    { property: "og:title", content: "Mon compte — Pièce.ma" },
    { property: "og:description", content: "Gérez vos véhicules et commandes." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Account,
});

const ORDERS = [
  { id: "PM-482913", date: "12/10/2026", total: 1479, steps: 3 },
  { id: "PM-391022", date: "28/09/2026", total: 289, steps: 4 },
];
const STEPS = ["Confirmée", "Préparée", "Expédiée", "Livrée"];

function Account() {
  const { t, garage, removeFromGarage, setVehicle, vehicle } = useStore();
  const [tab, setTab] = useState<"garage" | "orders" | "returns">("garage");
  return (
    <div className="mx-auto max-w-4xl px-4 py-6">
      <h1 className="font-display text-2xl font-extrabold">{t("account")}</h1>
      <div className="mt-4 flex gap-2">
        {([["garage", Car], ["orders", Package], ["returns", RotateCcw]] as const).map(([k, I]) => (
          <button key={k} onClick={() => setTab(k)} className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold ${tab === k ? "bg-primary text-primary-foreground" : "bg-card border"}`}><I className="size-4" />{t(k)}</button>
        ))}
      </div>
      {tab === "garage" && (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {garage.length === 0 && <p className="text-muted-foreground">{t("selectVehicle")} ↑</p>}
          {garage.map((g, i) => { const active = JSON.stringify(g) === JSON.stringify(vehicle); return (
            <div key={i} className={`flex items-center gap-3 rounded-xl border bg-card p-4 ${active ? "border-primary" : ""}`}>
              <Car className="size-8 text-primary" />
              <div className="flex-1"><div className="font-semibold">{g.make} {g.model}</div><div className="text-sm text-muted-foreground">{g.year} · {g.engine}</div></div>
              {!active && <button onClick={() => setVehicle(g)} className="text-sm font-semibold text-primary">✓</button>}
              <button onClick={() => removeFromGarage(i)} aria-label="Supprimer"><Trash2 className="size-4 text-destructive" /></button>
            </div>); })}
        </div>
      )}
      {tab === "orders" && (
        <div className="mt-4 space-y-3">
          {ORDERS.map((o) => (
            <div key={o.id} className="rounded-xl border bg-card p-4">
              <div className="flex justify-between text-sm"><b>{o.id}</b><span>{o.date} · {mad(o.total)}</span></div>
              <div className="mt-3 grid grid-cols-4 gap-1">
                {STEPS.map((s, i) => <div key={s}><div className={`h-1.5 rounded-full ${i < o.steps ? "bg-success" : "bg-muted"}`} /><div className="mt-1 text-[11px] text-muted-foreground">{s}</div></div>)}
              </div>
            </div>
          ))}
        </div>
      )}
      {tab === "returns" && (
        <form className="mt-4 space-y-3 rounded-xl border bg-card p-4" onSubmit={(e) => { e.preventDefault(); alert("Demande de retour envoyée"); }}>
          <select required className="w-full rounded-md border bg-background px-3 py-2 text-sm"><option value="">Commande</option>{ORDERS.map((o) => <option key={o.id}>{o.id}</option>)}</select>
          <select required className="w-full rounded-md border bg-background px-3 py-2 text-sm"><option value="">Motif</option><option>Pièce non compatible</option><option>Pièce défectueuse</option><option>Erreur de commande</option></select>
          <textarea className="w-full rounded-md border bg-background px-3 py-2 text-sm" rows={3} placeholder="Détails…" />
          <button className="rounded-md bg-primary px-5 py-2 font-semibold text-primary-foreground">{t("returns")}</button>
        </form>
      )}
    </div>
  );
}

import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Minus, Plus, Wrench, Truck, CheckCircle2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { PRODUCTS, CITIES, GARAGES, mad } from "@/lib/data";

export const Route = createFileRoute("/cart")({
  head: () => ({ meta: [
    { title: "Panier & commande — Pièce.ma" },
    { name: "description", content: "Finalisez votre commande : paiement à la livraison, CMI ou portefeuille mobile." },
    { property: "og:title", content: "Panier — Pièce.ma" },
    { property: "og:description", content: "Livraison partout au Maroc ou chez un garage partenaire." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Cart,
});

function Cart() {
  const { cart, setQty, t, lang, clearCart } = useStore();
  const [mode, setMode] = useState<"ship" | "install">("ship");
  const [region, setRegion] = useState("");
  const [city, setCity] = useState("");
  const [garage, setGarage] = useState("");
  const [pay, setPay] = useState("cod");
  const [done, setDone] = useState<string | null>(null);
  const items = cart.map((c) => ({ ...c, p: PRODUCTS.find((p) => p.id === c.id)! })).filter((i) => i.p);
  const sub = items.reduce((s, i) => s + i.p.price * i.qty, 0);
  const ship = sub > 500 ? 0 : 35;
  const g = GARAGES.find((x) => x.id === garage);
  const total = sub + ship + (mode === "install" && g ? g.fee : 0);
  const garages = GARAGES.filter((x) => !city || x.city === city);
  const inp = "w-full rounded-md border bg-background px-3 py-2 text-sm";

  if (done) return (
    <div className="mx-auto max-w-md px-4 py-16 text-center">
      <CheckCircle2 className="mx-auto size-16 text-success" />
      <h1 className="font-display mt-4 text-2xl font-bold">{t("ordered")}</h1>
      <p className="mt-2 text-muted-foreground">N° {done}</p>
      <Link to="/account" className="mt-6 inline-block rounded-md bg-primary px-5 py-2 font-semibold text-primary-foreground">{t("orders")}</Link>
    </div>
  );
  if (!items.length) return <div className="mx-auto max-w-md px-4 py-16 text-center"><p>{t("empty")}</p><Link to="/catalog" className="mt-4 inline-block text-primary">→ {t("findParts")}</Link></div>;

  return (
    <div className="mx-auto grid max-w-6xl gap-6 px-4 py-6 lg:grid-cols-[1fr_380px]">
      <div className="space-y-6">
        <section className="rounded-xl border bg-card p-4">
          <h2 className="font-display text-lg font-bold">{t("cart")}</h2>
          {items.map((i) => (
            <div key={i.id} className="flex items-center gap-3 border-b py-3 last:border-0">
              <img src={i.p.image} alt="" className="size-16 rounded-lg object-cover" />
              <div className="flex-1"><div className="text-sm font-medium">{i.p.name[lang]}</div><div className="text-xs text-muted-foreground">OEM {i.p.oem}</div></div>
              <div className="flex items-center gap-2 rounded-md border">
                <button className="p-1.5" onClick={() => setQty(i.id, i.qty - 1)}><Minus className="size-3" /></button>{i.qty}
                <button className="p-1.5" onClick={() => setQty(i.id, i.qty + 1)}><Plus className="size-3" /></button>
              </div>
              <div className="w-24 text-end font-bold">{mad(i.p.price * i.qty)}</div>
            </div>
          ))}
        </section>
        <form id="co" className="space-y-4 rounded-xl border bg-card p-4" onSubmit={(e) => { e.preventDefault(); clearCart(); setDone("PM-" + Math.floor(100000 + Math.random() * 900000)); }}>
          <h2 className="font-display text-lg font-bold">{t("shipping")}</h2>
          <div className="grid grid-cols-2 gap-2">
            {([["ship", Truck, t("shipping")], ["install", Wrench, t("install")]] as const).map(([k, I, l]) => (
              <button type="button" key={k} onClick={() => setMode(k)} className={`flex items-center gap-2 rounded-lg border p-3 text-sm font-semibold ${mode === k ? "border-primary bg-primary/10" : ""}`}><I className="size-4 text-primary" />{l}</button>
            ))}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <input required className={inp} placeholder={t("name")} />
            <input required className={inp} placeholder={`${t("phone")} (06/07…)`} pattern="0[5-7][0-9]{8}" />
            <select required className={inp} value={region} onChange={(e) => { setRegion(e.target.value); setCity(""); }}><option value="">{t("region")}</option>{Object.keys(CITIES).map((r) => <option key={r}>{r}</option>)}</select>
            <select required className={inp} value={city} disabled={!region} onChange={(e) => { setCity(e.target.value); setGarage(""); }}><option value="">{t("city")}</option>{region && CITIES[region]!.map((c) => <option key={c}>{c}</option>)}</select>
            {mode === "ship" && <input required className={`${inp} sm:col-span-2`} placeholder={t("address")} />}
          </div>
          {mode === "install" && (
            <div>
              <p className="mb-2 text-sm text-muted-foreground">{t("installDesc")}</p>
              <div className="grid gap-2">
                {garages.length ? garages.map((x) => (
                  <label key={x.id} className={`flex cursor-pointer items-center justify-between rounded-lg border p-3 text-sm ${garage === x.id ? "border-primary bg-primary/10" : ""}`}>
                    <span><input required type="radio" name="g" className="me-2" checked={garage === x.id} onChange={() => setGarage(x.id)} />{x.name} · {x.city} · ★ {x.rating}</span><b>+{mad(x.fee)}</b>
                  </label>)) : <p className="text-sm text-muted-foreground">—</p>}
              </div>
            </div>
          )}
          <h2 className="font-display text-lg font-bold">{t("payment")}</h2>
          <div className="grid gap-2 sm:grid-cols-3">
            {[["cod", "💵 " + t("cod")], ["cmi", "💳 " + t("card")], ["wallet", "📱 " + t("wallet")]].map(([k, l]) => (
              <button type="button" key={k} onClick={() => setPay(k!)} className={`rounded-lg border p-3 text-sm font-semibold ${pay === k ? "border-primary bg-primary/10" : ""}`}>{l}</button>
            ))}
          </div>
          {pay === "cmi" && <div className="grid grid-cols-3 gap-2"><input className={`${inp} col-span-3`} placeholder="•••• •••• •••• ••••" /><input className={inp} placeholder="MM/AA" /><input className={inp} placeholder="CVV" /></div>}
          {pay === "wallet" && <p className="text-sm text-muted-foreground">Orange Money · inwi money · CashPlus</p>}
        </form>
      </div>
      <aside className="h-fit rounded-xl border bg-card p-4 lg:sticky lg:top-36">
        <div className="flex justify-between text-sm"><span>Sous-total</span><span>{mad(sub)}</span></div>
        <div className="flex justify-between text-sm"><span>{t("shipping")}</span><span>{ship ? mad(ship) : "0 MAD"}</span></div>
        {mode === "install" && g && <div className="flex justify-between text-sm"><span>{t("install")}</span><span>{mad(g.fee)}</span></div>}
        <div className="mt-2 flex justify-between border-t pt-2 text-lg font-extrabold"><span>{t("total")}</span><span>{mad(total)}</span></div>
        <button form="co" className="mt-4 w-full rounded-lg bg-accent py-3 font-bold text-accent-foreground">{t("confirm")}</button>
      </aside>
    </div>
  );
}

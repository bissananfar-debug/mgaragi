import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { TrendingUp, Package, ShoppingBag, Star, Plus } from "lucide-react";
import { useStore } from "@/lib/store";
import { PRODUCTS, CATEGORIES, mad, type Product } from "@/lib/data";
import { ConditionTag } from "@/components/Shell";

export const Route = createFileRoute("/vendor")({
  head: () => ({ meta: [
    { title: "Espace vendeur — Pièce.ma" },
    { name: "description", content: "Publiez vos pièces, gérez votre stock et vos ventes sur Pièce.ma." },
    { property: "og:title", content: "Espace vendeur — Pièce.ma" },
    { property: "og:description", content: "Vendez vos pièces auto et moto partout au Maroc." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Vendor,
});

function Vendor() {
  const { t, lang } = useStore();
  const [items, setItems] = useState<Product[]>(PRODUCTS.filter((p) => p.vendorId === "v1"));
  const [open, setOpen] = useState(false);
  const sales = [42, 55, 38, 70, 64, 88, 95];
  const inp = "rounded-md border bg-background px-3 py-2 text-sm";
  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <h1 className="font-display text-2xl font-extrabold">{t("vendor")} · Auto Pièces Derb Omar</h1>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[[TrendingUp, "Ventes (30j)", mad(48230)], [ShoppingBag, "Commandes", "127"], [Package, "Produits", String(items.length)], [Star, "Note", "4.8"]].map(([I, l, v]) => { const Ic = I as typeof Star; return (
          <div key={l as string} className="rounded-xl border bg-card p-4"><Ic className="size-5 text-primary" /><div className="mt-2 text-xs text-muted-foreground">{l as string}</div><div className="text-xl font-extrabold">{v as string}</div></div>); })}
      </div>
      <div className="mt-4 rounded-xl border bg-card p-4">
        <div className="text-sm font-semibold">Ventes / semaine</div>
        <div className="mt-3 flex h-32 items-end gap-2">{sales.map((s, i) => <div key={i} className="flex-1 rounded-t bg-primary" style={{ height: `${s}%` }} />)}</div>
      </div>
      <div className="mt-6 flex items-center justify-between">
        <h2 className="font-display text-lg font-bold">Inventaire</h2>
        <button onClick={() => setOpen(!open)} className="flex items-center gap-1 rounded-md bg-accent px-3 py-2 text-sm font-bold text-accent-foreground"><Plus className="size-4" />Ajouter</button>
      </div>
      {open && (
        <form className="mt-3 grid gap-2 rounded-xl border bg-card p-4 sm:grid-cols-3" onSubmit={(e) => {
          e.preventDefault(); const f = new FormData(e.currentTarget);
          setItems([{ ...PRODUCTS[0]!, id: "n" + Date.now(), name: { fr: String(f.get("n")), ar: String(f.get("n")) }, brand: String(f.get("b")), oem: String(f.get("o")), price: Number(f.get("p")), stock: Number(f.get("s")), condition: f.get("c") as Product["condition"], category: String(f.get("cat")), oldPrice: undefined }, ...items]);
          setOpen(false);
        }}>
          <input name="n" required placeholder="Nom de la pièce" className={inp} />
          <input name="b" required placeholder="Marque" className={inp} />
          <input name="o" required placeholder="N° OEM" className={inp} />
          <input name="p" required type="number" placeholder="Prix (MAD)" className={inp} />
          <input name="s" required type="number" placeholder="Stock" className={inp} />
          <select name="c" className={inp}><option value="oem">{t("oem")}</option><option value="adaptable">{t("adaptable")}</option><option value="used">{t("used")}</option></select>
          <select name="cat" className={inp}>{CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c[lang]}</option>)}</select>
          <input type="file" accept="image/*" className={`${inp} sm:col-span-2`} />
          <button className="rounded-md bg-primary py-2 font-semibold text-primary-foreground sm:col-span-3">Publier</button>
        </form>
      )}
      <div className="mt-3 overflow-x-auto rounded-xl border bg-card">
        <table className="w-full text-sm">
          <thead className="bg-secondary text-start"><tr><th className="p-3 text-start">Produit</th><th className="p-3 text-start">OEM</th><th className="p-3 text-start">État</th><th className="p-3 text-start">Prix</th><th className="p-3 text-start">Stock</th></tr></thead>
          <tbody>{items.map((p) => (
            <tr key={p.id} className="border-t">
              <td className="p-3">{p.name[lang]}</td><td className="p-3 font-mono text-xs">{p.oem}</td><td className="p-3"><ConditionTag c={p.condition} /></td><td className="p-3">{mad(p.price)}</td>
              <td className="p-3"><input type="number" defaultValue={p.stock} className={`w-20 ${inp} ${p.stock < 10 ? "border-destructive" : ""}`} /></td>
            </tr>))}</tbody>
        </table>
      </div>
    </div>
  );
}

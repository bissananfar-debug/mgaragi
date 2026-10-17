import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useStore } from "@/lib/store";
import { CATEGORIES, PRODUCTS, fitsVehicle } from "@/lib/data";
import { ProductCard } from "@/components/Shell";

type S = { q?: string | undefined; cat?: string | undefined; cond?: string | undefined; fit?: boolean | undefined };
export const Route = createFileRoute("/catalog")({
  validateSearch: (s: { q?: unknown; cat?: unknown; cond?: unknown; fit?: unknown }): S => ({
    q: s.q ? String(s.q) : undefined, cat: s.cat ? String(s.cat) : undefined,
    cond: s.cond ? String(s.cond) : undefined, fit: s.fit === true || s.fit === "true" ? true : undefined,
  }),
  head: () => ({ meta: [
    { title: "Catalogue pièces auto & moto — Pièce.ma" },
    { name: "description", content: "Recherchez par véhicule, catégorie ou numéro OEM parmi des milliers de pièces." },
    { property: "og:title", content: "Catalogue — Pièce.ma" },
    { property: "og:description", content: "Pièces neuves, adaptables et d'occasion au Maroc." },
  ] }),
  component: Catalog,
});

function Catalog() {
  const s = Route.useSearch();
  const nav = useNavigate({ from: "/catalog" });
  const { t, lang, vehicle } = useStore();
  const q = (s.q ?? "").toLowerCase().replace(/\s/g, "");
  const list = PRODUCTS.filter((p) =>
    (!q || [p.name.fr, p.name.ar, p.brand, p.oem].some((x) => x.toLowerCase().replace(/\s/g, "").includes(q))) &&
    (!s.cat || p.category === s.cat) && (!s.cond || p.condition === s.cond) &&
    (!s.fit || fitsVehicle(p, vehicle) !== false)
  ).sort((a, b) => Number(fitsVehicle(b, vehicle) ?? 0) - Number(fitsVehicle(a, vehicle) ?? 0));
  const chip = (on: boolean) => `rounded-full border px-3 py-1 text-sm ${on ? "border-primary bg-primary text-primary-foreground" : "bg-card"}`;
  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <div className="flex flex-wrap gap-2">
        <button className={chip(!s.cat)} onClick={() => nav({ search: { ...s, cat: undefined } })}>{t("all")}</button>
        {CATEGORIES.map((c) => <button key={c.id} className={chip(s.cat === c.id)} onClick={() => nav({ search: { ...s, cat: c.id } })}>{c[lang]}</button>)}
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        {(["oem", "adaptable", "used"] as const).map((c) => <button key={c} className={chip(s.cond === c)} onClick={() => nav({ search: { ...s, cond: s.cond === c ? undefined : c } })}>{t(c)}</button>)}
        {vehicle && <button className={chip(!!s.fit)} onClick={() => nav({ search: { ...s, fit: s.fit ? undefined : true } })}>✓ {t("fits")}</button>}
      </div>
      <p className="mt-4 text-sm text-muted-foreground">{list.length} {t("results")}{s.q ? ` · “${s.q}”` : ""}</p>
      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">{list.map((p) => <ProductCard key={p.id} p={p} />)}</div>
    </div>
  );
}

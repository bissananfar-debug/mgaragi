import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Bell } from "lucide-react";
import { useStore } from "@/lib/store";
import { CATEGORIES } from "@/lib/data";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { logOnce } from "@/lib/shop-extras";
import { searchCatalog } from "@/lib/catalog-search";
import { algoliaEnabled, searchIds } from "@/lib/algolia";
import { mergeResults, rankByIds } from "@/lib/search-index";
import { Button } from "@/components/ui/button";
import { ProductCard } from "@/components/Shell";
import { marketOptions, useMarketProducts } from "@/lib/market";
import { PhotoSearch } from "@/components/PhotoSearch";

type S = { q?: string | undefined; cat?: string | undefined; cond?: string | undefined; fit?: boolean | undefined };
export const Route = createFileRoute("/catalog")({
  validateSearch: (s: { q?: unknown; cat?: unknown; cond?: unknown; fit?: unknown }): S => ({
    q: s.q ? String(s.q) : undefined, cat: s.cat ? String(s.cat) : undefined,
    cond: s.cond ? String(s.cond) : undefined, fit: s.fit === true || s.fit === "true" ? true : undefined,
  }),
  head: () => ({ meta: [
    { title: "Catalogue pièces auto & moto — Garagi" },
    { name: "description", content: "Recherchez par véhicule, catégorie ou numéro OEM parmi des milliers de pièces." },
    { property: "og:title", content: "Catalogue — Garagi" },
    { property: "og:description", content: "Pièces neuves, adaptables et d'occasion au Maroc." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(marketOptions),
  errorComponent: () => <p role="alert" className="p-6">Catalogue indisponible. Réessayez plus tard.</p>,
  notFoundComponent: () => <p>Catalogue introuvable.</p>,
  component: Catalog,
});

function Catalog() {
  const s = Route.useSearch();
  const nav = useNavigate({ from: "/catalog" });
  const { t, lang, vehicle } = useStore();
  const { products } = useMarketProducts();
  const available = products.filter(p => p.stock > 0);
  const local = searchCatalog(available, s, vehicle);
  const remote = useQuery({ queryKey: ["algolia", s.q], queryFn: () => searchIds(s.q ?? ""), enabled: algoliaEnabled && Boolean(s.q?.trim()), staleTime: 60_000, retry: false });
  const list = remote.data?.length ? mergeResults(rankByIds(searchCatalog(available, { ...s, q: undefined }, vehicle), remote.data), local) : local;
  // Only a plain search counts: an empty result caused by filters says nothing about demand.
  const missed = s.q?.trim() && !s.cat && !s.cond && !s.fit && products.length > 0 && list.length === 0 && !remote.isFetching ? s.q.trim() : "";
  useEffect(() => {
    if (!missed) return;
    const timer = setTimeout(() => logOnce("log_search_miss", missed), 1500);
    return () => clearTimeout(timer);
  }, [missed]);
  // Cards are added 60 at a time; a new search starts again from the top.
  const filters = JSON.stringify(s);
  const [more, setMore] = useState({ filters, count: 60 });
  const shown = more.filters === filters ? more.count : 60;
  const chip = (on: boolean) => `rounded-full border px-3 py-1 text-sm ${on ? "border-primary bg-primary text-primary-foreground" : "bg-card"}`;
  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <PhotoSearch products={available} />
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" className={chip(!s.cat)} onClick={() => nav({ search: { ...s, cat: undefined } })}>{t("all")}</Button>
        {CATEGORIES.map((c) => <Button variant="outline" key={c.id} className={chip(s.cat === c.id)} onClick={() => nav({ search: { ...s, cat: c.id } })}>{c[lang]}</Button>)}
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        {(["oem", "adaptable", "used"] as const).map((c) => <Button variant="outline" key={c} className={chip(s.cond === c)} onClick={() => nav({ search: { ...s, cond: s.cond === c ? undefined : c } })}>{t(c)}</Button>)}
        {vehicle && <Button variant="outline" className={chip(!!s.fit)} onClick={() => nav({ search: { ...s, fit: s.fit ? undefined : true } })}>✓ {t("fits")}</Button>}
      </div>
      <p className="mt-4 text-sm text-muted-foreground">{list.length} {t("results")}{s.q ? ` · “${s.q}”` : ""}</p>
      {list.length === 0 && <div className="py-8 text-center"><p>{s.fit ? vehicle ? t("fitUnknown") : t("selectVehicle") : t("noResults")}</p><Button variant="link" onClick={() => nav({ search: { q: undefined, cat: undefined, cond: undefined, fit: undefined } })}>{t("resetFilters")}</Button><Button asChild className="bg-accent text-accent-foreground"><Link to="/requests" search={{ ...(s.q ? { part: s.q.slice(0, 120) } : {}), ...(vehicle ? { vehicle: `${vehicle.make} ${vehicle.model} ${vehicle.year} ${vehicle.engine}` } : {}) }}><Bell />{lang === "ar" ? "أعلمني عند توفرها" : "Prévenez-moi"}</Link></Button></div>}
      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">{list.slice(0, shown).map((p) => <ProductCard key={p.id} p={p} />)}</div>
      {list.length > shown && <div className="mt-4 text-center"><Button variant="outline" onClick={() => setMore({ filters, count: shown + 60 })}>{lang === "ar" ? "عرض المزيد" : "Voir plus"}</Button></div>}
    </div>
  );
}

import { createFileRoute, Link } from "@tanstack/react-router";
import { Cog, Disc, Zap, Wrench, Sparkles, Bike, ShieldCheck, Truck, Banknote } from "lucide-react";
import hero from "@/assets/hero.jpg";
import { useStore } from "@/lib/store";
import { CATEGORIES, PRODUCTS } from "@/lib/data";
import { ProductCard } from "@/components/Shell";
import { marketOptions, useMarketProducts } from "@/lib/market";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Pièce.ma — Pièces auto & moto au Maroc" },
      { name: "description", content: "Marketplace multi-vendeurs de pièces auto et moto au Maroc : neuf d'origine, adaptable et occasion certifiée. Paiement à la livraison." },
      { property: "og:title", content: "Pièce.ma — Pièces auto & moto au Maroc" },
      { property: "og:description", content: "Trouvez la pièce compatible avec votre véhicule, livrée partout au Maroc." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(marketOptions),
  errorComponent: () => <p role="alert" className="p-6">Catalogue indisponible. Réessayez plus tard.</p>,
  notFoundComponent: () => <p>Catalogue introuvable.</p>,
  component: Home,
});

const ICONS = { Cog, Disc, Zap, Wrench, Sparkles, Bike };
const BRANDS = ["Bosch", "Valeo", "Michelin", "NGK", "Brembo", "Gates", "Monroe", "Mann-Filter"];

function Home() {
  const { t, lang } = useStore();
  const { products } = useMarketProducts();
  return (
    <div className="mx-auto max-w-7xl px-4">
      <section className="relative mt-4 overflow-hidden rounded-2xl">
        <img src={hero} alt="" width={1600} height={704} className="h-64 w-full object-cover sm:h-80" />
        <div className="absolute inset-0 bg-gradient-to-t from-foreground/85 via-foreground/40 to-transparent" />
        <div className="absolute bottom-0 p-6 text-background">
          <h1 className="font-display max-w-xl text-2xl font-extrabold sm:text-4xl">{t("heroTitle")}</h1>
          <p className="mt-2 max-w-lg text-sm opacity-90">{t("heroSub")}</p>
          <Link to="/catalog" className="mt-4 inline-block rounded-md bg-accent px-5 py-2.5 font-bold text-accent-foreground">{t("findParts")}</Link>
        </div>
      </section>

      <div className="mt-4 grid grid-cols-3 gap-2 text-xs sm:text-sm">
        {[{ I: Banknote, l: t("cod") }, { I: Truck, l: "24-72h" }, { I: ShieldCheck, l: t("verified") }].map(({ I, l }) => (
          <div key={l} className="flex items-center justify-center gap-2 rounded-lg bg-card p-3 font-semibold"><I className="size-4 text-primary" />{l}</div>
        ))}
      </div>

      <h2 className="font-display mt-8 text-xl font-bold">{t("categories")}</h2>
      <div className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-6">
        {CATEGORIES.map((c) => { const I = ICONS[c.icon]; return (
          <Link key={c.id} to="/catalog" search={{ cat: c.id }} className="flex flex-col items-center gap-2 rounded-xl border bg-card p-4 text-center text-sm font-semibold transition hover:border-primary hover:shadow">
            <span className="grid size-12 place-items-center rounded-full bg-secondary"><I className="size-6 text-primary" /></span>{c[lang]}
          </Link>); })}
      </div>

      <div className="mt-8 grid gap-3 sm:grid-cols-3">
        {(["oem", "adaptable", "used"] as const).map((c) => (
          <Link key={c} to="/catalog" search={{ cond: c }} className={`rounded-xl p-5 font-display text-lg font-bold ${c === "oem" ? "bg-primary text-primary-foreground" : c === "used" ? "bg-foreground text-background" : "bg-accent text-accent-foreground"}`}>
            {c === "used" ? `${t("lasCasse")} · ` : ""}{t(c)} →
          </Link>
        ))}
      </div>

      <h2 className="font-display mt-8 text-xl font-bold">{t("deals")}</h2>
      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
        {products.filter((p) => p.oldPrice).concat(products.filter((p) => !p.oldPrice)).slice(0, 12).map((p) => <ProductCard key={p.id} p={p} />)}
      </div>

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        {BRANDS.map((b) => <Link key={b} to="/catalog" search={{ q: b }} className="rounded-full border bg-card px-5 py-2 font-display font-bold text-muted-foreground hover:text-primary">{b}</Link>)}
      </div>
    </div>
  );
}

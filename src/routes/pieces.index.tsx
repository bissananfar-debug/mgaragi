import { createFileRoute, Link } from "@tanstack/react-router";
import { toListing } from "@/components/CarParts";
import { carIndex } from "@/lib/car-pages";
import { marketOptions, useMarketProducts } from "@/lib/market";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/pieces/")({
  head: () => ({ meta: [
    { title: "Pièces par modèle et par ville · قطع الغيار حسب السيارة — Garagi" },
    { name: "description", content: "Pièces auto et moto au Maroc, classées par modèle de véhicule et par ville." },
  ] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(marketOptions),
  component: Index,
});

function Index() {
  const { lang } = useStore();
  const ar = lang === "ar";
  const { products } = useMarketProducts();
  const list = carIndex(products.filter((p) => p.stock > 0).map(toListing));
  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <h1 className="font-display text-2xl font-bold">{ar ? "قطع الغيار حسب السيارة والمدينة" : "Pièces par modèle et par ville"}</h1>
      {!list.length && <p className="mt-4 text-muted-foreground">{ar ? "لا توجد بعد قطع محدد فيها موديل السيارة." : "Aucune pièce n’indique encore son modèle."}</p>}
      <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {list.map(({ car, count, cities }) => (
          <li key={car.slug} className="rounded-xl border bg-card p-3">
            <Link to="/pieces/$car" params={{ car: car.slug }} className="flex min-h-11 items-center justify-between gap-2 font-bold"><span dir="ltr">{car.make} {car.model}</span><span className="rounded-full bg-muted px-2 text-xs">{count}</span></Link>
            <div className="flex flex-wrap gap-x-3 text-sm">{cities.slice(0, 6).map((c) => <Link key={c.slug} to="/pieces/$car/$city" params={{ car: car.slug, city: c.slug }} className="inline-flex min-h-9 items-center text-muted-foreground underline">{c.name}</Link>)}</div>
          </li>
        ))}
      </ul>
    </div>
  );
}

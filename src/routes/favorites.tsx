import { createFileRoute, Link } from "@tanstack/react-router";
import { ProductCard } from "@/components/Shell";
import { marketOptions, useMarketProducts } from "@/lib/market";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/favorites")({
  head: () => ({ meta: [{ title: "Mes favoris — Garagi" }, { name: "robots", content: "noindex" }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(marketOptions),
  errorComponent: () => <p role="alert" className="p-6">Favoris indisponibles.</p>,
  component: Favorites,
});

function Favorites() {
  const { products } = useMarketProducts();
  const { lang, favorites } = useStore();
  const ar = lang === "ar";
  const items = products.filter((p) => favorites.includes(p.id));
  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <h1 className="font-display text-2xl font-bold">{ar ? "المفضلة" : "Mes favoris"}</h1>
      {items.length ? <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">{items.map((p) => <ProductCard key={p.id} p={p} />)}</div>
        : <p className="mt-4 text-muted-foreground">{ar ? "لم تضف أي قطعة بعد." : "Aucune pièce enregistrée."} <Link to="/catalog" className="font-semibold text-primary underline">Catalogue</Link></p>}
    </div>
  );
}

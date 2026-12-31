import { Link } from "@tanstack/react-router";
import { Bell } from "lucide-react";
import { ProductCard } from "@/components/Shell";
import { Button } from "@/components/ui/button";
import { carIndex, carsOf, slug, type Car, type Listing } from "@/lib/car-pages";
import { useMarketProducts } from "@/lib/market";
import type { Product } from "@/lib/data";
import { useStore } from "@/lib/store";

export const toListing = (p: Product): Listing => ({ name: p.name.fr, fits: p.fits, city: p.vendor?.city ?? "" });

export function carHead(car: Car | null, city: string | null) {
  if (!car) return { meta: [{ title: "Pièces — Garagi" }, { name: "robots", content: "noindex" }] };
  const name = `${car.make} ${car.model}`;
  const where = city ?? "Maroc";
  const title = `Pièces ${name} ${city ? `à ${city}` : "au Maroc"} · قطع غيار ${name} — Garagi`;
  const description = `Pièces neuves, adaptables et d’occasion pour ${name} (${where}), proposées par les boutiques sur Garagi. قطع غيار ${name} من المتاجر، جديدة ومستعملة.`;
  return { meta: [{ title }, { name: "description", content: description }, { property: "og:title", content: title }, { property: "og:description", content: description }] };
}

export function CarParts({ car, city }: { car: Car; city: string | null }) {
  const { lang } = useStore();
  const ar = lang === "ar";
  const { products } = useMarketProducts();
  const forCar = products.filter((p) => p.stock > 0 && carsOf(toListing(p)).includes(car.slug));
  const list = city ? forCar.filter((p) => slug(p.vendor?.city ?? "") === slug(city)) : forCar;
  const info = carIndex(forCar.map(toListing)).find((x) => x.car.slug === car.slug);
  const stores = [...new Map(list.flatMap((p) => (p.vendor ? [[p.vendor.id, p.vendor] as const] : []))).values()];
  const name = `${car.make} ${car.model}`;
  const chip = "inline-flex min-h-11 items-center rounded-full border bg-card px-3 text-sm md:min-h-8";
  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      {/* A page with nothing to show must not be listed by search engines. */}
      {!list.length && <meta name="robots" content="noindex" />}
      <h1 className="font-display text-2xl font-bold">{ar ? `قطع غيار ${name}${city ? ` في ${city}` : " في المغرب"}` : `Pièces ${name} ${city ? `à ${city}` : "au Maroc"}`}</h1>
      <p className="mt-1 text-sm text-muted-foreground">{ar ? `${list.length} قطعة متوفرة من ${stores.length} متجر. التوافق حسب ما صرّح به البائع، فتأكد منه قبل الشراء.` : `${list.length} pièce(s) dans ${stores.length} boutique(s). Compatibilité selon le vendeur : confirmez avant d’acheter.`}</p>
      {info && info.cities.length > 0 && (
        <nav aria-label={ar ? "المدن" : "Villes"} className="mt-3 flex flex-wrap gap-2">
          {city && <Link to="/pieces/$car" params={{ car: car.slug }} className={chip}>{ar ? "كل المدن" : "Toutes les villes"}</Link>}
          {info.cities.map((c) => <Link key={c.slug} to="/pieces/$car/$city" params={{ car: car.slug, city: c.slug }} className={`${chip} ${city && slug(city) === c.slug ? "border-primary font-bold" : ""}`}>{c.name} ({c.count})</Link>)}
        </nav>
      )}
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">{list.slice(0, 60).map((p) => <ProductCard key={p.id} p={p} />)}</div>
      {stores.length > 0 && (
        <section className="mt-6">
          <h2 className="font-display text-lg font-bold">{ar ? "المتاجر" : "Boutiques"}</h2>
          <div className="mt-2 flex flex-wrap gap-2">{stores.map((v) => <Link key={v.id} to="/store/$id" params={{ id: v.id }} className={chip}>{v.name}{v.city && ` · ${v.city}`}</Link>)}</div>
        </section>
      )}
      <div className="mt-6 rounded-xl border border-dashed p-6 text-center">
        <p>{ar ? "ما لقيتيش القطعة اللي بغيتي؟" : "Vous ne trouvez pas votre pièce ?"}</p>
        <Button asChild className="mt-3 bg-accent text-accent-foreground"><Link to="/requests" search={{ vehicle: name }}><Bell />{ar ? "أعلمني عند توفرها" : "Prévenez-moi"}</Link></Button>
        <p className="mt-3 text-sm"><Link to="/pieces" className="underline">{ar ? "سيارات أخرى" : "Autres véhicules"}</Link></p>
      </div>
    </div>
  );
}

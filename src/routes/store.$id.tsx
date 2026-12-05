import { createFileRoute, notFound, Link } from "@tanstack/react-router";
import { BadgeCheck, MapPin, Star, Package, ShieldCheck, Truck, Phone, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { whatsappHref } from "@/lib/contact";
import { marketOptions, useMarketProducts } from "@/lib/market";
import { PRODUCTS, VENDORS, vendorOf } from "@/lib/data";
import { useStore } from "@/lib/store";
import { ProductCard } from "@/components/Shell";
import cover from "@/assets/store-cover.jpg";

export const Route = createFileRoute("/store/$id")({
  loader: async ({ params, context }) => {
    const live = await context.queryClient.ensureQueryData(marketOptions);
    const p = [...live, ...PRODUCTS].find((x) => x.vendorId === params.id);
    const v = p ? vendorOf(p) : VENDORS.find((x) => x.id === params.id);
    if (!v) throw notFound();
    return { name: v.name, city: v.city };
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: `${loaderData?.name ?? "Boutique"} — Garagi` },
      { name: "description", content: `Pièces auto et moto de ${loaderData?.name ?? "ce vendeur"} à ${loaderData?.city ?? "Maroc"} sur Garagi.` },
      { property: "og:title", content: `${loaderData?.name ?? "Boutique"} — Garagi` },
      { property: "og:description", content: `Boutique de pièces détachées à ${loaderData?.city ?? "Maroc"}.` },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  notFoundComponent: () => <p className="p-6">Boutique introuvable.</p>,
  errorComponent: () => <p role="alert" className="p-6">Boutique indisponible.</p>,
  component: StorePage,
});

function StorePage() {
  const { id } = Route.useParams();
  const { products } = useMarketProducts();
  const { lang } = useStore();
  const ar = lang === "ar";
  const items = products.filter((p) => p.vendorId === id);
  const first = items[0];
  const v = first ? vendorOf(first) : VENDORS.find((x) => x.id === id);
  if (!v) return null;
  const cats = new Set(items.map((p) => p.category)).size;
  const wa = whatsappHref(v.whatsapp || v.phone || "", ar ? `السلام، بغيت نسول على قطع متجر ${v.name}` : `Bonjour, je souhaite des informations sur les pièces de ${v.name}`);
  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <div className="relative overflow-hidden rounded-2xl border">
        <img src={cover} alt={v.name} width={1600} height={640} className="h-48 w-full object-cover sm:h-64" />
        <div className="garagi-shade absolute inset-0" />
        <div className="absolute bottom-4 start-4 text-primary-foreground">
          <div className="flex items-center gap-3">
            <div className="grid size-16 place-items-center rounded-xl bg-card font-display text-2xl font-extrabold text-primary">{v.name.slice(0, 2).toUpperCase()}</div>
            <div>
              <h1 className="font-display text-2xl font-extrabold sm:text-3xl">{v.name}</h1>
              <p className="flex items-center gap-1 text-sm font-semibold"><MapPin className="size-4" />{v.city}</p>
            </div>
          </div>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat icon={<Star className="size-5 fill-accent text-accent" />} label={ar ? "التقييم" : "Note"} value={`${v.rating} (${v.reviews})`} />
        <Stat icon={<Package className="size-5 text-primary" />} label={ar ? "القطع" : "Pièces"} value={`${items.length} · ${cats} ${ar ? "أصناف" : "rayons"}`} />
        <Stat icon={<Truck className="size-5 text-primary" />} label={ar ? "التوصيل" : "Livraison"} value={ar ? "كل المغرب" : "Tout le Maroc"} />
        <Stat icon={v.verified ? <BadgeCheck className="size-5 text-primary" /> : <ShieldCheck className="size-5 text-muted-foreground" />} label={ar ? "التوثيق" : "Vérification"} value={v.verified ? (ar ? "موثق" : "Vérifié") : (ar ? "غير موثق بعد" : "Non vérifié")} />
      </div>
      {v.verified && v.legalName && <p className="mt-3 rounded-lg bg-primary/5 p-3 text-sm">{v.legalName} · ICE {v.ice}</p>}
      {(v.phone || wa) && <div className="mt-4 flex flex-wrap gap-3">{v.phone && <Button asChild variant="outline"><a href={`tel:${v.phone}`}><Phone />{ar ? "اتصل بالمتجر" : "Appeler la boutique"} · <span dir="ltr">{v.phone}</span></a></Button>}{wa && <Button asChild><a href={wa} target="_blank" rel="noreferrer"><MessageCircle />{ar ? "تواصل عبر واتساب" : "Contacter sur WhatsApp"}</a></Button>}</div>}
      <h2 className="font-display mt-8 text-xl font-bold">{ar ? "قطع المتجر" : "Pièces de la boutique"}</h2>
      {items.length ? <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">{items.map((p) => <ProductCard key={p.id} p={p} />)}</div> : <p className="mt-3 text-muted-foreground">{ar ? "لا توجد قطع حالياً." : "Aucune pièce pour le moment."}</p>}
      <Link to="/catalog" className="mt-6 inline-block text-sm font-semibold text-primary">← Catalogue</Link>
    </div>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return <div className="flex items-center gap-3 rounded-xl border bg-card p-3">{icon}<div><div className="text-xs text-muted-foreground">{label}</div><div className="text-sm font-bold">{value}</div></div></div>;
}

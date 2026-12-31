import { notFound, Link } from "@tanstack/react-router";
import type { QueryClient } from "@tanstack/react-query";
import { ShareBar } from "@/components/ShareBar";
import { BadgeCheck, MapPin, Star, Package, ShieldCheck, Truck, Phone, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { whatsappHref } from "@/lib/contact";
import { marketOptions, useMarketProducts } from "@/lib/market";
import { fetchStore } from "@/lib/market.functions";
import { vendorOf, type Vendor } from "@/lib/data";
import { useStore } from "@/lib/store";
import { useQuery } from "@tanstack/react-query";
import { ratingOptions } from "@/lib/shop-extras";
import { ProductCard, VerifiedBadge } from "@/components/Shell";
import cover from "@/assets/store-cover.jpg";

/** Everything the store page shows. Used by both of its addresses: /s/name and /store/id. */
export async function loadStore(id: string, queryClient: QueryClient) {
    const [live, stored] = await Promise.all([
      queryClient.ensureQueryData(marketOptions),
      fetchStore({ data: { id: id } }),
    ]);
    const product = live.find(item => item.vendorId === id);
    const fromProduct = product ? vendorOf(product) : undefined;
    const fromDatabase: Vendor | null = stored ? { id: stored.id, name: stored.name, city: stored.city, verified: stored.verified, verifiedAt: stored.verified_at ?? undefined, phone: stored.phone ?? undefined, whatsapp: stored.whatsapp ?? undefined, coverUrl: stored.cover_url ?? undefined, avatarUrl: stored.avatar_url ?? undefined, description: stored.description ?? undefined, rating: 0, reviews: 0 } : null;
    const vendor = fromDatabase ?? fromProduct;
    if (!vendor) throw notFound();
    return { id, slug: stored?.slug ?? undefined, store: vendor, name: vendor.name, city: vendor.city, coverUrl: vendor.coverUrl };
}
type StoreData = Awaited<ReturnType<typeof loadStore>>;

export const storeHead = (loaderData: StoreData | undefined) => ({
    meta: [
      { title: `${loaderData?.name ?? "Boutique"} — Garagi` },
      { name: "description", content: `Pièces auto et moto de ${loaderData?.name ?? "ce vendeur"} à ${loaderData?.city ?? "Maroc"} sur Garagi.` },
      { property: "og:title", content: `${loaderData?.name ?? "Boutique"} — Garagi` },
      { property: "og:description", content: `Boutique de pièces détachées à ${loaderData?.city ?? "Maroc"}.` },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      ...(loaderData?.coverUrl?.startsWith("https://") ? [{ property: "og:image", content: loaderData.coverUrl }, { name: "twitter:image", content: loaderData.coverUrl }] : []),
    ],
  });

export function StorePageView({ id, store, slug }: { id: string; store: Vendor; slug?: string | undefined }) {
  const { products } = useMarketProducts();
  const { lang } = useStore();
  const ar = lang === "ar";
  const { data: score } = useQuery(ratingOptions(id));
  const items = products.filter(product => product.vendorId === id);
  const first = items[0];
  const productVendor = first ? vendorOf(first) : undefined;
  const v: Vendor = productVendor ? { ...store, ...productVendor, coverUrl: productVendor.coverUrl ?? store.coverUrl, description: productVendor.description ?? store.description } : store;
  const cats = new Set(items.map(product => product.category)).size;
  const wa = whatsappHref(v.whatsapp || v.phone || "", ar ? `السلام، بغيت نسول على قطع متجر ${v.name}` : `Bonjour, je souhaite des informations sur les pièces de ${v.name}`);
  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <div className="relative overflow-hidden rounded-2xl border">
        <img src={v.coverUrl || cover} alt={v.name} width={1600} height={640} className="h-48 w-full object-cover sm:h-64" />
        <div className="garagi-shade absolute inset-0" />
        <div className="absolute bottom-4 start-4 text-primary-foreground">
          <div className="flex items-center gap-3">
            <div className="grid size-16 place-items-center overflow-hidden rounded-xl bg-card font-display text-2xl font-extrabold text-primary">{v.avatarUrl ? <img src={v.avatarUrl} alt="" width={64} height={64} className="size-full object-cover" /> : v.name.slice(0, 2).toUpperCase()}</div>
            <div>
              <h1 className="font-display text-2xl font-extrabold sm:text-3xl">{v.name}</h1>
              {v.verified && <div className="mt-1"><VerifiedBadge ar={ar} size="lg" /></div>}
              <p className="mt-1 flex items-center gap-1 text-sm font-semibold"><MapPin className="size-4" />{v.city}</p>
            </div>
          </div>
        </div>
      </div>
      {v.description && <p className="mt-4 rounded-xl border bg-card p-4 text-sm leading-relaxed">{v.description}</p>}
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat icon={<Star className="size-5 fill-accent text-accent" />} label={ar ? "التقييم" : "Note"} value={score?.reviews ? `${score.rating} / 5 (${score.reviews})` : ar ? "متجر جديد" : "Nouveau"} />
        <Stat icon={<Package className="size-5 text-primary" />} label={ar ? "القطع" : "Pièces"} value={`${items.length} · ${cats} ${ar ? "أصناف" : "rayons"}`} />
        <Stat icon={<Truck className="size-5 text-primary" />} label={ar ? "التوصيل" : "Livraison"} value={ar ? "كل المغرب" : "Tout le Maroc"} />
        <Stat icon={v.verified ? <BadgeCheck className="size-5 fill-amber-400 text-amber-900" /> : <ShieldCheck className="size-5 text-muted-foreground" />} label={ar ? "التوثيق" : "Vérification"} value={v.verified ? (ar ? "موثق" : "Vérifié") : (ar ? "غير موثق بعد" : "Non vérifié")} />
      </div>
      {(v.phone || wa) && <div className="mt-4 flex flex-wrap gap-3">{v.phone && <Button asChild variant="outline"><a href={`tel:${v.phone}`}><Phone />{ar ? "اتصل بالمتجر" : "Appeler la boutique"} · <span dir="ltr">{v.phone}</span></a></Button>}{wa && <Button asChild><a href={wa} target="_blank" rel="noreferrer"><MessageCircle />{ar ? "تواصل عبر واتساب" : "Contacter sur WhatsApp"}</a></Button>}</div>}
      <ShareBar path={slug ? `/s/${slug}` : `/store/${id}`} text={ar ? `متجر ${v.name} لقطع الغيار في كراجي` : `Boutique ${v.name} sur Garagi`} photo={v.coverUrl || undefined} title={ar ? "شارك المتجر" : "Partager la boutique"} className="mt-4 rounded-xl border bg-card p-3" />
      <h2 className="mt-8 font-display text-xl font-bold">{ar ? "قطع المتجر" : "Pièces de la boutique"}</h2>
      {items.length ? <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">{items.map(product => <ProductCard key={product.id} p={product} />)}</div> : <p className="mt-3 text-muted-foreground">{ar ? "لا توجد قطع حالياً." : "Aucune pièce pour le moment."}</p>}
      <Link to="/catalog" className="mt-6 inline-block text-sm font-semibold text-primary">← Catalogue</Link>
    </div>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return <div className="flex items-center gap-3 rounded-xl border bg-card p-3">{icon}<div><div className="text-xs text-muted-foreground">{label}</div><div className="text-sm font-bold">{value}</div></div></div>;
}

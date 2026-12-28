import noPhoto from "@/assets/no-photo.svg";
import { createFileRoute, notFound, Link } from "@tanstack/react-router";
import { ShareBar } from "@/components/ShareBar";
import { useEffect, useState } from "react";
import { logOnce, ratingOptions } from "@/lib/shop-extras";
import { warrantyLabel } from "@/lib/warranty";
import { FavoriteButton } from "@/components/FavoriteButton";
import { galleryFromSpecs } from "@/lib/product-draft";
import { supabase } from "@/integrations/supabase/client";
import { useSuspenseQuery, useQuery } from "@tanstack/react-query";
import { settingsOptions } from "@/lib/platform-settings";
import { marketOptions, useMarketProducts } from "@/lib/market";
import { Button } from "@/components/ui/button";
import { BadgeCheck, Star, Wrench, Truck, MessageCircle } from "lucide-react";
import { whatsappHref } from "@/lib/contact";
import { useStore } from "@/lib/store";
import { isValidOem } from "@/lib/oem";
import { absoluteUrl, productJsonLd } from "@/lib/product-seo";
import { SITE_URL } from "@/lib/site";
import { vendorOf, mad } from "@/lib/data";
import { otherOffers } from "@/lib/price-compare";
import { loadFitments } from "@/lib/part-fitment";
import { fitmentLabel } from "@/components/FitmentFields";
import { FitBadge, ConditionTag, ProductCard, VerifiedBadge } from "@/components/Shell";

export const Route = createFileRoute("/product/$id")({
  loader: async ({ params, context }) => { const live = await context.queryClient.ensureQueryData(marketOptions); const p = live.find(x => x.id === params.id); if (!p) throw notFound(); return p; },
  errorComponent: () => <p role="alert" className="p-6">Pièce indisponible. Réessayez plus tard.</p>,
  notFoundComponent: () => <p className="p-6">Pièce introuvable.</p>,
  head: ({ loaderData }) => ({ meta: loaderData ? [
    { title: `${loaderData.name.fr} ${loaderData.brand} — Garagi` },
    { name: "description", content: `${loaderData.name.fr} ${loaderData.brand}${isValidOem(loaderData.oem) ? `, OEM ${loaderData.oem}` : ""}. Livraison partout au Maroc.` },
    { property: "og:title", content: `${loaderData.name.fr} — Garagi` },
    { property: "og:description", content: `${isValidOem(loaderData.oem) ? `OEM ${loaderData.oem} · ` : ""}${loaderData.price} MAD` },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
    ...(!loaderData.image.startsWith("data:") ? [
      { property: "og:image", content: absoluteUrl(loaderData.image) },
      { name: "twitter:image", content: absoluteUrl(loaderData.image) },
    ] : []),
  ] : [
    { title: "Pièce introuvable — Garagi" },
    { name: "description", content: "Cette pièce n’est plus disponible sur Garagi." },
    { property: "og:title", content: "Pièce introuvable — Garagi" },
    { property: "og:description", content: "Retrouvez les pièces auto et moto disponibles sur Garagi." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ],
    links: loaderData ? [{ rel: "canonical", href: `${SITE_URL}/product/${loaderData.id}` }] : [],
    scripts: loaderData ? [{ type: "application/ld+json", children: productJsonLd(loaderData) }] : [],
  }),
  component: ProductPage,
});

function ProductPage() {
  const { id } = Route.useParams();
  const { data } = useSuspenseQuery(marketOptions);
  const p = data.find(x => x.id === id);
  const { products } = useMarketProducts();
  const { lang, t, addToCart, vehicle } = useStore();
  const [zoom, setZoom] = useState(false);
  const [pos, setPos] = useState("50% 50%");
  const [active, setActive] = useState(0);
  // The full gallery is heavy, so it is loaded only for the product being viewed.
  const extra = useQuery({ queryKey: ["product-gallery", id], enabled: Boolean(p?.vendor), queryFn: async () => {
    const { data: row } = await supabase.from("products").select("specs").eq("id", id).maybeSingle();
    return galleryFromSpecs(row?.specs);
  } });
  const fitments = useQuery({ queryKey: ["product-fitments", id], enabled: Boolean(p?.vendor), queryFn: () => loadFitments(id), retry: false });
  const score = useQuery({ ...ratingOptions(p?.vendorId ?? ""), enabled: Boolean(p?.vendor) });
  const viewed = p?.vendor ? id : "";
  useEffect(() => { if (viewed) logOnce("log_product_view", viewed); }, [viewed]);
  if (!p) return <p>Pièce introuvable.</p>;
  const confirmedFits = fitments.data ?? [];
  const checked = confirmedFits.length ? { ...p, verifiedFitments: confirmedFits } : p;
  const v = vendorOf(p);
  const gallery = extra.data?.length ? extra.data : p.images?.length ? p.images : [p.image];
  const specs = Object.fromEntries(Object.entries(p.specs ?? {}).filter(([k]) => !["gallery","description","phone","whatsapp","source_url","source","review","warranty"].includes(k)));
  const rawSpecs = (p.specs ?? {}) as Record<string, unknown>;
  const sellerPhone = v.phone || (typeof rawSpecs["phone"] === "string" ? rawSpecs["phone"] : "");
  const sellerWhatsapp = typeof rawSpecs["whatsapp"] === "string" ? rawSpecs["whatsapp"] : "";
  const warranty = warrantyLabel(rawSpecs["warranty"], lang === "ar");
  const description = typeof rawSpecs["description"] === "string" ? rawSpecs["description"] : "";
  const sellerWhatsappHref = whatsappHref(v.whatsapp || sellerWhatsapp || sellerPhone, `${lang === "ar" ? "السلام، بغيت نسول على" : "Bonjour, je souhaite des informations sur"} : ${p.name[lang]} ${isValidOem(p.oem) ? `(OEM ${p.oem}) ` : ""}${typeof window !== "undefined" ? window.location.href : ""}`);
  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <div className="grid gap-8 md:grid-cols-2">
        <div>
        <div className="aspect-square cursor-zoom-in overflow-hidden rounded-2xl border bg-card"
          onMouseEnter={() => setZoom(true)} onMouseLeave={() => setZoom(false)}
          onMouseMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setPos(`${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`); }}>
          <img src={gallery[active] ?? p.image} alt={p.name[lang]} className="size-full object-contain transition-transform duration-200" style={{ transform: zoom ? "scale(2)" : "none", transformOrigin: pos }} />
        </div>
        {gallery.length > 1 && <div className="mt-3 grid grid-cols-4 gap-2">{gallery.map((src, i) => <button key={i} type="button" aria-label={`Photo ${i + 1}`} onClick={() => setActive(i)} className={`aspect-square overflow-hidden rounded-lg border-2 bg-card ${i === active ? "border-primary" : "border-transparent"}`}><img src={src} alt="" className="size-full object-cover" /></button>)}</div>}
        {description && <div className="mt-5 rounded-xl border bg-card p-4"><h2 className="font-display font-bold">{lang === "ar" ? "وصف القطعة" : "Description"}</h2><p className="mt-2 whitespace-pre-line text-sm leading-relaxed">{description}</p></div>}
        </div>
        <div>
          <div className="flex items-center gap-2"><ConditionTag c={p.condition} verified={v.verified} /><span className="text-sm font-semibold text-muted-foreground">{p.brand}</span></div>
          <h1 className="font-display mt-2 text-2xl font-extrabold">{p.name[lang]}</h1>
          <FavoriteButton id={p.id} withLabel />
          {warranty && <p className="mt-2 text-sm font-semibold text-primary">{warranty}</p>}
          {isValidOem(p.oem) && <p className="mt-1 font-mono text-sm text-muted-foreground">OEM: {p.oem}</p>}
          <div className="mt-3">{vehicle ? <FitBadge p={checked} /> : <a href="#top" onClick={() => window.scrollTo(0, 0)} className="text-sm font-semibold text-primary underline">{t("checkFit")} — {t("selectVehicle")}</a>}</div>
          <div className="mt-4 flex items-baseline gap-3"><span className="text-3xl font-extrabold">{mad(p.price)}</span>{p.oldPrice && <span className="text-muted-foreground line-through">{mad(p.oldPrice)}</span>}</div>
          {p.stock > 0 ? <p className="mt-1 text-sm text-success">{t("stock")}: {p.stock}</p>
            : <p className="mt-2 inline-block rounded-full bg-destructive px-3 py-1 text-sm font-bold text-destructive-foreground">{lang === "ar" ? "غير متوفر — نفدت الكمية" : "Indisponible — stock épuisé"}</p>}
          {sellerWhatsappHref && <Button asChild size="lg" className="mt-4 h-12 w-full bg-green-600 text-base font-bold text-white hover:bg-green-700"><a href={sellerWhatsappHref} target="_blank" rel="noreferrer"><MessageCircle />{lang === "ar" ? "تواصل مع البائع عبر واتساب" : "Contacter le vendeur sur WhatsApp"}</a></Button>}
          <Button disabled={p.stock < 1} onClick={() => addToCart(p.id)} className="mt-2 w-full bg-accent text-accent-foreground">{t("addCart")}</Button>
          {sellerPhone && <Button asChild variant="outline" className="mt-2 w-full"><a href={`tel:${sellerPhone}`}>{lang === "ar" ? "اتصل بالبائع" : "Appeler le vendeur"} · <span dir="ltr">{sellerPhone}</span></a></Button>}
          <WhatsAppButton name={p.name.fr} oem={p.oem} />
          <ShareBar path={`/product/${p.id}`} text={`${p.name[lang]} — ${mad(p.price)} — ${v.name}`} photo={p.image === noPhoto ? undefined : gallery[active] ?? p.image} title={lang === "ar" ? "شارك هذه القطعة" : "Partager cette pièce"} className="mt-4 rounded-xl border bg-card p-3" />
          <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
            <div className="flex items-center gap-2 rounded-lg bg-secondary p-2"><Truck className="size-4 text-primary" />{t("cod")}</div>
            <div className="flex items-center gap-2 rounded-lg bg-secondary p-2"><Wrench className="size-4 text-primary" />{t("install")}</div>
          </div>
          <div className="mt-5 rounded-xl border bg-card p-4">
            <div className="text-xs text-muted-foreground">{t("soldBy")}</div>
            <div className="flex items-center gap-2 font-semibold"><Link to="/store/$id" params={{ id: v.id }} className="underline-offset-2 hover:underline">{v.name}</Link>{v.verified && <VerifiedBadge ar={lang === "ar"} />}</div>
            {v.verified && v.verifiedAt && <div className="mt-2 rounded-lg bg-primary/5 p-2 text-xs"><p className="font-semibold text-primary">{lang === "ar" ? "وثائق التاجر تراجعات من طرف كراجي" : "Documents contrôlés par Garagi"}</p><p className="mt-0.5 text-muted-foreground">{lang === "ar" ? "موثق منذ" : "vérifié le"} {new Date(v.verifiedAt).toLocaleDateString(lang === "ar" ? "ar-MA" : "fr-MA")}</p></div>}
            <div className="mt-1 flex items-center gap-1 text-sm">{Boolean(score.data?.reviews) && <><Star className="size-4 fill-accent text-accent" />{score.data!.rating} · {score.data!.reviews} avis · </>}{v.city}</div>
          </div>
          <h2 className="mt-5 font-semibold">{t("specs")}</h2>
          <table className="mt-2 w-full text-sm"><tbody>
            {Object.entries({ ...(isValidOem(p.oem) ? { OEM: p.oem } : {}), Marque: p.brand, ...specs }).map(([k, val]) => <tr key={k} className="border-b"><td className="py-1.5 text-muted-foreground">{k}</td><td className="py-1.5 font-medium">{val}</td></tr>)}
            {confirmedFits.length > 0 && <tr className="border-b"><td className="py-1.5 text-muted-foreground">{lang === "ar" ? "حسب البائع" : "Selon le vendeur"}</td><td className="py-1.5 font-medium">{confirmedFits.map((f, i) => <p key={i} dir="ltr">{fitmentLabel(f)}</p>)}</td></tr>}
            <tr><td className="py-1.5 text-muted-foreground">{t("compatibility")}</td><td className="py-1.5 font-medium">{p.fits.includes("*") ? t("fitUnknown") : <>{p.fits.map((f) => f.replace("|", " ")).join(", ")}<span className="mt-1 block text-xs text-muted-foreground">{t("modelListing")}</span></>}</td></tr>
          </tbody></table>
        </div>
      </div>
      {(() => {
        const offers = otherOffers(products, p).slice(0, 6);
        if (!offers.length) return null;
        return <section className="mt-10"><h2 className="font-display text-xl font-bold">{lang === "ar" ? "عروض أخرى لنفس القطعة" : "Autres offres pour cette pièce"}</h2>
          <div className="mt-3 divide-y rounded-xl border bg-card">{offers.map((o) => { const ov = vendorOf(o); return <Link key={o.id} to="/product/$id" params={{ id: o.id }} className="flex flex-wrap items-center justify-between gap-3 p-3 text-sm hover:bg-secondary"><span className="font-semibold">{ov.name}{ov.city ? ` · ${ov.city}` : ""}</span><ConditionTag c={o.condition} verified={ov.verified} /><strong className={o.price < p.price ? "text-green-700" : ""}>{mad(o.price)}</strong></Link>; })}</div></section>;
      })()}
      <h2 className="font-display mt-10 text-xl font-bold">+</h2>
      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">{products.filter((x) => x.category === p.category && x.id !== p.id).slice(0, 4).map((x) => <ProductCard key={x.id} p={x} />)}</div>
      <Link to="/catalog" className="mt-6 inline-block text-sm text-primary">← Catalogue</Link>
      {sellerWhatsappHref && <a href={sellerWhatsappHref} target="_blank" rel="noreferrer" aria-label={lang === "ar" ? "واتساب البائع" : "WhatsApp vendeur"} className="fixed bottom-24 start-4 z-30 grid size-14 place-items-center rounded-full bg-green-600 text-white shadow-lg md:hidden"><MessageCircle className="size-7" /></a>}
    </div>
  );
}

function WhatsAppButton({ name, oem }: { name: string; oem: string }) {
  const { data } = useQuery(settingsOptions); const { vehicle, lang } = useStore();
  if (!data?.whatsapp.enabled || !data.whatsapp.number) return null;
  const car = vehicle ? ` — ${vehicle.make} ${vehicle.model} ${vehicle.year} ${vehicle.engine}` : "";
  const text = `Bonjour, je veux commander : ${name} (OEM ${oem})${car}. ${typeof window !== "undefined" ? window.location.href : ""}`;
  return <Button asChild variant="outline" className="mt-2 w-full"><a href={`https://wa.me/${data.whatsapp.number}?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer">{lang === "ar" ? "اطلب عبر واتساب" : "Commander via WhatsApp"}</a></Button>;
}

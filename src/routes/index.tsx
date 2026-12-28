import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Cog, Disc, Zap, Wrench, Sparkles, Bike, ShieldCheck, Truck, Banknote, Car, ArrowUpRight, LogIn, UserPlus, User } from "lucide-react";
import carPhoto from "@/assets/garagi-car-unbranded.jpg";
import motoPhoto from "@/assets/garagi-motorcycle.jpg";
import { Button } from "@/components/ui/button";
import { useStore } from "@/lib/store";
import { SITE_URL } from "@/lib/site";
import { useAuth } from "@/hooks/use-auth";
import { CATEGORIES } from "@/lib/data";
import { ProductCard } from "@/components/Shell";
import { useMarketProducts } from "@/lib/market";
import { RequestsStrip } from "@/components/RequestsStrip";
import { RentalRoad } from "@/components/RentalRoad";
import { SpreadTheWord } from "@/components/SpreadTheWord";
import { MarketCounters } from "@/components/MarketCounters";
import { FeaturedStores } from "@/components/FeaturedStores";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Garagi · كراجي — Pièces auto & moto au Maroc" },
      { name: "description", content: "Marketplace multi-vendeurs de pièces auto et moto au Maroc : neuf d'origine, adaptable et occasion. Paiement à la livraison." },
      { property: "og:title", content: "Garagi · كراجي — Pièces auto & moto au Maroc" },
      { property: "og:description", content: "Trouvez la pièce compatible avec votre véhicule, livrée partout au Maroc." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:url", content: `${SITE_URL}/` },
      { property: "og:image", content: `${SITE_URL}/og-cover.jpg` },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { name: "twitter:image", content: `${SITE_URL}/og-cover.jpg` },
    ],
  }),
  // تم إزالة الـ loader المعلق هنا لضمان استقرار الواجهة وثباتها عند الـ Refresh
  component: Home,
});

const ICONS = { Cog, Disc, Zap, Wrench, Sparkles, Bike };
const BRANDS = ["Bosch", "Valeo", "Michelin", "NGK", "Brembo", "Gates", "Monroe", "Mann-Filter"];

function Home() {
  const { t, lang, vehicleType, setVehicleType } = useStore();
  const { products } = useMarketProducts();
  const [shown, setShown] = useState(12);
  const { user } = useAuth();
  
  return (
    <div>
      <section className="relative isolate overflow-hidden bg-foreground">
        <img key={vehicleType} src={vehicleType === 'car' ? carPhoto : motoPhoto} alt={vehicleType === 'car' ? 'Voiture dans un garage marocain' : 'Motos dans un atelier marocain'} fetchPriority="high" width={1774} height={887} className="garagi-scene absolute inset-0 h-full w-full object-cover" />
        <div className="garagi-shade absolute inset-0" />
        <div className="relative mx-auto flex min-h-[290px] max-w-7xl flex-col justify-center px-5 py-6 text-background sm:min-h-[430px] sm:px-8 sm:py-10">
          <p className="mb-3 text-xs font-bold uppercase text-accent">Auto & Moto · Maroc</p>
          <h1 className="font-display text-4xl font-extrabold sm:text-6xl">Garagi <span className="block text-2xl sm:text-3xl text-accent">كراجي</span></h1>
          <p className="mt-3 max-w-xl font-display text-xl font-extrabold leading-snug sm:text-3xl">{lang === 'ar' ? 'انضم إلى سوق المغرب لقطع الغيار الجديدة والمستعملة' : 'Rejoignez le marché marocain des pièces neuves et d’occasion'}</p>
          <div className="mt-4 flex flex-wrap gap-3">
            {user ? <Button asChild size="lg" className="h-12 bg-accent px-7 text-base font-extrabold text-accent-foreground shadow-lg hover:bg-accent/90"><Link to="/account"><User className="size-5" />{lang === 'ar' ? 'حسابي' : 'Mon compte'}</Link></Button> : <>
              <Button asChild size="lg" className="h-12 bg-accent px-7 text-base font-extrabold text-accent-foreground shadow-lg hover:bg-accent/90"><Link to="/auth"><LogIn className="size-5" />{lang === 'ar' ? 'الدخول' : 'Connexion'}</Link></Button>
              <Button asChild size="lg" variant="outline" className="h-12 border-2 bg-background px-7 text-base font-extrabold text-foreground shadow-lg"><Link to="/auth" search={{ mode: 'signup' }}><UserPlus className="size-5" />{lang === 'ar' ? 'التسجيل' : 'Inscription'}</Link></Button>
            </>}
          </div>
          <div className="mt-4 flex w-fit gap-2 sm:mt-6" role="group" aria-label={lang === 'ar' ? 'نوع المركبة' : 'Type de véhicule'}>
            <Button size="lg" variant={vehicleType === 'car' ? 'default' : 'outline'} className={vehicleType === 'car' ? 'bg-accent text-accent-foreground' : 'bg-background text-foreground'} onClick={() => setVehicleType('car')} aria-pressed={vehicleType === 'car'}><Car />{lang === 'ar' ? 'سيارات' : 'Voitures'}</Button>
            <Button size="lg" variant={vehicleType === 'moto' ? 'default' : 'outline'} className={vehicleType === 'moto' ? 'bg-accent text-accent-foreground' : 'bg-background text-foreground'} onClick={() => setVehicleType('moto')} aria-pressed={vehicleType === 'moto'}><Bike />{lang === 'ar' ? 'دراجات نارية' : 'Motos'}</Button>
          </div>
          <Button asChild variant="link" className="mt-4 w-fit p-0 text-background"><Link to="/catalog" search={{ cat: vehicleType === 'moto' ? 'moto' : undefined }}>{t('findParts')}<ArrowUpRight /></Link></Button>
        </div>
      </section>
      
      <div className="mx-auto max-w-7xl px-4">
        <div className="grid grid-cols-3 gap-2 border-b py-4 text-xs sm:text-sm">
          {[{ I: Banknote, l: t("cod") }, { I: Truck, l: "24-72h" }, { I: ShieldCheck, l: t("verified") }].map(({ I, l }) => (
            <div key={l} className="flex flex-col items-center justify-center gap-1 p-1 text-center font-semibold sm:flex-row sm:gap-2 sm:p-2"><I className="size-7 shrink-0 text-primary sm:size-5" />{l}</div>
          ))}
        </div>

        <RequestsStrip />

        <Link to="/import" className="mt-6 flex items-center justify-between gap-3 rounded-xl bg-primary p-4 font-bold text-primary-foreground">
          <span className="flex items-center gap-2"><Truck className="size-5" />{lang === 'ar' ? 'القطعة غير متوفرة؟ اطلبها من الخارج' : 'Pièce introuvable ? Commandez-la de l’étranger'}</span>
          <ArrowUpRight className="size-5 shrink-0" />
        </Link>

        <FeaturedStores />

        <MarketCounters />

        <h2 className="font-display mt-8 text-xl font-bold">{t("categories")}</h2>
        <div className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-6">
          {CATEGORIES.map((c) => { const I = ICONS[c.icon]; return (
            <Link key={c.id} to="/catalog" search={{ cat: c.id }} className="flex flex-col items-center gap-2 rounded-xl border bg-card p-3 text-center text-sm sm:p-4 font-semibold transition hover:border-primary hover:shadow">
              <span className="grid size-14 place-items-center rounded-full bg-secondary sm:size-12"><I className="size-8 sm:size-6 text-primary" /></span>{c[lang]}
            </Link>); })}
        </div>

        <div className="mt-8 grid gap-3 sm:grid-cols-3">
          {(["oem", "adaptable", "used"] as const).map((c) => (
            <Link key={c} to="/catalog" search={{ cond: c }} className={`rounded-xl p-5 font-display text-lg font-bold ${c === "oem" ? "bg-primary text-primary-foreground" : c === "used" ? "bg-foreground text-background" : "bg-accent text-accent-foreground"}`}>
              {c === "used" ? `${t("lasCasse")} · ` : ""}{t(c)} →
            </Link>
          ))}
        </div>

        {(() => { const sales = products.filter(p => p.oldPrice && p.oldPrice > p.price).sort((a, b) => (1 - a.price / a.oldPrice!) < (1 - b.price / b.oldPrice!) ? 1 : -1); const best = sales[0] ? Math.round((1 - sales[0].price / sales[0].oldPrice!) * 100) : 0; return sales.length > 0 && (
          <section className="mt-8 rounded-2xl bg-primary p-4 text-primary-foreground sm:p-6">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div><p className="text-xs font-bold uppercase opacity-80">Promotions · تخفيضات</p><h2 className="font-display text-2xl font-extrabold">{lang === 'ar' ? 'كتالوج التخفيضات' : 'Catalogue des remises'}</h2></div>
              <span className="rounded-full bg-accent px-3 py-1 font-display text-sm font-extrabold text-accent-foreground">{lang === 'ar' ? `حتى -${best}%` : `Jusqu'à -${best}%`}</span>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 text-foreground sm:grid-cols-4 lg:grid-cols-6">{sales.slice(0, 12).map(p => <ProductCard key={p.id} p={p} />)}</div>
          </section>); })()}

        <h2 className="font-display mt-8 text-xl font-bold">{t("deals")}</h2>
        {(() => { const deals = products.filter(p => (p.vehicleType ?? (p.category === 'moto' ? 'moto' : 'car')) === vehicleType); return <>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">{deals.slice(0, shown).map((p) => <ProductCard key={p.id} p={p} />)}</div>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            {deals.length > shown && <Button variant="outline" onClick={() => setShown(n => n + 12)}>{lang === 'ar' ? `عرض المزيد (${deals.length - shown})` : `Voir plus (${deals.length - shown})`}</Button>}
            <Button asChild><Link to="/catalog" search={{ cat: vehicleType === 'moto' ? 'moto' : undefined }}>{lang === 'ar' ? 'كل الكتالوج' : 'Tout le catalogue'}<ArrowUpRight /></Link></Button>
          </div></>; })()}

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          {BRANDS.map((b) => <Link key={b} to="/catalog" search={{ q: b }} className="rounded-full border bg-card px-5 py-2 font-display font-bold text-muted-foreground hover:text-primary">{b}</Link>)}
        </div>

        <SpreadTheWord />

        <RentalRoad />
      </div>
    </div>
  );
}

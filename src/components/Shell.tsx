import { useRole } from "@/hooks/use-role";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { decodeVin } from "@/lib/vin";
import { useServerFn } from "@tanstack/react-start";
import { lookupVehicleVin } from "@/lib/vin-lookup.functions";
import { Camera, Car, Search, ShoppingCart, User, Store, X, CheckCircle2, XCircle, Star, BadgeCheck, CircleHelp, ShieldCheck, ChevronDown, Facebook, Instagram, Youtube, Music2, Wrench, Megaphone, Globe, PackageSearch, Heart, Info, CircleHelp as Question, BookOpen, Banknote, Bike, Truck, LogOut } from "lucide-react";
import { settingsOptions, SOCIAL_NETWORKS } from "@/lib/platform-settings";
import { Button } from "@/components/ui/button";
import { useStore } from "@/lib/store";
import { LEGAL_LINKS } from "@/lib/legal";
import { isValidOem } from "@/lib/oem";
import { thumbUrl } from "@/lib/thumbs";
import { CATALOG, YEARS, fitsVehicle, isValidVehicle, mad, vendorOf, type Product } from "@/lib/data";
import { VEHICLE_CATALOG } from "@/lib/vehicles";
import logoUrl from "@/assets/garagi-official-logo.jpg";
import markUrl from "@/assets/garagi-mark.png";
import { AppInstall } from "@/components/AppInstall";
import { VehiclePhoto } from "@/components/VehiclePhoto";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ShareBar, ShareIcon } from "@/components/ShareBar";
import { FavoriteButton } from "@/components/FavoriteButton";
const logo = logoUrl;
const mark = markUrl;

export function Header() {
  const { t, lang, setLang, cart } = useStore();
  const [q, setQ] = useState("");
  const nav = useNavigate();
  const { user, showSeller, isAdmin } = useRole();
  const queryClient = useQueryClient();
  const count = cart.reduce((s, c) => s + c.qty, 0);
  return (
    // Phones: only the bar with the search stays on screen; the vehicle form scrolls away.
    <header className="contents text-primary-foreground md:sticky md:top-0 md:z-40 md:block md:shadow-md">
      <div className="sticky top-0 z-40 bg-primary pt-[env(safe-area-inset-top)] shadow-md md:static md:shadow-none">
      <div className="mx-auto flex max-w-7xl items-center gap-x-1 px-2 py-2 md:flex-nowrap md:gap-3 md:px-4 md:py-3">
        <Link to="/" className="flex shrink-0 items-center gap-2 font-display text-xl font-extrabold"><span className="block size-10 shrink-0 overflow-hidden md:size-11 rounded-lg bg-white p-1"><img src={mark} alt="Garagi" className="size-full object-contain" /></span><span className="hidden leading-tight md:block">Garagi<span className="block text-sm font-bold text-primary-foreground">كراجي</span></span></Link>
        <form className="flex min-w-0 flex-1 items-center rounded-lg bg-background text-foreground" onSubmit={(e) => { e.preventDefault(); nav({ to: "/catalog", search: { q } }); }}>
          <Search className="mx-3 hidden size-4 text-muted-foreground md:block" />
          <input aria-label={t("search")} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("search")} className="w-full min-w-0 bg-transparent py-2.5 ps-3 text-sm outline-none md:ps-0" />
          <Link to="/catalog" aria-label={lang === "ar" ? "البحث بصورة القطعة" : "Chercher par photo"} title={lang === "ar" ? "البحث بصورة القطعة" : "Chercher par photo"} className="grid size-10 shrink-0 place-content-center text-primary"><Camera className="size-5" /></Link>
          <Button type="submit" size="icon" aria-label={t("search")} className="rounded-s-none bg-accent text-accent-foreground"><Search /></Button>
        </form>
        <Button variant="ghost" size="sm" onClick={() => setLang(lang === "fr" ? "ar" : "fr")} className="min-w-9 px-2 text-sm md:text-xs">{lang === "fr" ? "عربي" : "FR"}</Button>
        <ThemeToggle ar={lang === "ar"} />
        <Button asChild variant="ghost" size="icon" className="hidden md:inline-flex"><Link to={user ? "/account" : "/auth"} title={user ? t("account") : lang === "ar" ? "الدخول" : "Connexion"} aria-label={user ? t("account") : lang === "ar" ? "الدخول" : "Connexion"}><User className="size-5" /></Link></Button>
        {showSeller && <Button asChild variant="ghost" size="icon" className="hidden md:inline-flex"><Link to="/vendor" title={t("vendor")} aria-label={t("vendor")}><Store className="size-5" /></Link></Button>}
        {isAdmin && <Button asChild variant="ghost" size="icon"><Link to="/admin" title={lang === "ar" ? "الإدارة" : "Administration"} aria-label={lang === "ar" ? "الإدارة" : "Administration"}><ShieldCheck className="size-5" /></Link></Button>}
        {user && <Button variant="ghost" size="sm" className="px-2" aria-label={lang === "ar" ? "خروج" : "Sortir"} onClick={async () => { await queryClient.cancelQueries(); queryClient.clear(); await supabase.auth.signOut(); await nav({ to: "/auth", replace: true }); }}><LogOut className="size-5 md:hidden" /><span className="hidden md:inline">{lang === "ar" ? "خروج" : "Sortir"}</span></Button>}
        <Link to="/cart" className="relative hidden md:block" aria-label={t("cart")}>
          <ShoppingCart className="size-5" />
          {count > 0 && <span className="absolute -end-2 -top-2 rounded-full bg-accent px-1.5 text-[10px] font-bold text-accent-foreground">{count}</span>}
        </Link>
      </div>
      </div>
      <FitmentBar />
    </header>
  );
}

export function FitmentBar() {
  const { t, lang, vehicle, setVehicle, vehicleType } = useStore();
  const catalog = VEHICLE_CATALOG[vehicleType];
  const { user } = useAuth();
  const lookup = useServerFn(lookupVehicleVin);
  const vinLookup = useMutation({ mutationFn: lookup });
  const [open, setOpen] = useState(false);
  const [vin, setVin] = useState("");
  const [vinMessage, setVinMessage] = useState("");
  const [year, setYear] = useState<number | "">("");
  const [make, setMake] = useState("");
  const [model, setModel] = useState("");
  const [engine, setEngine] = useState("");
  const nav = useNavigate();
  const onParts = useRouterState({ select: (state) => state.location.pathname === "/parts" });
  const sel = "rounded-md bg-background px-2 py-2 text-sm text-foreground disabled:opacity-50";
  if (vehicle)
    return (
      <div className="bg-secondary text-secondary-foreground">
        <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-2 text-sm">
          <span className="block w-20 shrink-0"><VehiclePhoto make={vehicle.make} model={vehicle.model} year={vehicle.year} ar={lang === "ar"} className="h-12" credit={false} /></span>
          <span className="font-semibold">{t("myVehicle")}:</span>
          <span>{vehicle.year} {vehicle.make} {vehicle.model} · {vehicle.engine}</span>
          <button onClick={() => { setVehicle(null); if (onParts) nav({ to: "/parts", search: {} }); }} className="ms-auto flex min-h-11 shrink-0 items-center gap-1 px-2 text-sm font-semibold text-primary md:min-h-0 md:px-0 md:text-xs"><X className="size-4 md:size-3" />{t("change")}</button>
        </div>
      </div>
    );
  return (
    <div className="bg-secondary text-secondary-foreground">
      <button type="button" aria-expanded={open} aria-controls="vehicle-search" onClick={() => setOpen(o => !o)} className="flex min-h-12 w-full items-center gap-2 px-4 text-sm font-bold md:hidden">
        <Car className="size-6 text-primary" />{lang === "ar" ? "اختر سيارتك أو دراجتك" : "Choisir mon véhicule"}<ChevronDown className={`ms-auto size-6 transition ${open ? "rotate-180" : ""}`} />
      </button>
      <div id="vehicle-search" className={open ? "block" : "hidden md:block"}>
      <form className="mx-auto flex max-w-7xl flex-wrap items-center gap-2 px-4 pt-2 text-secondary-foreground" onSubmit={async e => {
        e.preventDefault();
        const result = decodeVin(vin);
        if (!result.ok) { setVinMessage(lang === "ar" ? "رقم الهيكل خاصو 17 حرف ورقم، بلا I أو O أو Q." : "VIN : 17 caractères, sans I, O ou Q."); return; }
        setYear(result.year ?? ""); setMake(result.make ?? ""); setModel(""); setEngine("");
        const manual = lang === "ar" ? "اقتراح فقط؛ أكد السنة واختر الموديل والمحرك. التعرف على السيارة لا يؤكد توافق القطعة." : "Suggestion : confirmez l’année, le modèle et le moteur. Identifier le véhicule ne confirme pas la compatibilité.";
        setVinMessage(`${result.make ?? "?"} · ${result.year ?? "?"} — ${manual}`);
        if (!user) { setVinMessage(`${manual} ${lang === "ar" ? "سجّل الدخول للاستعلام الخارجي عن الشاسيه." : "Connectez-vous pour interroger le service VIN."}`); return; }
        try {
          const decoded = await vinLookup.mutateAsync({ data: { vin: result.vin } });
          if (!decoded.vehicle) { setVinMessage(`${lang === "ar" ? "المعلومات غير كافية لدى الخدمة؛ اختر السيارة يدوياً." : "Données insuffisantes : sélectionnez le véhicule manuellement."} ${manual}`); return; }
          const v = decoded.vehicle;
          const matchedMake = Object.keys(catalog).find(key => key.toLowerCase() === v.make.toLowerCase());
          const matchedModel = matchedMake ? Object.keys(catalog[matchedMake] ?? {}).find(key => key.toLowerCase() === v.model.toLowerCase()) : undefined;
          setYear(v.year && YEARS.includes(v.year) ? v.year : "");
          setMake(matchedMake ?? ""); setModel(matchedModel ?? ""); setEngine("");
          const source = decoded.source === "cache" ? (lang === "ar" ? "نتيجة محفوظة" : "Résultat enregistré") : "NHTSA";
          setVinMessage(`${source} · ${[v.make, v.model, v.year, v.engine].filter(Boolean).join(" · ")} — ${manual}`);
        } catch { setVinMessage(manual); }
      }}>
        <input aria-label="VIN" placeholder={lang === "ar" ? "رقم الهيكل VIN" : "N° de châssis VIN"} value={vin} onChange={e => setVin(e.target.value)} className="min-w-0 flex-1 rounded-md bg-background px-3 py-2 text-sm text-foreground" /><Button type="submit" variant="outline" disabled={vinLookup.isPending}>{vinLookup.isPending ? (lang === "ar" ? "جارٍ البحث…" : "Recherche…") : (lang === "ar" ? "بحث VIN" : "Rechercher VIN")}</Button>
        {vinMessage && <p role="status" className="w-full text-xs">{vinMessage}</p>}
      </form>
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-2 px-4 py-2 sm:grid-cols-5">
        <select aria-label={t("year")} className={sel} value={year} onChange={(e) => { setYear(e.target.value ? Number(e.target.value) : ""); setMake(""); setModel(""); setEngine(""); }}><option value="">{t("year")}</option>{YEARS.map((y) => <option key={y}>{y}</option>)}</select>
        <select aria-label={t("make")} className={sel} disabled={!year} value={make} onChange={(e) => { setMake(e.target.value); setModel(""); setEngine(""); }}><option value="">{t("make")}</option>{Object.keys(catalog).map((m) => <option key={m}>{m}</option>)}</select>
        <select aria-label={t("model")} className={sel} disabled={!make} value={model} onChange={(e) => { setModel(e.target.value); setEngine(""); }}><option value="">{t("model")}</option>{Object.keys(catalog[make] ?? {}).map((m) => <option key={m}>{m}</option>)}</select>
        <select aria-label={t("engine")} className={sel} disabled={!model} value={engine} onChange={(e) => setEngine(e.target.value)}><option value="">{t("engine")}</option>{(catalog[make]?.[model] ?? []).map((m) => <option key={m}>{m}</option>)}</select>
        <Button disabled={!isValidVehicle({ year: Number(year), make, model, engine })} onClick={() => { const next = { year: Number(year), make, model, engine }; if (!isValidVehicle(next)) return; setVehicle(next); nav({ to: "/parts", search: { year: next.year, make, model, engine } }); }} className="col-span-2 bg-accent text-accent-foreground sm:col-span-1">{t("findParts")}</Button>
      </div>
      {make && model && <div className="mx-auto max-w-xs px-4 pb-3"><VehiclePhoto key={`${make}|${model}|${year}`} make={make} model={model} year={Number(year) || undefined} ar={lang === "ar"} className="h-32" /></div>}
      </div>
    </div>
  );
}

export function FitBadge({ p }: { p: Product }) {
  const { vehicle, t } = useStore();
  const f = fitsVehicle(p, vehicle);
  if (!vehicle) return null;
  if (f === null) return <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground"><CircleHelp className="size-3" />{t("fitUnknown")}</span>;
  return f ? (
    <span className="inline-flex items-center gap-1 rounded-full bg-success/15 px-2 py-0.5 text-[11px] font-semibold text-success"><CheckCircle2 className="size-3" />{t("fits")}</span>
  ) : (
    <span className="inline-flex items-center gap-1 rounded-full bg-destructive/15 px-2 py-0.5 text-[11px] font-semibold text-destructive"><XCircle className="size-3" />{t("notFits")}</span>
  );
}

// "Verified used" is only claimed when the seller's store has been verified.
export function ConditionTag({ c, verified }: { c: Product["condition"]; verified?: boolean }) {
  const { t, lang } = useStore();
  const label = c === "used" && verified ? (lang === "ar" ? "مستعمل موثوق" : "Occasion vérifiée") : t(c);
  const cls = c === "oem" ? "bg-primary text-primary-foreground" : c === "used" ? "bg-slate-900 text-white" : "bg-accent text-accent-foreground";
  return <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${cls}`}>{label}</span>;
}

export function ProductCard({ p }: { p: Product }) {
  const { lang, addToCart } = useStore();
  const v = vendorOf(p);
  const off = p.oldPrice ? Math.round((1 - p.price / p.oldPrice) * 100) : 0;
  return (
    <div className="group flex flex-col overflow-hidden rounded-xl border bg-card transition hover:shadow-lg">
      <div className="relative">
      <Link to="/product/$id" params={{ id: p.id }} className="relative block aspect-[4/3] overflow-hidden bg-muted sm:aspect-square">
        <img src={thumbUrl(p.image)} alt={p.name[lang]} loading="lazy" decoding="async" width={360} height={360} onError={(e) => { if (e.currentTarget.getAttribute("src") !== p.image) e.currentTarget.src = p.image; }} className={`size-full object-cover transition group-hover:scale-105 ${p.stock < 1 ? "opacity-60 grayscale" : ""}`} />
        {p.stock < 1 && <span className="absolute inset-x-0 bottom-0 bg-destructive py-1 text-center text-xs font-bold text-destructive-foreground">{lang === "ar" ? "غير متوفر" : "Indisponible"}</span>}
        <div className="absolute start-2 top-2"><ConditionTag c={p.condition} verified={v.verified} /></div>
        {off > 0 && <span className="absolute end-2 top-2 rounded bg-destructive px-1.5 py-0.5 text-xs font-bold text-destructive-foreground">-{off}%</span>}
      </Link>
      <FavoriteButton id={p.id} className="absolute bottom-2 end-2 grid size-11 place-content-center rounded-full bg-card/90 shadow md:size-8" />
      <ShareIcon path={`/product/${p.id}`} text={`${p.name[lang]} — ${mad(p.price)}`} className="absolute bottom-2 start-2 grid size-11 place-content-center rounded-full bg-card/90 shadow md:size-8" />
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-2.5 sm:p-3">
        <div className="text-[11px] font-semibold uppercase text-muted-foreground">{p.brand}{isValidOem(p.oem) && ` · OEM ${p.oem}`}</div>
        <Link to="/product/$id" params={{ id: p.id }} className="line-clamp-2 text-sm font-medium">{p.name[lang]}</Link>
        <FitBadge p={p} />
        <div className="mt-auto flex items-baseline gap-2">
          <span className="text-lg font-extrabold">{mad(p.price)}</span>
          {p.oldPrice && <span className="text-xs text-muted-foreground line-through">{mad(p.oldPrice)}</span>}
        </div>
        <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
          {v.verified && <BadgeCheck className="size-4 fill-amber-400 text-amber-900" />}{v.name}{v.reviews > 0 && <> · <Star className="size-3 fill-accent text-accent" />{v.rating}</>}
        </div>
        <Button onClick={() => addToCart(p.id)} disabled={p.stock < 1} aria-label={`${lang === "ar" ? "أضف للسلة" : "Ajouter au panier"} ${p.name[lang]}`} className="mt-1 min-h-12 bg-accent text-base text-accent-foreground md:min-h-9 md:text-sm"><ShoppingCart />+</Button>
      </div>
    </div>
  );
}

export function Footer() {
  const { lang } = useStore();
  const { data } = useQuery(settingsOptions);
  const icons = { facebook: Facebook, instagram: Instagram, tiktok: Music2, youtube: Youtube };
  const social = SOCIAL_NETWORKS.filter((network) => data?.social[network.id]);
  const ar = lang === "ar";
  // The home page already has its own share block.
  const home = useRouterState({ select: (state) => state.location.pathname === "/" });
  const tiles = [
    { to: "/catalog", label: ar ? "كل القطع" : "Catalogue", icon: Wrench, color: "bg-primary" },
    { to: "/requests", search: {}, label: ar ? "اطلب قطعة" : "Demander", icon: Megaphone, color: "bg-rose-600" },
    { to: "/import", label: ar ? "من الخارج" : "Import", icon: Globe, color: "bg-sky-600" },
    { to: "/pieces", label: ar ? "حسب السيارة" : "Par modèle", icon: Car, color: "bg-indigo-600" },
    { to: "/track", search: {}, label: ar ? "تتبع طلبك" : "Suivi", icon: PackageSearch, color: "bg-emerald-600" },
    { to: "/favorites", label: ar ? "المفضلة" : "Favoris", icon: Heart, color: "bg-fuchsia-600" },
    { to: "/about", label: ar ? "من نحن" : "À propos", icon: Info, color: "bg-amber-600" },
    { to: "/faq", label: ar ? "أسئلة شائعة" : "FAQ", icon: Question, color: "bg-violet-600" },
    { to: "/guide", label: ar ? "دليل البائع" : "Guide vendeur", icon: BookOpen, color: "bg-orange-600" },
  ] as const;
  const promises = [
    { icon: Banknote, label: ar ? "الدفع عند الاستلام" : "Paiement à la livraison" },
    { icon: Car, label: ar ? "سيارات" : "Auto" },
    { icon: Bike, label: ar ? "دراجات" : "Moto" },
    { icon: Truck, label: ar ? "التوصيل داخل المغرب" : "Livraison au Maroc" },
  ];
  return (
    <footer className="mt-16 border-t-4 border-accent bg-card pb-20 text-center md:pb-0">
      <div className="mx-auto max-w-4xl px-4 py-10 text-sm text-muted-foreground">
        <img src={logo} alt="Garagi · كراجي" loading="lazy" className="web-only mx-auto h-24 w-auto rounded-lg bg-card object-contain" />
        <p className="mt-2 font-display text-base font-bold text-foreground">{ar ? "سوق قطع غيار السيارات والدراجات في المغرب" : "Le marché des pièces auto & moto au Maroc"}</p>
        <p className="mt-1">{ar ? "الدار البيضاء · الرباط · مراكش · فاس · طنجة · أكادير" : "Casablanca · Rabat · Marrakech · Fès · Tanger · Agadir"}</p>

        <nav aria-label={ar ? "روابط سريعة" : "Liens rapides"} className="mt-6 grid grid-cols-4 gap-2 sm:gap-3">
          {tiles.map(({ icon: Icon, label, color, ...link }) => (
            <Link key={label} {...link} className="group flex flex-col items-center gap-2 rounded-2xl border bg-background p-2 font-semibold sm:p-3 text-foreground transition hover:-translate-y-1 hover:shadow-lg">
              <span className={`grid size-12 place-items-center rounded-full text-white transition group-hover:scale-110 ${color}`}><Icon className="size-6" /></span>
              <span className="text-xs leading-tight">{label}</span>
            </Link>
          ))}
        </nav>

        <ul className="web-only mt-6 flex flex-wrap justify-center gap-2 text-xs font-semibold text-foreground">
          {promises.map(({ icon: Icon, label }) => <li key={label} className="flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1.5"><Icon className="size-4 text-primary" />{label}</li>)}
        </ul>

        {!home && <ShareBar path="/" text={ar ? "كراجي: قطع غيار السيارات والدراجات في المغرب، جديدة ومستعملة." : "Garagi : pièces auto et moto au Maroc, neuves et d’occasion."} title={ar ? "شارك الموقع" : "Partager le site"} className="mt-6 [&>div]:justify-center" />}

        <div className="[&_div]:justify-center"><AppInstall /></div>
        {social.length > 0 && <div className="mt-5"><p className="mb-2 font-semibold text-foreground">{ar ? "تابعنا على" : "Suivez-nous"}</p><div className="flex flex-wrap justify-center gap-3">{social.map((network) => { const Icon = icons[network.id]; return <Button key={network.id} asChild variant="outline" size="icon" className="size-11 rounded-full"><a href={data?.social[network.id]} target="_blank" rel="noreferrer" aria-label={network.label} title={network.label}><Icon className="size-5" /></a></Button>; })}</div></div>}

        <nav className="mt-6 flex flex-wrap justify-center gap-x-5 gap-y-2 border-t pt-5 font-semibold max-md:[&_a]:inline-flex max-md:[&_a]:min-h-11 max-md:[&_a]:items-center">
          {LEGAL_LINKS.map((l) => <Link key={l.page} to="/legal/$page" params={{ page: l.page }} className="underline">{l[lang]}</Link>)}
        </nav>
        <p className="mt-3 font-bold text-foreground">© 2026 كراجي · Garagi — {ar ? "جميع الحقوق محفوظة" : "Tous droits réservés"}</p>
        <p className="mx-auto mt-1 max-w-xl text-xs">{ar ? "يُمنع نسخ محتوى الموقع أو صوره أو تصميمه، أو سحب بياناته آلياً، دون إذن مكتوب." : "Toute copie du contenu, des photos ou du design, et toute extraction automatisée, sont interdites sans autorisation écrite."}</p>
      </div>
    </footer>
  );
}

export function VerifiedBadge({ ar, size = "md" }: { ar: boolean; size?: "sm" | "md" | "lg" }) {
  const cls = size === "lg" ? "px-4 py-2 text-base gap-2" : size === "sm" ? "px-2 py-0.5 text-[11px] gap-1" : "px-3 py-1 text-sm gap-1.5";
  const icon = size === "lg" ? "size-5" : size === "sm" ? "size-3" : "size-4";
  return <span className={`inline-flex shrink-0 items-center rounded-full border border-amber-500 bg-linear-to-r from-amber-300 via-yellow-400 to-amber-500 font-extrabold text-amber-950 shadow-md ${cls}`}><BadgeCheck className={icon} />{ar ? "متجر موثوق" : "Boutique vérifiée"}</span>;
}

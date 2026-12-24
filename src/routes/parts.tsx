import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown, ChevronLeft } from "lucide-react";
import { ProductCard } from "@/components/Shell";
import { Button } from "@/components/ui/button";
import { PRODUCTS, isValidVehicle, type Product, type Vehicle } from "@/lib/data";
import { fetchVehicleParts } from "@/lib/fitment.functions";
import { marketOptions, mapDbProduct, useMarketProducts, type DbProductRow } from "@/lib/market";
import { OTHER, POSITIONS, SECTIONS, sectionParts, treeItems, type TreeItem } from "@/lib/part-tree";
import { normalizeText } from "@/lib/catalog-search";
import { useStore } from "@/lib/store";
import { vehicleTypeOf } from "@/lib/vehicles";

type S = {
  year?: number | undefined;
  make?: string | undefined;
  model?: string | undefined;
  engine?: string | undefined;
  cat?: string | undefined;
  type?: string | undefined;
  pos?: string | undefined;
};
const text = (value: unknown) => (value === undefined || value === "" ? undefined : String(value));

export const Route = createFileRoute("/parts")({
  validateSearch: (s: Record<string, unknown>): S => ({
    year: Number(s["year"]) || undefined,
    make: text(s["make"]),
    model: text(s["model"]),
    engine: text(s["engine"]),
    cat: text(s["cat"]),
    type: text(s["type"]),
    pos: text(s["pos"]),
  }),
  head: () => ({
    meta: [
      { title: "Pièces par véhicule — Garagi" },
      {
        name: "description",
        content: "Choisissez votre véhicule, puis la catégorie et l'emplacement de la pièce.",
      },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(marketOptions),
  errorComponent: () => (
    <p role="alert" className="p-6">
      Catalogue indisponible. Réessayez plus tard.
    </p>
  ),
  component: Parts,
});

const demoIds = new Set(PRODUCTS.map((p) => p.id));

function Parts() {
  const s = Route.useSearch();
  const { lang, vehicle: saved, setVehicle } = useStore();
  const ar = lang === "ar";
  const fromUrl: Vehicle | null =
    s.year && s.make && s.model && s.engine
      ? { year: s.year, make: s.make, model: s.model, engine: s.engine }
      : null;
  const vehicle =
    fromUrl && isValidVehicle(fromUrl) ? fromUrl : saved && isValidVehicle(saved) ? saved : null;

  // A shared link selects its vehicle, once the saved state has been restored.
  const save = useRef(setVehicle);
  save.current = setVehicle;
  const key = fromUrl && isValidVehicle(fromUrl) ? JSON.stringify(fromUrl) : "";
  useEffect(() => {
    if (!key) return;
    const timer = setTimeout(() => save.current(JSON.parse(key) as Vehicle), 0);
    return () => clearTimeout(timer);
  }, [key]);

  const { products } = useMarketProducts();
  const [filter, setFilter] = useState("");
  const query = useQuery({
    queryKey: ["vehicle-parts", vehicle],
    queryFn: () => fetchVehicleParts({ data: vehicle! }),
    enabled: Boolean(vehicle),
    staleTime: 60_000,
  });

  if (!vehicle)
    return (
      <div className="mx-auto max-w-7xl px-4 py-8">
        <h1 className="font-display text-xl font-bold">{ar ? "شجرة قطع الغيار" : "Arbre des pièces"}</h1>
        <p className="mt-2 text-muted-foreground">
          {ar
            ? "اختر السنة والماركة والموديل والمحرك من الأعلى، ثم اضغط «لقا القطع»."
            : "Choisissez l'année, la marque, le modèle et le moteur ci-dessus."}
        </p>
        <div className="mt-4 grid items-start gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {SECTIONS.filter((c) => c.parts.length).map((c) => (
            <details key={c.id} className="rounded-xl border bg-card">
              <summary className="cursor-pointer px-4 py-3 font-bold">{c[lang]}</summary>
              <ul className="border-t px-4 py-2 text-sm">
                {c.parts.map((x) => <li key={x.id} className="py-1">{x[lang]}</li>)}
              </ul>
            </details>
          ))}
        </div>
      </div>
    );
  if (query.isPending)
    return (
      <p role="status" className="p-8 text-center">
        {ar ? "جارٍ البحث…" : "Recherche…"}
      </p>
    );

  const confirmed: Product[] = (query.data?.rows ?? []).map((r) => ({
    ...mapDbProduct(r.product as unknown as DbProductRow),
    verifiedFitments: [r.fitment],
  }));
  const confirmedIds = new Set(confirmed.map((p) => p.id));
  const items = treeItems({
    vehicle,
    vehicleType: vehicleTypeOf(vehicle.make, vehicle.model),
    confirmed: [...new Map(confirmed.map((p) => [p.id, p])).values()],
    others: products.filter((p) => !demoIds.has(p.id) && !confirmedIds.has(p.id)),
    classes: query.data?.classes ?? {},
    linkedIds: query.data?.linkedIds ?? [],
  });

  const base = {
    year: vehicle.year,
    make: vehicle.make,
    model: vehicle.model,
    engine: vehicle.engine,
  };
  const count = (list: TreeItem[]) => {
    const ok = list.filter((i) => i.confirmed).length;
    return (
      <span className="ms-auto flex gap-1 text-xs">
        {ok > 0 && (
          <span className="rounded-full bg-success/15 px-2 py-0.5 font-semibold text-success">
            ✓ {ok}
          </span>
        )}
        {list.length > ok && (
          <span className="rounded-full bg-muted px-2 py-0.5">? {list.length - ok}</span>
        )}
      </span>
    );
  };
  const node = (label: string, open: boolean, search: S, list: TreeItem[], depth: number) => (
    <Link
      to="/parts"
      search={search}
      aria-expanded={open}
      resetScroll={false}
      className={`flex items-center gap-2 border-b px-3 py-2.5 text-sm hover:bg-secondary ${open ? "font-bold" : ""}`}
      style={{ paddingInlineStart: `${0.75 + depth * 1.25}rem` }}
    >
      {open ? (
        <ChevronDown className="size-4" />
      ) : (
        <ChevronLeft className="size-4 ltr:rotate-180" />
      )}
      {label}
      {count(list)}
    </Link>
  );

  const vehicleType = vehicleTypeOf(vehicle.make, vehicle.model);
  const needle = normalizeText(filter.trim());
  const matches = (x: { fr: string; ar: string }) =>
    !needle || normalizeText(`${x.fr} ${x.ar}`).includes(needle);
  // The whole standard tree is shown, including part types nobody sells yet.
  const tree = [...SECTIONS, { ...OTHER, parts: [] }]
    .map((c) => {
      const list = items.filter((i) => i.cat === c.id);
      const all = [...sectionParts(c, vehicleType), OTHER]
        .map((x) => ({ ...x, list: list.filter((i) => i.type === x.id) }))
        .filter((x) => x.id !== OTHER.id || x.list.length);
      const types = matches(c) ? all : all.filter(matches);
      return { ...c, list, types };
    })
    .filter((c) => c.types.length);
  const selected = items.filter(
    (i) => i.cat === s.cat && (!s.type || i.type === s.type) && (!s.pos || i.position === s.pos),
  );
  const grid = (list: TreeItem[]) => (
    <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-3">
      {list.map((i) => (
        <ProductCard key={i.product.id} p={i.product} />
      ))}
    </div>
  );
  const current = SECTIONS.find((c) => c.id === s.cat);
  const wanted = (current?.parts.find((x) => x.id === s.type) ?? current)?.[lang] ?? "";
  const sure = selected.filter((i) => i.confirmed);
  const unsure = selected.filter((i) => !i.confirmed);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <h1 className="font-display text-xl font-bold">
        {vehicle.year} {vehicle.make} {vehicle.model} · {vehicle.engine}
      </h1>
      {query.data?.ready === false && (
        <p role="status" className="mt-2 text-sm text-muted-foreground">
          {ar ? "تعذر التحقق من التوافق حالياً." : "Vérification de compatibilité indisponible."}
        </p>
      )}
      <input
        type="search"
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
        aria-label={ar ? "بحث في الشجرة" : "Filtrer l'arbre"}
        placeholder={ar ? "ابحث في الشجرة: فلتر، رادياتور…" : "Filtrer : filtre, radiateur…"}
        className="mt-4 w-full rounded-md border bg-background px-3 py-2 text-sm md:w-[320px]"
      />
      <div className="mt-3 grid items-start gap-6 md:grid-cols-[320px_1fr]">
        <nav
          aria-label={ar ? "تصنيفات القطع" : "Catégories de pièces"}
          className="overflow-hidden rounded-xl border bg-card"
        >
          {!tree.length && <p className="p-3 text-sm">{ar ? "لا نتيجة." : "Aucun résultat."}</p>}
          {tree.map((c) => {
            const openCat = Boolean(needle) || s.cat === c.id;
            return (
              <div key={c.id} className={c.list.length ? "" : "text-muted-foreground"}>
                {node(c[lang], openCat, s.cat === c.id ? base : { ...base, cat: c.id }, c.list, 0)}
                {openCat &&
                  c.types.map((x) => {
                    const openType = s.cat === c.id && s.type === x.id;
                    const positions = POSITIONS.map((p) => ({
                      ...p,
                      list: x.list.filter((i) => i.position === p.id),
                    })).filter((p) => p.list.length);
                    return (
                      <div key={x.id} className={x.list.length ? "text-foreground" : "text-muted-foreground"}>
                        {node(
                          x[lang],
                          openType,
                          openType ? { ...base, cat: c.id } : { ...base, cat: c.id, type: x.id },
                          x.list,
                          1,
                        )}
                        {openType &&
                          positions.map((p) => (
                            <div key={p.id}>
                              {node(
                                p[lang],
                                s.pos === p.id,
                                { ...base, cat: c.id, type: x.id, pos: p.id },
                                p.list,
                                2,
                              )}
                            </div>
                          ))}
                      </div>
                    );
                  })}
              </div>
            );
          })}
        </nav>
          <section aria-live="polite">
            {!s.cat && (
              <p className="py-8 text-center text-muted-foreground">
                {ar ? "اختر تصنيفاً لعرض القطع." : "Choisissez une catégorie."}
              </p>
            )}
            {s.cat && !selected.length && (
              <div className="rounded-xl border border-dashed p-8 text-center">
                <p>{ar ? "لا توجد قطعة من هذا النوع لسيارتك حالياً." : "Aucune pièce de ce type pour votre véhicule."}</p>
                <Button asChild className="mt-4 bg-accent text-accent-foreground">
                  <Link
                    to="/requests"
                    search={{
                      part: wanted,
                      vehicle: `${vehicle.make} ${vehicle.model} ${vehicle.year} ${vehicle.engine}`,
                    }}
                  >
                    {ar ? "اطلبها من الباعة" : "Demander cette pièce"}
                  </Link>
                </Button>
              </div>
            )}
            {sure.length > 0 && (
              <>
                <h2 className="font-bold">
                  {ar ? "متوافقة مع سيارتك حسب البائع" : "Compatibles selon le vendeur"}
                </h2>
                {grid(sure)}
              </>
            )}
            {unsure.length > 0 && (
              <div className={sure.length ? "mt-8" : ""}>
                <h2 className="font-bold">
                  {ar ? "تأكد من البائع قبل الشراء" : "À confirmer avec le vendeur"}
                </h2>
                <p className="text-sm text-muted-foreground">
                  {ar
                    ? "لم يتم تأكيد توافق هذه القطع مع سيارتك."
                    : "La compatibilité de ces pièces n'est pas confirmée."}
                </p>
                {grid(unsure)}
              </div>
            )}
          </section>
      </div>
    </div>
  );
}

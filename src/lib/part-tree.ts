import { CATEGORIES, fitsVehicle, type Product, type Vehicle } from "./data";
import { CATALOG } from "./vehicles";
import { normalizeText } from "./catalog-search";

type Label = { id: string; fr: string; ar: string };
const t = (id: string, fr: string, ar: string): Label => ({ id, fr, ar });

export const OTHER = t("other", "Autres / non classées", "أخرى / غير مصنفة");

export const PART_TYPES: Record<string, Label[]> = {
  engine: [
    t("oil_filter", "Filtre à huile", "فلتر الزيت"),
    t("air_filter", "Filtre à air", "فلتر الهواء"),
    t("timing_kit", "Distribution", "طقم التوزيع"),
    t("water_pump", "Pompe à eau", "مضخة الماء"),
    t("injector", "Injecteurs et pompe", "البخاخات ومضخة الوقود"),
    t("gearbox", "Boîte de vitesses", "علبة السرعات"),
    t("clutch", "Embrayage", "القابض"),
  ],
  brakes: [
    t("brake_pads", "Plaquettes", "فحمات الفرامل"),
    t("brake_discs", "Disques", "أقراص الفرامل"),
    t("caliper", "Étriers", "فكوك الفرامل"),
    t("abs", "ABS", "نظام ABS"),
  ],
  electric: [
    t("battery", "Batterie", "البطارية"),
    t("alternator", "Alternateur", "المولد"),
    t("starter", "Démarreur", "محرك الإقلاع"),
    t("spark_plug", "Bougies", "شمعات الإشعال"),
    t("lighting", "Phares et feux", "المصابيح"),
    t("sensor", "Capteurs et calculateurs", "الحساسات والحاسوب"),
  ],
  suspension: [
    t("shock", "Amortisseurs", "ممتصات الصدمات"),
    t("spring", "Ressorts", "النوابض"),
    t("arm", "Triangles et rotules", "المقصات والمفاصل"),
    t("bearing", "Roulements", "رمان العجلات"),
  ],
  accessories: [
    t("tyre", "Pneus", "الإطارات"),
    t("body", "Carrosserie", "الهيكل الخارجي"),
    t("interior", "Intérieur et airbags", "الداخلية والوسائد الهوائية"),
    t("mirror", "Rétroviseurs et vitres", "المرايا والزجاج"),
  ],
  moto: [
    t("moto_chain", "Kit chaîne", "طقم السلسلة"),
    t("moto_brakes", "Freinage", "الفرامل"),
    t("moto_light", "Éclairage", "الإنارة"),
  ],
};

export const POSITIONS: Label[] = [
  t("front", "Avant", "أمامي"),
  t("rear", "Arrière", "خلفي"),
  t("left", "Gauche", "يسار"),
  t("right", "Droite", "يمين"),
  t("front_left", "Avant gauche", "أمامي يسار"),
  t("front_right", "Avant droit", "أمامي يمين"),
  t("rear_left", "Arrière gauche", "خلفي يسار"),
  t("rear_right", "Arrière droit", "خلفي يمين"),
];

export type PartClass = { type?: string | undefined; position?: string | undefined };
export type TreeItem = {
  product: Product;
  confirmed: boolean;
  cat: string;
  type: string;
  position: string | null;
};

const words = (value: string) => ` ${normalizeText(value).replace(/[^\p{L}\p{N}+]+/gu, " ")} `;
const mentions = (text: string, name: string) => words(text).includes(words(name));

/** A part without confirmed fitment is only offered for checking when nothing points to another vehicle. */
export function mayFit(p: Product, v: Vehicle): boolean {
  const listed = p.fits.filter((f) => f.trim() && f !== "*");
  if (listed.length) return listed.some((f) => mentions(f, v.make) && mentions(f, v.model));
  const name = `${p.name.fr} ${p.name.ar}`;
  return mentions(name, v.make) || !Object.keys(CATALOG).some((make) => mentions(name, make));
}

export function treeItems(input: {
  vehicle: Vehicle;
  vehicleType: "car" | "moto";
  confirmed: Product[];
  others: Product[];
  classes: Record<string, PartClass>;
  linkedIds: string[];
}): TreeItem[] {
  const { vehicle, vehicleType, classes } = input;
  const linked = new Set(input.linkedIds);
  const sure = input.confirmed.filter((p) => fitsVehicle(p, vehicle) === true);
  // A part with fitment records for other vehicles only is left out.
  const unsure = input.others.filter(
    (p) =>
      !linked.has(p.id) &&
      p.stock > 0 &&
      (p.vehicleType ?? "car") === vehicleType &&
      mayFit(p, vehicle),
  );
  return [
    ...sure.filter((p) => p.stock > 0).map((p) => ({ p, ok: true })),
    ...unsure.map((p) => ({ p, ok: false })),
  ].map(({ p, ok }) => {
    const cat = CATEGORIES.some((c) => c.id === p.category) ? p.category : OTHER.id;
    const extra = classes[p.id];
    const type = PART_TYPES[cat]?.some((x) => x.id === extra?.type) ? extra!.type! : OTHER.id;
    const position = POSITIONS.some((x) => x.id === extra?.position) ? extra!.position! : null;
    return { product: p, confirmed: ok, cat, type, position };
  });
}

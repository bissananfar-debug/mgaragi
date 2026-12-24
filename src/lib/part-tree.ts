import { fitsVehicle, type Product, type Vehicle } from "./data";
import { CATALOG } from "./vehicles";
import { normalizeText } from "./catalog-search";

type Label = { id: string; fr: string; ar: string };
const t = (id: string, fr: string, ar: string): Label => ({ id, fr, ar });

export const OTHER = t("other", "Autres / non classées", "أخرى / غير مصنفة");

/**
 * Garagi's own parts tree, organised like the industry catalogues (system > part type > position).
 * It does not contain Auto Care PCdb data or IDs, which require a paid licence.
 * Ids are stored in products.part_type: never rename an existing one.
 */
export type Category = "engine" | "brakes" | "electric" | "suspension" | "accessories" | "moto";
export type PartType = Label & { category: Category; car: boolean; moto: boolean };
export type Section = Label & { parts: PartType[] };

// scope: "c" cars only, "m" motorcycles only, "b" both
const part = (id: string, fr: string, ar: string, category: Category, scope: "c" | "m" | "b" = "c"): PartType => ({
  id, fr, ar, category, car: scope !== "m", moto: scope !== "c",
});
const section = (id: string, fr: string, ar: string, parts: PartType[]): Section => ({ id, fr, ar, parts });

export const SECTIONS: Section[] = [
  section("engine", "Moteur", "المحرك", [
    part("oil_filter", "Filtre à huile", "فلتر الزيت", "engine", "b"),
    part("oil_pump", "Pompe à huile", "مضخة الزيت", "engine", "b"),
    part("cylinder_head", "Culasse", "رأس المحرك (الكيلاس)", "engine", "b"),
    part("gasket", "Joints moteur", "جوانات المحرك", "engine", "b"),
    part("piston", "Pistons et segments", "المكابس والشنابر", "engine", "b"),
    part("valves", "Soupapes", "الصمامات", "engine", "b"),
    part("engine_mount", "Supports moteur", "كراسي المحرك", "engine"),
    part("turbo", "Turbo", "الشاحن التوربيني", "engine"),
    part("engine_complete", "Moteur complet", "محرك كامل", "engine", "b"),
  ]),
  section("belts", "Distribution et courroies", "التوزيع والسيور", [
    part("timing_kit", "Kit de distribution", "طقم التوزيع", "engine"),
    part("timing_chain", "Chaîne de distribution", "سلسلة التوزيع", "engine", "b"),
    part("accessory_belt", "Courroie d'accessoires", "سير الملحقات", "engine"),
    part("tensioner", "Galets et tendeurs", "الشدادات والبكرات", "engine"),
  ]),
  section("cooling", "Refroidissement", "التبريد", [
    part("radiator", "Radiateur", "المبرد (الرادياتور)", "engine", "b"),
    part("water_pump", "Pompe à eau", "مضخة الماء", "engine", "b"),
    part("thermostat", "Thermostat", "منظم الحرارة", "engine", "b"),
    part("cooling_fan", "Ventilateur", "مروحة التبريد", "engine", "b"),
    part("coolant_hose", "Durites et vase d'expansion", "خراطيم وخزان ماء التبريد", "engine", "b"),
  ]),
  section("fuel_air", "Carburant et admission", "الوقود والهواء", [
    part("air_filter", "Filtre à air", "فلتر الهواء", "engine", "b"),
    part("fuel_filter", "Filtre à carburant", "فلتر الوقود", "engine", "b"),
    part("fuel_pump", "Pompe à carburant", "مضخة الوقود", "engine", "b"),
    part("injector", "Injecteurs et pompe d'injection", "البخاخات ومضخة الحقن", "engine", "b"),
    part("carburetor", "Carburateur", "الكربراتور", "engine", "m"),
    part("throttle_body", "Boîtier papillon", "بوابة الهواء", "engine", "b"),
  ]),
  section("ignition", "Allumage et préchauffage", "الإشعال والتسخين", [
    part("spark_plug", "Bougies d'allumage", "شمعات الإشعال", "electric", "b"),
    part("glow_plug", "Bougies de préchauffage", "شمعات التسخين (ديزل)", "electric"),
    part("ignition_coil", "Bobine d'allumage", "بوبينة الإشعال", "electric", "b"),
  ]),
  section("exhaust", "Échappement", "العادم", [
    part("exhaust", "Silencieux et tubes", "كاتم الصوت والأنابيب", "engine", "b"),
    part("catalytic", "Catalyseur et FAP", "المحفز وفلتر الجسيمات", "engine"),
    part("egr", "Vanne EGR", "صمام EGR", "engine"),
  ]),
  section("transmission", "Embrayage et boîte", "القابض وعلبة السرعات", [
    part("clutch", "Embrayage", "القابض (الأمبرياج)", "engine", "b"),
    part("flywheel", "Volant moteur", "الحدافة", "engine"),
    part("gearbox", "Boîte de vitesses", "علبة السرعات", "engine", "b"),
    part("gear_cable", "Câbles et commandes de vitesses", "كابلات ومقبض السرعات", "engine"),
  ]),
  section("drivetrain", "Transmission aux roues", "نقل الحركة للعجلات", [
    part("cv_axle", "Cardans et soufflets", "الكرادن وأغطيتها", "suspension"),
    part("differential", "Différentiel", "الترس التفاضلي", "suspension"),
    part("moto_chain", "Kit chaîne moto", "طقم سلسلة الدراجة", "moto", "m"),
  ]),
  section("brakes", "Freinage", "الفرامل", [
    part("brake_pads", "Plaquettes", "فحمات الفرامل", "brakes", "b"),
    part("brake_discs", "Disques", "أقراص الفرامل", "brakes", "b"),
    part("brake_drum", "Tambours et mâchoires", "طنابير وأحذية الفرامل", "brakes", "b"),
    part("caliper", "Étriers", "فكوك الفرامل", "brakes", "b"),
    part("master_cylinder", "Maître-cylindre et servo", "الأسطوانة الرئيسية والمعزز", "brakes", "b"),
    part("brake_hose", "Flexibles de frein", "خراطيم الفرامل", "brakes", "b"),
    part("handbrake", "Câble de frein à main", "كابل فرامل اليد", "brakes"),
    part("abs", "ABS", "نظام ABS", "brakes", "b"),
    part("moto_brakes", "Freinage moto (divers)", "فرامل الدراجة (متنوعة)", "moto", "m"),
  ]),
  section("suspension", "Suspension", "التعليق", [
    part("shock", "Amortisseurs", "ممتصات الصدمات", "suspension", "b"),
    part("spring", "Ressorts", "النوابض", "suspension", "b"),
    part("arm", "Triangles et rotules", "المقصات والمفاصل", "suspension"),
    part("strut_mount", "Coupelles d'amortisseur", "كراسي المساعدين", "suspension"),
    part("stabilizer", "Barre stabilisatrice et biellettes", "عمود التوازن ووصلاته", "suspension"),
    part("bushing", "Silentblocs", "الجلب المطاطية", "suspension"),
  ]),
  section("steering", "Direction", "التوجيه (الدومان)", [
    part("steering_rack", "Crémaillère", "علبة الدومان", "suspension"),
    part("tie_rod", "Biellettes et rotules de direction", "أذرع ورؤوس التوجيه", "suspension"),
    part("power_steering", "Pompe de direction assistée", "مضخة التوجيه المعزز", "suspension"),
    part("handlebar", "Guidon et commandes", "المقود وملحقاته", "moto", "m"),
    part("levers_cables", "Leviers et câbles", "المقابض والكابلات", "moto", "m"),
  ]),
  section("wheels", "Roues, moyeux et pneus", "العجلات والمحاور والإطارات", [
    part("bearing", "Roulements", "رمان العجلات", "suspension", "b"),
    part("hub", "Moyeux", "محاور العجلات", "suspension", "b"),
    part("tyre", "Pneus", "الإطارات", "accessories", "b"),
    part("rim", "Jantes et enjoliveurs", "الجنوط وأغطيتها", "accessories", "b"),
  ]),
  section("electrical", "Électricité", "الكهرباء", [
    part("battery", "Batterie", "البطارية", "electric", "b"),
    part("alternator", "Alternateur", "المولد (الدينامو)", "electric", "b"),
    part("starter", "Démarreur", "محرك الإقلاع", "electric", "b"),
    part("sensor", "Capteurs et calculateurs", "الحساسات والحاسوب", "electric", "b"),
    part("switch", "Contacteurs et commandes", "المفاتيح والأزرار", "electric", "b"),
    part("fuse_relay", "Fusibles et relais", "الفيوزات والريليهات", "electric", "b"),
    part("horn", "Klaxon", "المنبه", "electric", "b"),
  ]),
  section("lighting", "Éclairage", "الإنارة", [
    part("lighting", "Phares et feux", "المصابيح الأمامية والخلفية", "electric", "b"),
    part("bulb", "Ampoules", "اللمبات", "electric", "b"),
    part("fog_light", "Antibrouillards", "مصابيح الضباب", "electric"),
    part("indicator", "Clignotants", "إشارات الانعطاف", "electric", "b"),
    part("moto_light", "Éclairage moto (divers)", "إنارة الدراجة (متنوعة)", "moto", "m"),
  ]),
  section("body", "Carrosserie", "الهيكل الخارجي", [
    part("body", "Carrosserie (divers)", "قطع الهيكل (متنوعة)", "accessories", "b"),
    part("bumper", "Pare-chocs", "الصدامات", "accessories"),
    part("fender", "Ailes", "الرفارف", "accessories", "b"),
    part("hood", "Capot et coffre", "غطاء المحرك والصندوق", "accessories"),
    part("door", "Portes et poignées", "الأبواب والمقابض", "accessories"),
    part("grille", "Calandre", "الشبك الأمامي", "accessories"),
    part("fairing", "Carénages", "أغطية الدراجة", "moto", "m"),
  ]),
  section("glass", "Vitres et rétroviseurs", "الزجاج والمرايا", [
    part("mirror", "Rétroviseurs et vitres", "المرايا والزجاج", "accessories", "b"),
    part("windshield", "Pare-brise", "الزجاج الأمامي", "accessories"),
    part("window_regulator", "Lève-vitres", "رافعات الزجاج", "accessories"),
  ]),
  section("wiper", "Essuyage", "المسّاحات", [
    part("wiper_blade", "Balais d'essuie-glace", "شفرات المسّاحات", "accessories"),
    part("wiper_motor", "Moteur d'essuie-glace", "محرك المسّاحات", "electric"),
    part("washer_pump", "Lave-glace", "مضخة غسل الزجاج", "electric"),
  ]),
  section("climate", "Chauffage et climatisation", "التدفئة والتكييف", [
    part("cabin_filter", "Filtre d'habitacle", "فلتر المكيف", "accessories"),
    part("ac_compressor", "Compresseur de clim", "ضاغط المكيف", "electric"),
    part("condenser", "Condenseur", "مكثف المكيف", "engine"),
    part("heater", "Chauffage et pulseur", "السخان ومروحة الهواء", "electric"),
  ]),
  section("interior", "Intérieur et sécurité", "الداخلية والسلامة", [
    part("interior", "Intérieur (divers)", "قطع داخلية (متنوعة)", "accessories"),
    part("seat", "Sièges", "المقاعد", "accessories", "b"),
    part("dashboard", "Tableau de bord et compteur", "لوحة العدادات", "accessories", "b"),
    part("airbag", "Airbags et ceintures", "الوسائد الهوائية والأحزمة", "accessories"),
  ]),
  section("accessories", "Accessoires et entretien", "الإكسسوارات والعناية", [
    part("fluids", "Huiles et liquides", "الزيوت والسوائل", "accessories", "b"),
    part("accessory", "Accessoires", "إكسسوارات", "accessories", "b"),
  ]),
  section("moto", "Autres pièces moto", "قطع دراجات أخرى", []),
];

export const sectionParts = (s: Section, vehicleType: "car" | "moto") => s.parts.filter((p) => p[vehicleType]);
export const findPartType = (id: string) => SECTIONS.flatMap((s) => s.parts).find((p) => p.id === id);
export const sectionOfType = (id: string) => SECTIONS.find((s) => s.parts.some((p) => p.id === id));

/** Where a part without a part type goes, from its shop category. */
const FALLBACK: Record<Category, string> = {
  engine: "engine", brakes: "brakes", electric: "electrical",
  suspension: "suspension", accessories: "accessories", moto: "moto",
};

/** Part types allowed for each shop category. */
export const PART_TYPES: Record<string, PartType[]> = Object.fromEntries(
  (Object.keys(FALLBACK) as Category[]).map((c) => [
    c,
    SECTIONS.flatMap((s) => s.parts).filter((p) => (c === "moto" ? p.moto : p.category === c)),
  ]),
);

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
    const extra = classes[p.id];
    const known = extra?.type ? sectionOfType(extra.type) : undefined;
    const cat = known?.id ?? FALLBACK[p.category as Category] ?? OTHER.id;
    const type = known ? extra!.type! : OTHER.id;
    const position = POSITIONS.some((x) => x.id === extra?.position) ? extra!.position! : null;
    return { product: p, confirmed: ok, cat, type, position };
  });
}

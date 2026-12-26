import brakes from "@/assets/brakes.jpg";
import engine from "@/assets/engine.jpg";
import moto from "@/assets/moto.jpg";
import { CATALOG } from "./vehicles";
export { CATALOG } from "./vehicles";

export type Condition = "oem" | "adaptable" | "used";
export type Vehicle = { year: number; make: string; model: string; engine: string };

export const YEARS = Array.from({ length: 23 }, (_, i) => 2026 - i);

export function isValidVehicle(v: Vehicle): boolean {
  return YEARS.includes(v.year) && (CATALOG[v.make]?.[v.model]?.includes(v.engine) ?? false);
}

export type Fitment = { make: string; model: string; yearFrom: number; yearTo: number; engines: string[] };

// `verified` is true only after the Garagi team approved the seller's ICE/RC documents.
export type Vendor = { id: string; name: string; city: string; rating: number; reviews: number; verified: boolean; verifiedAt?: string | undefined; legalName?: string | undefined; ice?: string | undefined; phone?: string | undefined; whatsapp?: string | undefined; coverUrl?: string | undefined; avatarUrl?: string | undefined; description?: string | undefined };
export const VENDORS: Vendor[] = [
  { id: "v1", name: "Auto Pièces Derb Omar", city: "Casablanca", rating: 4.8, reviews: 1240, verified: false },
  { id: "v2", name: "Casse Moulay Rachid", city: "Casablanca", rating: 4.5, reviews: 380, verified: false },
  { id: "v3", name: "Moto Atlas Marrakech", city: "Marrakech", rating: 4.7, reviews: 612, verified: false },
  { id: "v4", name: "Garage Pièces Fès", city: "Fès", rating: 4.1, reviews: 95, verified: false },
];

export type Product = {
  id: string; name: { fr: string; ar: string }; brand: string; oem: string; price: number; oldPrice?: number | undefined;
  condition: Condition; category: string; image: string; vendorId: string; stock: number;
  fits: string[]; // Legacy model-level listings, not confirmed year/engine compatibility.
  verifiedFitments?: Fitment[]; // Populate only from verified supplier/manufacturer data.
  specs: Record<string, string>;
  vendor?: Vendor | undefined; // Set for marketplace listings created by registered vendors.
  images?: string[];
  vehicleType?: "car" | "moto";
};

export const CATEGORIES = [
  { id: "engine", fr: "Moteur", ar: "المحرك", icon: "Cog" },
  { id: "brakes", fr: "Freinage", ar: "الفرامل", icon: "Disc" },
  { id: "electric", fr: "Électricité", ar: "الكهرباء", icon: "Zap" },
  { id: "suspension", fr: "Suspension", ar: "التعليق", icon: "Wrench" },
  { id: "accessories", fr: "Accessoires", ar: "إكسسوارات", icon: "Sparkles" },
  { id: "moto", fr: "Pièces Moto", ar: "قطع الدراجات", icon: "Bike" },
] as const;

export const PRODUCTS: Product[] = [
  { id: "p1", name: { fr: "Kit plaquettes de frein avant", ar: "طقم فرامل أمامية" }, brand: "Bosch", oem: "410608481R", price: 289, oldPrice: 349, condition: "adaptable", category: "brakes", image: brakes, vendorId: "v1", stock: 34, fits: ["Dacia|Logan", "Dacia|Sandero", "Renault|Clio"], specs: { Position: "Avant", Épaisseur: "17.5 mm", Garantie: "12 mois" } },
  { id: "p2", name: { fr: "Disques de frein ventilés (x2)", ar: "أقراص فرامل مهواة (2)" }, brand: "Valeo", oem: "402060010R", price: 640, condition: "oem", category: "brakes", image: brakes, vendorId: "v1", stock: 12, fits: ["Dacia|Duster", "Renault|Megane"], specs: { Diamètre: "280 mm", Type: "Ventilé", Garantie: "24 mois" } },
  { id: "p3", name: { fr: "Kit distribution + pompe à eau", ar: "طقم التوزيع + مضخة الماء" }, brand: "Gates", oem: "7701477028", price: 1190, oldPrice: 1450, condition: "adaptable", category: "engine", image: engine, vendorId: "v1", stock: 8, fits: ["Dacia|Logan", "Dacia|Sandero", "Dacia|Duster", "Renault|Clio", "Renault|Kangoo"], specs: { Moteur: "1.5 dCi K9K", Dents: "123", Garantie: "24 mois" } },
  { id: "p4", name: { fr: "Filtre à huile", ar: "فلتر الزيت" }, brand: "Mann-Filter", oem: "8200768913", price: 65, condition: "oem", category: "engine", image: engine, vendorId: "v4", stock: 210, fits: ["Dacia|Logan", "Dacia|Sandero", "Renault|Clio", "Renault|Kangoo"], specs: { Hauteur: "79 mm", Filetage: "M20x1.5" } },
  { id: "p5", name: { fr: "Bougies d'allumage (x4)", ar: "شمعات الإشعال (4)" }, brand: "NGK", oem: "224019048R", price: 180, condition: "oem", category: "electric", image: engine, vendorId: "v1", stock: 60, fits: ["Dacia|Logan", "Peugeot|208", "Volkswagen|Polo"], specs: { Type: "Iridium", Écartement: "0.9 mm" } },
  { id: "p6", name: { fr: "Alternateur reconditionné", ar: "مولد كهربائي مجدد" }, brand: "Valeo", oem: "231008110R", price: 950, oldPrice: 1800, condition: "used", category: "electric", image: engine, vendorId: "v2", stock: 3, fits: ["Dacia|Duster", "Renault|Megane"], specs: { Ampérage: "110 A", État: "Testé – 6 mois garantie" } },
  { id: "p7", name: { fr: "Kit chaîne moto 520", ar: "طقم سلسلة الدراجة 520" }, brand: "DID", oem: "5PX-W2254-00", price: 520, condition: "adaptable", category: "moto", image: moto, vendorId: "v3", stock: 18, fits: ["Yamaha|MT-07", "Honda|CBR 500R"], specs: { Pas: "520", Maillons: "108" } },
  { id: "p8", name: { fr: "Phare avant moto LED", ar: "مصباح أمامي LED للدراجة" }, brand: "Yamaha", oem: "2DP-H4300-00", price: 410, condition: "oem", category: "moto", image: moto, vendorId: "v3", stock: 9, fits: ["Yamaha|NMAX 125", "Yamaha|YBR 125"], specs: { Tension: "12V", Type: "LED" } },
  { id: "p9", name: { fr: "Amortisseurs avant (paire)", ar: "ممتصات الصدمات الأمامية (زوج)" }, brand: "Monroe", oem: "543023472R", price: 860, condition: "adaptable", category: "suspension", image: brakes, vendorId: "v4", stock: 14, fits: ["Dacia|Logan", "Dacia|Sandero"], specs: { Type: "Gaz", Position: "Avant" } },
  { id: "p10", name: { fr: "Boîte de vitesses occasion", ar: "علبة سرعات مستعملة" }, brand: "Renault", oem: "JR5-130", price: 4200, oldPrice: 9500, condition: "used", category: "engine", image: engine, vendorId: "v2", stock: 1, fits: ["Dacia|Logan", "Renault|Clio"], specs: { Kilométrage: "78 000 km", État: "Certifiée – 3 mois garantie" } },
  { id: "p11", name: { fr: "Pneu Michelin Primacy 4 195/65 R15", ar: "إطار ميشلان 195/65 R15" }, brand: "Michelin", oem: "195/65R15", price: 890, condition: "oem", category: "accessories", image: brakes, vendorId: "v1", stock: 40, fits: ["*"], specs: { Dimension: "195/65 R15", Indice: "91H" } },
  { id: "p12", name: { fr: "Plaquettes de frein moto", ar: "فرامل الدراجة النارية" }, brand: "Brembo", oem: "1WS-W0045-00", price: 230, condition: "adaptable", category: "moto", image: moto, vendorId: "v3", stock: 25, fits: ["Yamaha|MT-07", "Yamaha|NMAX 125", "Honda|PCX 125"], specs: { Matériau: "Fritté", Position: "Avant" } },
];

export const CITIES: Record<string, string[]> = {
  "Casablanca-Settat": ["Casablanca", "Mohammedia", "El Jadida", "Settat", "Berrechid"],
  "Rabat-Salé-Kénitra": ["Rabat", "Salé", "Kénitra", "Témara"],
  "Marrakech-Safi": ["Marrakech", "Safi", "Essaouira"],
  "Fès-Meknès": ["Fès", "Meknès", "Ifrane"],
  "Tanger-Tétouan-Al Hoceïma": ["Tanger", "Tétouan", "Al Hoceïma"],
  "Souss-Massa": ["Agadir", "Inezgane", "Taroudant"],
  Oriental: ["Oujda", "Nador", "Berkane"],
};

export const GARAGES = [
  { id: "g1", name: "Garage El Amal", city: "Casablanca", fee: 150, rating: 4.9 },
  { id: "g2", name: "Méca Express Maârif", city: "Casablanca", fee: 120, rating: 4.6 },
  { id: "g3", name: "Atelier Hivernage", city: "Marrakech", fee: 130, rating: 4.7 },
  { id: "g4", name: "Garage Agdal", city: "Rabat", fee: 140, rating: 4.5 },
  { id: "g5", name: "Auto Service Saïss", city: "Fès", fee: 100, rating: 4.4 },
  { id: "g6", name: "Garage Malabata", city: "Tanger", fee: 130, rating: 4.6 },
];

export const vendorOf = (p: Product): Vendor => p.vendor ?? VENDORS.find((v) => v.id === p.vendorId) ?? { id: p.vendorId, name: "—", city: "", rating: 0, reviews: 0, verified: false };
export function fitsVehicle(p: Product, v: Vehicle | null): boolean | null {
  if (!v) return null;
  if (!isValidVehicle(v)) return null;
  const normalize = (value: string) => value.trim().toLowerCase();
  if (p.verifiedFitments?.length) {
    return p.verifiedFitments.some((fit) => normalize(fit.make) === normalize(v.make)
      && normalize(fit.model) === normalize(v.model)
      && v.year >= fit.yearFrom && v.year <= fit.yearTo
      && fit.engines.some((engine) => normalize(engine) === normalize(v.engine)));
  }
  // Model-only and wildcard entries cannot certify engine, generation or tyre size.
  // Free text ("Dacia Logan 2012-2020") cannot rule a vehicle out either.
  if (!p.fits.length || p.fits.some((fit) => fit === "*" || !fit.includes("|"))) return null;
  return p.fits.some((fit) => normalize(fit) === normalize(`${v.make}|${v.model}`)) ? null : false;
}
export const mad = (n: number) => `${n.toLocaleString("fr-MA")} MAD`;

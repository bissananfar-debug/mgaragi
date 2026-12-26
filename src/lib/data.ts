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

export const CITIES: Record<string, string[]> = {
  "Casablanca-Settat": ["Casablanca", "Mohammedia", "El Jadida", "Settat", "Berrechid", "Benslimane", "Bouskoura", "Médiouna", "Nouaceur", "Dar Bouazza", "Deroua", "Had Soualem", "Tit Mellil", "Aïn Harrouda", "Ben Ahmed", "El Gara", "Bouznika", "Azemmour", "Sidi Bennour", "Zemamra", "Oulad Abbou", "Loulad", "El Borouj", "Sidi Rahal"],
  "Rabat-Salé-Kénitra": ["Rabat", "Salé", "Kénitra", "Témara", "Skhirat", "Tamesna", "Aïn El Aouda", "Khémisset", "Tiflet", "Rommani", "Sidi Kacem", "Sidi Slimane", "Sidi Yahya El Gharb", "Souk El Arbaâ", "Mechra Bel Ksiri", "Jorf El Melha", "Had Kourt", "Moulay Bousselham", "Oulmès"],
  "Marrakech-Safi": ["Marrakech", "Safi", "Essaouira", "El Kelâa des Sraghna", "Youssoufia", "Chichaoua", "Ben Guerir", "Sidi Rahhal", "Aït Ourir", "Amizmiz", "Tahanaout", "Tamansourt", "Imintanout", "Sebt Gzoula", "Jemaâ Shaim", "Echemmaïa", "Attaouia"],
  "Fès-Meknès": ["Fès", "Meknès", "Ifrane", "Taza", "Sefrou", "El Hajeb", "Azrou", "Moulay Yacoub", "Boulemane", "Missour", "Outat El Haj", "Taounate", "Karia Ba Mohamed", "Ghafsai", "Aïn Taoujdate", "Sebaâ Ayoun", "Boufakrane", "Moulay Idriss Zerhoun", "Bhalil", "Imouzzer Kandar", "Aknoul", "Tahla", "Oued Amlil"],
  "Tanger-Tétouan-Al Hoceïma": ["Tanger", "Tétouan", "Al Hoceïma", "Larache", "Ksar El Kébir", "Chefchaouen", "Ouezzane", "Fnideq", "M'diq", "Martil", "Asilah", "Imzouren", "Bni Bouayach", "Targuist", "Ksar Sghir", "Gzenaya", "Oued Laou", "Bab Berred", "Jebha"],
  "Souss-Massa": ["Agadir", "Inezgane", "Taroudant", "Aït Melloul", "Dcheira El Jihadia", "Drarga", "Tikiouine", "Biougra", "Tiznit", "Oulad Teïma", "Aourir", "Taghazout", "Massa", "Aït Baha", "Tafraout", "Oulad Berhil", "Aoulouz", "Taliouine", "Tata", "Akka", "Foum Zguid", "Temsia", "Lqliaa"],
  "Oriental": ["Oujda", "Nador", "Berkane", "Taourirt", "Jerada", "Guercif", "Figuig", "Bouarfa", "Saïdia", "Ahfir", "Beni Drar", "Zaïo", "Selouane", "Al Aroui", "Beni Ensar", "Zeghanghane", "Driouch", "Midar", "Ben Taïeb", "Ras El Ma", "Aïn Bni Mathar", "Debdou", "El Aïoun Sidi Mellouk", "Tendrara", "Farkhana"],
  "Béni Mellal-Khénifra": ["Béni Mellal", "Khouribga", "Khénifra", "Fquih Ben Salah", "Azilal", "Kasba Tadla", "Oued Zem", "Bejaâd", "Souk Sebt Oulad Nemma", "Demnate", "Boujniba", "Boulanouare", "Hattane", "M'rirt", "Zaouiat Cheikh", "El Ksiba", "Aghbala", "Afourar"],
  "Drâa-Tafilalet": ["Errachidia", "Ouarzazate", "Midelt", "Zagora", "Tinghir", "Erfoud", "Rissani", "Goulmima", "Tinejdad", "Boudnib", "Rich", "Merzouga", "Kelaat M'Gouna", "Boumalne Dadès", "Agdz", "Taznakht", "Skoura", "M'hamid El Ghizlane", "Aoufous"],
  "Guelmim-Oued Noun": ["Guelmim", "Tan-Tan", "Sidi Ifni", "Assa", "Zag", "Bouizakarne", "Mirleft", "El Ouatia", "Taghjijt"],
  "Laâyoune-Sakia El Hamra": ["Laâyoune", "Boujdour", "Es-Semara", "Tarfaya", "El Marsa"],
  "Dakhla-Oued Ed-Dahab": ["Dakhla", "Aousserd", "Bir Gandouz"],
};

export const GARAGES = [
  { id: "g1", name: "Garage El Amal", city: "Casablanca", fee: 150, rating: 4.9 },
  { id: "g2", name: "Méca Express Maârif", city: "Casablanca", fee: 120, rating: 4.6 },
  { id: "g3", name: "Atelier Hivernage", city: "Marrakech", fee: 130, rating: 4.7 },
  { id: "g4", name: "Garage Agdal", city: "Rabat", fee: 140, rating: 4.5 },
  { id: "g5", name: "Auto Service Saïss", city: "Fès", fee: 100, rating: 4.4 },
  { id: "g6", name: "Garage Malabata", city: "Tanger", fee: 130, rating: 4.6 },
];

export const vendorOf = (p: Product): Vendor => p.vendor ?? { id: p.vendorId, name: "—", city: "", rating: 0, reviews: 0, verified: false };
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

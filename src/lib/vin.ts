// Decodes the standardised parts of a 17-character VIN (carte grise, case E):
// manufacturer (WMI), country of assembly and model-year code. Model and engine
// are NOT reliably encoded across European makers, so the buyer still picks them.
import { CATALOG, YEARS } from "./data";

const WMI: Record<string, string> = {
  VF1: "Renault", VF6: "Renault", VF8: "Renault", "93Y": "Renault", VF2: "Renault",
  UU1: "Dacia", UU6: "Dacia", UU5: "Dacia",
  VF3: "Peugeot", VR3: "Peugeot", "8AD": "Peugeot", VF7: "Citroën", VR7: "Citroën", "8BC": "Citroën",
  VXK: "Opel", W0L: "Opel", W0V: "Opel", VXE: "Opel",
  WVW: "Volkswagen", WV1: "Volkswagen", WV2: "Volkswagen", "9BW": "Volkswagen", WVG: "Volkswagen",
  WAU: "Audi", TRU: "Audi", WBA: "BMW", WBS: "BMW", WBY: "BMW", WDD: "Mercedes-Benz", WDB: "Mercedes-Benz", W1K: "Mercedes-Benz", WDC: "Mercedes-Benz",
  VSS: "Seat", TMB: "Skoda", ZFA: "Fiat", ZFC: "Fiat", NM4: "Fiat", ZAR: "Alfa Romeo",
  KMH: "Hyundai", TMA: "Hyundai", MAL: "Hyundai", KNA: "Kia", KND: "Kia", U5Y: "Kia",
  JTD: "Toyota", JTE: "Toyota", JTN: "Toyota", SB1: "Toyota", VNK: "Toyota", MR0: "Toyota",
  JN1: "Nissan", SJN: "Nissan", VSK: "Nissan", JMZ: "Mazda", JHM: "Honda", SHH: "Honda",
  MA3: "Suzuki", JS2: "Suzuki", TSM: "Suzuki", JMB: "Mitsubishi", MMB: "Mitsubishi",
  WF0: "Ford", "1FA": "Ford", VS6: "Ford", LVS: "Ford", LB3: "Geely", LJD: "Chery", LVV: "Chery",
  LGW: "Great Wall", LSG: "MG", SAL: "Land Rover", SAJ: "Jaguar", YV1: "Volvo",
  JYA: "Yamaha", VG5: "Yamaha", MH3: "Yamaha", JH2: "Honda", MLH: "Honda", ZDC: "Honda",
  JS1: "Suzuki", JKA: "Kawasaki", ZDM: "Ducati", WB1: "BMW", VBK: "KTM", LZS: "Kymco",
};
const COUNTRY: Record<string, string> = {
  V: "France/Espagne", U: "Roumanie", W: "Allemagne", Z: "Italie", T: "Europe centrale", S: "Royaume-Uni",
  J: "Japon", K: "Corée", L: "Chine", M: "Inde/Thaïlande", N: "Turquie", Y: "Suède/Belgique", "9": "Brésil", "8": "Argentine", "1": "États-Unis",
};
const YEAR_CODES = "ABCDEFGHJKLMNPRSTVWXY123456789"; // 30-year cycle starting 1980 / 2010

export type VinResult =
  | { ok: true; vin: string; make: string | null; year: number | null; country: string | null; wmi: string }
  | { ok: false; error: "length" | "chars" };

export function normalizeVin(input: string): string {
  return input.toUpperCase().replace(/[\s\-.]/g, "").replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
}

function catalogMake(name: string): string | null {
  if (CATALOG[name]) return name;
  const key = Object.keys(CATALOG).find((k) => k.toLowerCase() === name.toLowerCase() || k.toLowerCase().startsWith(name.toLowerCase().split("-")[0] ?? ""));
  return key ?? null;
}

export function decodeVin(input: string): VinResult {
  const vin = normalizeVin(input);
  if (vin.length !== 17) return { ok: false, error: "length" };
  if (!/^[A-HJ-NPR-Z0-9]{17}$/.test(vin)) return { ok: false, error: "chars" };
  const wmi = vin.slice(0, 3);
  const wmiMake = WMI[wmi] ?? null;
  const make = wmiMake ? catalogMake(wmiMake) : null;
  const idx = YEAR_CODES.indexOf(vin.charAt(9));
  let year: number | null = null;
  if (idx >= 0) {
    const candidates = [1980 + idx, 2010 + idx].filter((y) => YEARS.includes(y));
    year = candidates.length ? Math.max(...candidates) : null;
  }
  return { ok: true, vin, make, year, country: COUNTRY[vin.charAt(0)] ?? null, wmi };
}

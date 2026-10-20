// Decodes the parts of a 17-character VIN (numéro de châssis, carte grise case E)
// that are standardised: manufacturer (WMI) and model-year code. Model and engine
// are NOT reliably encoded across European makers, so the buyer still picks them.
import { CATALOG, YEARS } from "./data";

const WMI: Record<string, string> = {
  VF1: "Renault", VF6: "Renault", VF8: "Renault", UU1: "Dacia", UU6: "Dacia", "93Y": "Renault",
  VF3: "Peugeot", VR3: "Peugeot", "8AD": "Peugeot",
  WVW: "Volkswagen", WV1: "Volkswagen", WV2: "Volkswagen", "9BW": "Volkswagen",
  JYA: "Yamaha", VG5: "Yamaha", MH3: "Yamaha", JH2: "Honda", MLH: "Honda", ZDC: "Honda",
};
const YEAR_CODES = "ABCDEFGHJKLMNPRSTVWXY123456789"; // 30-year cycle starting 1980 / 2010

export type VinResult =
  | { ok: true; vin: string; make: string | null; year: number | null }
  | { ok: false; error: "length" | "chars" };

export function normalizeVin(input: string): string {
  return input.toUpperCase().replace(/[\s-]/g, "");
}

export function decodeVin(input: string): VinResult {
  const vin = normalizeVin(input);
  if (vin.length !== 17) return { ok: false, error: "length" };
  if (!/^[A-HJ-NPR-Z0-9]{17}$/.test(vin)) return { ok: false, error: "chars" };
  const wmiMake = WMI[vin.slice(0, 3)] ?? null;
  const make = wmiMake && CATALOG[wmiMake] ? wmiMake : null;
  const idx = YEAR_CODES.indexOf(vin.charAt(9));
  let year: number | null = null;
  if (idx >= 0) {
    const candidates = [1980 + idx, 2010 + idx].filter((y) => YEARS.includes(y));
    year = candidates.length ? Math.max(...candidates) : null;
  }
  return { ok: true, vin, make, year };
}

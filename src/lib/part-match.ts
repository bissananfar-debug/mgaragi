import { normalizeOEM, normalizeText } from "./catalog-search";
import type { Product } from "./data";
import { CATALOG } from "./vehicles";

// Words that say where a part goes or what it is for, never which part it is.
const NOISE = new Set("de du des la le les pour avec sans avant arriere gauche droit droite auto moto piece pieces voiture neuf neuve occasion قطعه قطع غيار سياره امامي خلفي امام خلف يمين يسار ايمن ايسر جديد جديده مستعمل ديال".split(" "));

/** Words that identify a part, with Arabic spelling variants and "ال" folded together. */
export function partWords(text: string): string[] {
  const words = normalizeText(text).replace(/ة/g, "ه").replace(/ى/g, "ي").split(/[^\p{L}\p{N}]+/u)
    .map((w) => w.replace(/^ال(?=.{2})/, "").replace(/^([a-z]{4,})s$/, "$1"))
    .filter((w) => w.length > 1 && !NOISE.has(w) && !/^\d+$/.test(w));
  return [...new Set(words)];
}

/** The make and model named in free text, longest model first ("Sandero Stepway" before "Sandero"). */
export function vehicleIn(text: string): { make: string; model: string } | null {
  const hay = ` ${normalizeText(text).replace(/[^\p{L}\p{N}]+/gu, " ")} `;
  const has = (name: string) => hay.includes(` ${normalizeText(name).replace(/[^\p{L}\p{N}]+/gu, " ")} `);
  const found = Object.entries(CATALOG).flatMap(([make, models]) => Object.keys(models).map((model) => ({ make, model })))
    .filter(({ make, model }) => has(model) && (model.length > 2 || has(make)));
  return found.sort((a, b) => b.model.length - a.model.length)[0] ?? null;
}

/** Vehicles a listing says it fits, or null when it does not say. */
export function declaredVehicles(p: Product): { make: string; model: string }[] | null {
  const named = [
    ...(p.verifiedFitments ?? []).map((f) => ({ make: f.make, model: f.model })),
    ...p.fits.flatMap((fit) => {
      const [make, model] = fit.split("|");
      const v = model ? { make: make!.trim(), model: model.trim() } : vehicleIn(fit);
      return v ? [v] : [];
    }),
  ];
  return named.length ? named : null;
}

export type Wanted = { names: string[]; oems?: string[]; vehicle?: string; category?: string | null; vehicleType?: string | null };

/**
 * Listings in stock that may be the wanted part: the same reference, or words of its name.
 * A suggestion for a person to check, never a compatibility claim.
 */
export function matchParts(products: Product[], wanted: Wanted, limit = 12): Product[] {
  const oems = new Set((wanted.oems ?? []).map(normalizeOEM).filter((o) => o.length >= 5));
  const names = wanted.names.map(partWords).filter((w) => w.length);
  const vehicle = vehicleIn(wanted.vehicle ?? "");
  const model = vehicle && normalizeText(vehicle.model);
  return products.flatMap((p, index) => {
    if (p.stock < 1) return [];
    const sameOem = oems.has(normalizeOEM(p.oem));
    if (!sameOem) {
      if (wanted.vehicleType && p.vehicleType && p.vehicleType !== wanted.vehicleType) return [];
      const fits = model ? declaredVehicles(p) : null;
      if (fits && !fits.some((f) => normalizeText(f.model) === model)) return [];
    }
    const own = new Set(partWords(`${p.name.fr} ${p.name.ar}`));
    // At least half of the words of one name must be in the listing's name.
    const share = Math.max(0, ...names.map((words) => words.filter((w) => own.has(w)).length / words.length));
    if (!sameOem && share < 0.5) return [];
    const score = (sameOem ? 10 : 0) + share + (wanted.category && p.category === wanted.category ? 0.2 : 0);
    return [{ p, score, index }];
  }).sort((a, b) => b.score - a.score || a.index - b.index).slice(0, limit).map((x) => x.p);
}

import { z } from "zod";
import { YEARS, type Fitment } from "./data";
import { normalizeOEM, normalizeText } from "./catalog-search";
import { PART_TYPES, POSITIONS } from "./part-tree";
import { VEHICLE_CATALOG, type VehicleType } from "./vehicles";

export type Suggestion = Fitment & { source: "seller" | "ai" };
export type KnownRow = { oem: string; fitment: Fitment };

export const aiAnswerSchema = z.object({
  part_type: z.string().nullable(),
  position: z.string().nullable(),
  vehicles: z.array(
    z.object({
      make: z.string(),
      model: z.string(),
      year_from: z.number(),
      year_to: z.number(),
      engines: z.array(z.string()),
    }),
  ),
});

const key = (value: string) => normalizeText(value).replace(/[^a-z0-9]/g, "");
const match = (list: string[], value: string) => list.find((x) => key(x) === key(value));

/** Fitments that sellers already confirmed for the same reference. */
export function knownFitments(
  rows: KnownRow[],
  oem: string,
  vehicleType: VehicleType,
): Suggestion[] {
  const wanted = normalizeOEM(oem);
  if (wanted.length < 5) return [];
  const found = rows.filter(
    (r) =>
      normalizeOEM(r.oem) === wanted &&
      VEHICLE_CATALOG[vehicleType][r.fitment.make]?.[r.fitment.model],
  );
  return [
    ...new Map(
      found.map((r) => [JSON.stringify(r.fitment), { ...r.fitment, source: "seller" as const }]),
    ).values(),
  ].slice(0, 30);
}

/** Keeps only what the site's own vehicle lists contain; anything else the model wrote is dropped. */
export function cleanAiAnswer(raw: unknown, category: string, vehicleType: VehicleType) {
  const answer = aiAnswerSchema.parse(raw);
  const catalog = VEHICLE_CATALOG[vehicleType];
  const first = Math.min(...YEARS);
  const last = Math.max(...YEARS);
  const vehicles: Suggestion[] = [];
  for (const v of answer.vehicles) {
    const make = match(Object.keys(catalog), v.make);
    const model = make ? match(Object.keys(catalog[make]!), v.model) : undefined;
    if (!make || !model || v.year_from > v.year_to || v.year_to < first || v.year_from > last)
      continue;
    const known = catalog[make]![model]!;
    const engines = [
      ...new Set(v.engines.map((e) => match(known, e)).filter((e): e is string => Boolean(e))),
    ];
    vehicles.push({
      make,
      model,
      yearFrom: Math.max(first, Math.round(v.year_from)),
      yearTo: Math.min(last, Math.round(v.year_to)),
      engines,
      source: "ai",
    });
  }
  return {
    partType: PART_TYPES[category]?.some((x) => x.id === answer.part_type) ? answer.part_type! : "",
    position: POSITIONS.some((x) => x.id === answer.position) ? answer.position! : "",
    vehicles: vehicles.slice(0, 15),
  };
}

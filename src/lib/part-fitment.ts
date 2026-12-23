import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { YEARS, type Fitment } from "./data";

export type PartExtras = { partType: string; position: string; fitments: Fitment[] };
export const emptyExtras: PartExtras = { partType: "", position: "", fitments: [] };

// The generated types do not include migration 0016 yet.
const db = () => supabase as unknown as SupabaseClient;

export function fitmentError(f: Fitment): "vehicle" | "years" | "engines" | null {
  if (!f.make || !f.model) return "vehicle";
  if (!YEARS.includes(f.yearFrom) || !YEARS.includes(f.yearTo) || f.yearFrom > f.yearTo)
    return "years";
  return f.engines.length ? null : "engines";
}

type FitmentRow = {
  make: string;
  model: string;
  year_from: number;
  year_to: number;
  engines: string[];
};
export const toFitment = (r: FitmentRow): Fitment => ({
  make: r.make,
  model: r.model,
  yearFrom: r.year_from,
  yearTo: r.year_to,
  engines: r.engines,
});

export async function loadFitments(productId: string): Promise<Fitment[]> {
  const { data, error } = await db()
    .from("product_fitments")
    .select("make, model, year_from, year_to, engines")
    .eq("product_id", productId);
  if (error) throw error;
  return ((data ?? []) as FitmentRow[]).map(toFitment);
}

export async function loadExtras(productId: string): Promise<PartExtras> {
  const [part, fitments] = await Promise.all([
    db().from("products").select("part_type, position").eq("id", productId).single(),
    loadFitments(productId),
  ]);
  if (part.error) throw part.error;
  return {
    partType: (part.data.part_type as string | null) ?? "",
    position: (part.data.position as string | null) ?? "",
    fitments,
  };
}

export async function saveExtras(productId: string, extras: PartExtras): Promise<void> {
  const part = await db()
    .from("products")
    .update({ part_type: extras.partType || null, position: extras.position || null })
    .eq("id", productId);
  if (part.error) throw part.error;
  const old = await db().from("product_fitments").select("id").eq("product_id", productId);
  if (old.error) throw old.error;
  // New rows go in before the old ones are removed, so a failure never leaves the part with none.
  if (extras.fitments.length) {
    const added = await db()
      .from("product_fitments")
      .insert(
        extras.fitments.map((f) => ({
          product_id: productId,
          make: f.make,
          model: f.model,
          year_from: f.yearFrom,
          year_to: f.yearTo,
          engines: f.engines,
        })),
      );
    if (added.error) throw added.error;
  }
  const ids = (old.data ?? []).map((r) => r.id as string);
  if (ids.length) {
    const removed = await db().from("product_fitments").delete().in("id", ids);
    if (removed.error) throw removed.error;
  }
}

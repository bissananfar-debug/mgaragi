import { createServerFn } from "@tanstack/react-start";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { knownFitments, type KnownRow, type Suggestion } from "./fitment-suggest";

const input = z.object({
  oem: z.string().trim().min(1).max(100),
  brand: z.string().trim().max(80),
  name: z.string().trim().max(160),
  category: z.string().max(40),
  vehicleType: z.enum(["car", "moto"]),
});
type Result = { error: string | null; partType: string; position: string; vehicles: Suggestion[] };
const none = (error: string | null): Result => ({
  error,
  partType: "",
  position: "",
  vehicles: [],
});

export const suggestFitments = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((value: unknown) => input.parse(value))
  .handler(async ({ data, context }): Promise<Result> => {
    const { data: vendor } = await context.supabase
      .from("vendors")
      .select("id")
      .eq("owner_id", context.userId)
      .maybeSingle();
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!vendor && !isAdmin) return none("Ouvrez votre boutique d’abord · افتح متجرك أولا");

    // Confirmed records first: free, and no AI request is used.
    const client = context.supabase as unknown as SupabaseClient;
    const { data: rows } = await client
      .from("product_fitments")
      .select("make, model, year_from, year_to, engines, products!inner(oem)")
      .limit(1000);
    const known: KnownRow[] = (
      (rows ?? []) as unknown as Array<{
        make: string;
        model: string;
        year_from: number;
        year_to: number;
        engines: string[];
        products: { oem: string };
      }>
    ).map((r) => ({
      oem: r.products.oem,
      fitment: {
        make: r.make,
        model: r.model,
        yearFrom: r.year_from,
        yearTo: r.year_to,
        engines: r.engines,
      },
    }));
    const confirmed = knownFitments(known, data.oem, data.vehicleType);
    if (confirmed.length) return { ...none(null), vehicles: confirmed };

    try {
      const { suggestWithGemini } = await import("./fitment-suggest.server");
      return { error: null, ...(await suggestWithGemini(data)) };
    } catch (error) {
      const { photoProviderMessage } = await import("./photo-provider.server");
      console.error("Fitment suggestion failed");
      return none(photoProviderMessage(error));
    }
  });

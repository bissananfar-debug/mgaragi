import { createServerFn } from "@tanstack/react-start";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { publicClient } from "./public-client";
import { COLUMNS } from "./market-query";

const vehicleSchema = z.object({
  year: z.number().int(),
  make: z.string().max(80),
  model: z.string().max(80),
  engine: z.string().max(80),
});

export const fetchVehicleParts = createServerFn({ method: "GET" })
  .inputValidator((value: unknown) => vehicleSchema.parse(value))
  .handler(async ({ data }) => {
    const empty = {
      ready: false,
      rows: [],
      linkedIds: [] as string[],
      classes: {} as Record<string, { type?: string; position?: string }>,
    };
    // The generated types do not include migration 0016 yet.
    const client = publicClient() as unknown as SupabaseClient | null;
    if (!client) return empty;
    const [match, linked, classed] = await Promise.all([
      client
        .from("product_fitments")
        .select(`make, model, year_from, year_to, engines, products!inner(${COLUMNS}, active)`)
        .eq("make", data.make)
        .eq("model", data.model)
        .lte("year_from", data.year)
        .gte("year_to", data.year)
        .contains("engines", [data.engine])
        .eq("products.active", true)
        .limit(500),
      client.from("product_fitments").select("product_id").limit(1000),
      client
        .from("products")
        .select("id, part_type, position")
        .eq("active", true)
        .not("part_type", "is", null)
        .limit(1000),
    ]);
    const error = match.error ?? linked.error ?? classed.error;
    if (error) {
      console.error("fetchVehicleParts failed", error.message);
      return empty;
    }
    const rows = (match.data ?? []) as unknown as Array<{
      make: string;
      model: string;
      year_from: number;
      year_to: number;
      engines: string[];
      products: Record<string, unknown> & { id: string };
    }>;
    const ids = rows.map((r) => r.products.id);
    const bare = ids.length
      ? await client.from("products").select("id").in("id", ids).is("image_url", null)
      : { data: [] };
    const noImage = new Set((bare.data ?? []).map((r) => r.id as string));
    return {
      ready: true,
      rows: rows.map(({ products, ...fit }) => {
        const {
          description,
          phone,
          whatsapp,
          source_url,
          source,
          active: _active,
          ...row
        } = products;
        const specs = Object.fromEntries(
          Object.entries({ description, phone, whatsapp, source_url, source }).filter(
            (e): e is [string, string] => typeof e[1] === "string",
          ),
        );
        return {
          product: JSON.parse(
            JSON.stringify({
              ...row,
              specs: specs,
              image_url: noImage.has(row.id) ? null : `/product-image/${row.id}/main`,
            }),
          ) as Record<string, string>,
          fitment: {
            make: fit.make,
            model: fit.model,
            yearFrom: fit.year_from,
            yearTo: fit.year_to,
            engines: fit.engines,
          },
        };
      }),
      linkedIds: (linked.data ?? []).map((r) => r.product_id as string),
      classes: Object.fromEntries(
        (classed.data ?? []).map((r) => [
          r.id as string,
          { type: r.part_type as string, position: (r.position ?? undefined) as string },
        ]),
      ),
    };
  });

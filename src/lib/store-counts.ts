import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

/** How many parts each store has, for admin screens. */
export const storeCountsOptions = queryOptions({
  queryKey: ["admin-store-counts"],
  queryFn: async () => {
    const counts: Record<string, number> = {};
    for (let from = 0; ; from += 1000) {
      const { data, error } = await supabase.from("products").select("vendor_id").order("id").range(from, from + 999);
      if (error) throw error;
      for (const p of data) counts[p.vendor_id] = (counts[p.vendor_id] ?? 0) + 1;
      if (data.length < 1000) return counts;
    }
  },
});

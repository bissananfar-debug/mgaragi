import { useQuery } from "@tanstack/react-query";
import brakes from "@/assets/brakes.jpg";
import engine from "@/assets/engine.jpg";
import moto from "@/assets/moto.jpg";
import { supabase } from "@/integrations/supabase/client";
import { PRODUCTS, type Condition, type Product } from "./data";

export type DbProductRow = {
  id: string; vendor_id: string; name_fr: string; name_ar: string | null; brand: string; oem: string;
  category: string; condition: string; price: number; old_price: number | null; stock: number;
  fits: string[]; specs: unknown;
  vendors?: { id: string; name: string; city: string; verified: boolean } | null;
};

export const imageFor = (category: string) => (category === "brakes" || category === "suspension" ? brakes : category === "moto" ? moto : engine);

export function mapDbProduct(r: DbProductRow): Product {
  const specs = r.specs && typeof r.specs === "object" ? (r.specs as Record<string, string>) : {};
  return {
    id: r.id, name: { fr: r.name_fr, ar: r.name_ar || r.name_fr }, brand: r.brand, oem: r.oem,
    price: Number(r.price), oldPrice: r.old_price ? Number(r.old_price) : undefined,
    condition: r.condition as Condition, category: r.category, image: imageFor(r.category),
    vendorId: r.vendor_id, stock: r.stock, fits: r.fits ?? [], specs,
    vendor: r.vendors ? { id: r.vendors.id, name: r.vendors.name, city: r.vendors.city, verified: r.vendors.verified, rating: 0, reviews: 0 } : undefined,
  };
}

export const PRODUCT_SELECT = "id, vendor_id, name_fr, name_ar, brand, oem, category, condition, price, old_price, stock, fits, specs, vendors(id, name, city, verified)";

/** Demo catalogue + live listings from registered vendors. */
export function useMarketProducts() {
  const q = useQuery({
    queryKey: ["market-products"],
    queryFn: async () => {
      const { data, error } = await supabase.from("products").select(PRODUCT_SELECT).eq("active", true).gt("stock", 0).order("created_at", { ascending: false }).limit(500);
      if (error) throw error;
      return (data as unknown as DbProductRow[]).map(mapDbProduct);
    },
    staleTime: 60_000,
  });
  return { products: [...(q.data ?? []), ...PRODUCTS], isLoading: q.isLoading };
}

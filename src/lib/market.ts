import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import brakes from "@/assets/brakes.jpg";
import engine from "@/assets/engine.jpg";
import moto from "@/assets/moto.jpg";
import { fetchMarket } from "./market.functions";
import { PRODUCTS, type Condition, type Product } from "./data";

export type DbProductRow = {
  id: string; vendor_id: string; name_fr: string; name_ar: string | null; brand: string; oem: string;
  category: string; condition: string; price: number; old_price: number | null; stock: number;
  fits: string[]; specs: unknown;
  image_url?: string | null; vehicle_type?: string;
  vendors?: { id: string; name: string; city: string; verified: boolean; verified_at?: string | null; verified_legal_name?: string | null; verified_ice?: string | null; phone?: string | null; whatsapp?: string | null } | null;
};

export const imageFor = (category: string) => (category === "brakes" || category === "suspension" ? brakes : category === "moto" ? moto : engine);

export function mapDbProduct(r: DbProductRow): Product {
  const specs = r.specs && typeof r.specs === "object" ? (r.specs as Record<string, string>) : {};
  return {
    id: r.id, name: { fr: r.name_fr, ar: r.name_ar || r.name_fr }, brand: r.brand, oem: r.oem,
    price: Number(r.price), oldPrice: r.old_price ? Number(r.old_price) : undefined,
    condition: r.condition as Condition, category: r.category, image: r.image_url || imageFor(r.category),
    images: Array.isArray(specs['gallery']) ? specs['gallery'] as unknown as string[] : r.image_url ? [r.image_url] : [],
    vehicleType: r.vehicle_type === "moto" ? "moto" : "car",
    vendorId: r.vendor_id, stock: r.stock, fits: r.fits ?? [], specs,
    vendor: r.vendors ? { id: r.vendors.id, name: r.vendors.name, city: r.vendors.city, verified: r.vendors.verified, verifiedAt: r.vendors.verified_at ?? undefined, legalName: r.vendors.verified_legal_name ?? undefined, ice: r.vendors.verified_ice ?? undefined, phone: r.vendors.phone ?? undefined, whatsapp: r.vendors.whatsapp ?? undefined, rating: 0, reviews: 0 } : undefined,
  };
}

export const PRODUCT_SELECT = "id, vendor_id, name_fr, name_ar, brand, oem, category, condition, price, old_price, stock, fits, specs, image_url, vehicle_type, vendors(id, name, city, verified, verified_at, verified_legal_name, verified_ice, phone, whatsapp)";

export const marketOptions = queryOptions({
  queryKey: ["market-products"], queryFn: async () => {
    try {
      const rows = await Promise.race([fetchMarket(), new Promise<never>((_, rej) => setTimeout(() => rej(new Error('timeout')), 8000))]);
      return ((rows ?? []) as unknown as DbProductRow[]).map(mapDbProduct);
    } catch (e) { console.error('Market unavailable, using built-in catalog', e); return []; }
  }, staleTime: 60_000, retry: false,
});
export function useMarketProducts() {
  const q = useSuspenseQuery(marketOptions);
  return { products: [...q.data, ...PRODUCTS] };
}

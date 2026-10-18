import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import { CITIES, GARAGES, PRODUCTS } from "./data";

const schema = z.object({
  items: z.array(z.object({ id: z.string().min(1).max(64), qty: z.number().int().min(1).max(50) })).min(1).max(50),
  email: z.string().trim().email().max(255),
  name: z.string().trim().min(2).max(100),
  phone: z.string().regex(/^0[5-7][0-9]{8}$/),
  region: z.string().min(1).max(80),
  city: z.string().min(1).max(80),
  address: z.string().trim().max(300).optional(),
  mode: z.enum(["ship", "install"]),
  garageId: z.string().max(20).optional(),
  payment: z.enum(["cod", "cmi", "wallet"]),
});

// Shipping is free above this subtotal (placeholder values, confirm with the owner).
export const FREE_SHIPPING_FROM = 500;
export const SHIPPING_FEE = 35;
export const shippingFor = (subtotal: number) => (subtotal > FREE_SHIPPING_FROM ? 0 : SHIPPING_FEE);

export const placeOrder = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => schema.parse(input))
  .handler(async ({ data }) => {
    if (!CITIES[data.region]?.includes(data.city)) throw new Error("Ville invalide");
    const garage = data.mode === "install" ? GARAGES.find((g) => g.id === data.garageId && g.city === data.city) : undefined;
    if (data.mode === "install" && !garage) throw new Error("Garage invalide");
    if (data.mode === "ship" && !data.address) throw new Error("Adresse requise");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // Identify a signed-in buyer from the bearer token, if any.
    let userId: string | null = null;
    const auth = getRequestHeader("authorization");
    if (auth?.startsWith("Bearer ")) {
      const { data: u } = await supabaseAdmin.auth.getUser(auth.slice(7));
      userId = u.user?.id ?? null;
    }

    // Prices always come from the server, never from the browser.
    const dbIds = data.items.map((i) => i.id).filter((id) => !PRODUCTS.some((p) => p.id === id));
    const { data: dbRows } = dbIds.length
      ? await supabaseAdmin.from("products").select("id, vendor_id, name_fr, oem, price, stock, active").in("id", dbIds)
      : { data: [] as { id: string; vendor_id: string; name_fr: string; oem: string; price: number; stock: number; active: boolean }[] };
    const lines = data.items.map((i) => {
      const mock = PRODUCTS.find((p) => p.id === i.id);
      if (mock) return { product_id: i.id, vendor_id: null as string | null, name: mock.name.fr, oem: mock.oem, unit_price: mock.price, qty: i.qty };
      const row = dbRows?.find((r) => r.id === i.id);
      if (!row || !row.active || row.stock < i.qty) throw new Error("Article indisponible");
      return { product_id: row.id, vendor_id: row.vendor_id, name: row.name_fr, oem: row.oem, unit_price: Number(row.price), qty: i.qty };
    });
    const subtotal = lines.reduce((s, l) => s + l.unit_price * l.qty, 0);
    const shipping = shippingFor(subtotal);
    const installFee = garage?.fee ?? 0;
    const code = "PM-" + Math.floor(100000 + Math.random() * 900000);

    const { data: order, error } = await supabaseAdmin.from("orders").insert({
      code, user_id: userId, buyer_email: data.email.toLowerCase(), buyer_name: data.name, phone: data.phone,
      region: data.region, city: data.city, address: data.address ?? null, delivery_mode: data.mode,
      garage_id: garage?.id ?? null, payment_method: data.payment,
      subtotal, shipping, install_fee: installFee, total: subtotal + shipping + installFee,
    }).select("id").single();
    if (error || !order) { console.error(error); throw new Error("Commande impossible, réessayez."); }
    const { error: e2 } = await supabaseAdmin.from("order_items").insert(lines.map((l) => ({ ...l, order_id: order.id })));
    if (e2) { console.error(e2); throw new Error("Commande impossible, réessayez."); }

    for (const l of lines) {
      if (!l.vendor_id) continue;
      const row = dbRows?.find((r) => r.id === l.product_id);
      if (row) await supabaseAdmin.from("products").update({ stock: row.stock - l.qty }).eq("id", row.id);
    }
    if (userId) {
      await supabaseAdmin.from("profiles").update({ full_name: data.name, phone: data.phone, region: data.region, city: data.city, address: data.address ?? null, updated_at: new Date().toISOString() }).eq("id", userId);
    }
    return { code, total: subtotal + shipping + installFee, signedIn: !!userId };
  });

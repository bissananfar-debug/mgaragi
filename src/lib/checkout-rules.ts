import { z } from "zod";

export const FREE_SHIPPING_FROM = 500;
export const SHIPPING_FEE = 35;
export const shippingFor = (subtotal: number) => subtotal > FREE_SHIPPING_FROM ? 0 : SHIPPING_FEE;
export const checkoutSchema = z.object({
  items: z.array(z.object({ id: z.string().min(1).max(64), qty: z.number().int().min(1).max(50) })).min(1).max(50),
  email: z.string().trim().email().max(255), name: z.string().trim().min(2).max(100),
  phone: z.string().regex(/^0[5-7][0-9]{8}$/), region: z.string().min(1).max(80), city: z.string().min(1).max(80),
  address: z.string().trim().max(300).optional(), mode: z.enum(["ship", "install"]), garageId: z.string().max(20).optional(),
  payment: z.literal("cod"), carrier: z.string().max(20).optional(),
});
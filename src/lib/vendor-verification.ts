import { z } from "zod";

export const MAX_DOC_BYTES = 5 * 1024 * 1024;
export const DOC_TYPES = ["application/pdf", "image/jpeg", "image/png", "image/webp"];

export const normalizeIce = (v: string) => v.replace(/[^0-9]/g, "");
export function normalizePhone(v: string) {
  const d = v.replace(/[^0-9+]/g, "");
  return d.startsWith("00212") ? `+212${d.slice(5)}` : d;
}

export const verificationSchema = z.object({
  legal_name: z.string().trim().min(2).max(120),
  ice: z.string().transform(normalizeIce).pipe(z.string().regex(/^[0-9]{15}$/, "ICE: 15 chiffres")),
  rc_number: z.string().trim().min(1).max(30),
  rc_city: z.string().trim().min(2).max(60),
  phone: z.string().transform(normalizePhone).pipe(z.string().regex(/^(\+212|0)[5-7][0-9]{8}$/, "Téléphone marocain invalide")),
});
export type VerificationInput = z.infer<typeof verificationSchema>;

export function documentError(file: { type: string; size: number } | null): string | null {
  if (!file) return "Document requis";
  if (!DOC_TYPES.includes(file.type)) return "PDF, JPG, PNG ou WEBP uniquement";
  if (file.size > MAX_DOC_BYTES) return "5 Mo maximum";
  return null;
}

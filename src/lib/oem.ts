import { normalizeOEM } from "./catalog-search";

// Rejects empty or placeholder references such as "0", "1", "12" or "0000".
// Keep in step with public.is_valid_oem in migration 0018.
export function isValidOem(oem: string | null | undefined): boolean {
  const key = normalizeOEM(oem ?? "");
  return key.length >= 4 && /[0-9]/.test(key) && !/^(.)\1*$/.test(key) && !"0123456789".startsWith(key) && !"123456789".startsWith(key);
}

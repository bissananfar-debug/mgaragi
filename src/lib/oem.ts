import { normalizeOEM } from "./catalog-search";

const UP = "01234567890123456789";
const DOWN = "98765432109876543210";

/** Digits typed just to fill the field: 8765, 12345677789, 6612345678… */
function isKeyboardFiller(key: string): boolean {
  if (!/^[0-9]+$/.test(key)) return false;
  const c = key.replace(/(.)\1+/g, "$1");
  if (c.length >= 3 && (UP.includes(c) || DOWN.includes(c))) return true;
  for (let i = 0; i + 7 <= c.length; i++) if (UP.includes(c.slice(i, i + 7)) || DOWN.includes(c.slice(i, i + 7))) return true;
  return false;
}

// Rejects empty or placeholder references such as "0", "12", "0000" or "12345677789".
// Keep in step with public.is_valid_oem in migration 0027.
export function isValidOem(oem: string | null | undefined): boolean {
  const key = normalizeOEM(oem ?? "");
  return key.length >= 4 && /[0-9]/.test(key) && !/^(.)\1*$/.test(key) && !isKeyboardFiller(key);
}

/** The reference is optional: empty is accepted, a made-up one is not. */
export const isAcceptableOem = (oem: string | null | undefined) => !(oem ?? "").trim() || isValidOem(oem);

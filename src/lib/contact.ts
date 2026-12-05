/** Convert a Moroccan phone number to the international format used by WhatsApp. */
export function normalizeWhatsappNumber(value: string): string {
  let digits = value.replace(/\D/g, "");
  if (digits.startsWith("00212")) digits = digits.slice(2);
  if (digits.startsWith("0")) digits = `212${digits.slice(1)}`;
  return /^212[67]\d{8}$/.test(digits) ? digits : "";
}

export function whatsappHref(value: string, message: string): string {
  const number = normalizeWhatsappNumber(value);
  return number ? `https://wa.me/${number}?text=${encodeURIComponent(message)}` : "";
}

/** Only ordinary web links are rendered as administrator-provided social links. */
export function safeExternalUrl(value: unknown): string {
  if (typeof value !== "string" || !value.trim()) return "";
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : "";
  } catch {
    return "";
  }
}

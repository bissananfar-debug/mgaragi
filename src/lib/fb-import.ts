export type FbDraft = { title: string; price: string; phone: string; description: string; sourceUrl: string };

/** Moroccan / international phones → normalized, e.g. "0612345678" or "+212612345678". */
export function extractPhones(text: string): string[] {
  const found = new Set<string>();
  const re = /(?:\+|00)\d{1,3}[\s.\-]?\(?\d{1,4}\)?(?:[\s.\-]?\d{2,4}){2,4}|\b0[5-7](?:[\s.\-]?\d{2}){4}\b/g;
  for (const m of text.match(re) ?? []) {
    let d = m.replace(/[^\d+]/g, "");
    if (d.startsWith("00")) d = "+" + d.slice(2);
    const digits = d.replace("+", "");
    if (digits.length >= 9 && digits.length <= 15) found.add(d);
  }
  return [...found];
}

export function extractPrice(text: string): string {
  const re = /(\d[\d .,]{0,9}\d|\d) *(?:dh|dhs|mad|درهم|د\.م)|(?:prix|ثمن|الثمن|price|السعر) *[:\-]? *(\d[\d .,]{0,9})/i;
  const m = text.match(re);
  const raw = (m?.[1] ?? m?.[2] ?? "").replace(/[\s.,]/g, "");
  return raw && Number(raw) > 0 ? String(Number(raw)) : "";
}

export function extractTitle(text: string): string {
  return text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).slice(0, 2).join(" — ").slice(0, 120);
}

export function extractUrl(text: string): string {
  return text.match(/https?:\/\/(?:www\.|m\.|web\.)?(?:facebook\.com|fb\.com)\/\S+/i)?.[0] ?? "";
}

export function parseFbPost(text: string): FbDraft {
  return { title: extractTitle(text), price: extractPrice(text), phone: extractPhones(text)[0] ?? "", description: text.trim(), sourceUrl: extractUrl(text) };
}

/** Paste several ads separated by a line containing at least three dashes. */
export function parseFbPosts(text: string): FbDraft[] {
  return text.split(/\r?\n\s*-{3,}\s*\r?\n/).map((part) => parseFbPost(part)).filter((part) => part.description.length > 0);
}

import { fitsVehicle, type Product, type Vehicle } from "./data";

export type CatalogFilters = { q?: string | undefined; cat?: string | undefined; cond?: string | undefined; fit?: boolean | undefined };

export function normalizeText(value: string): string {
  return value.normalize("NFKD").replace(/\p{M}/gu, "")
    .replace(/[٠-٩۰-۹]/g, (digit) => String(digit.charCodeAt(0) - (digit <= "٩" ? 0x660 : 0x6f0)))
    .toLowerCase().trim();
}

export function normalizeOEM(value: string): string {
  return normalizeText(value).replace(/[^a-z0-9]/g, "");
}

export function searchCatalog(products: Product[], filters: CatalogFilters, vehicle: Vehicle | null): Product[] {
  const rawQuery = filters.q?.trim() ?? "";
  const query = normalizeText(rawQuery.replace(/^oem\s*[:#]?\s*/i, ""));
  const oem = normalizeOEM(query);
  const tokens = query.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const ranked = products.flatMap((product, index) => {
    if (filters.cat && product.category !== filters.cat) return [];
    if (filters.cond && product.condition !== filters.cond) return [];
    const fit = fitsVehicle(product, vehicle);
    if (filters.fit && fit !== true) return [];
    const reference = normalizeOEM(product.oem);
    const exact = !!oem && reference === oem;
    const partial = !!oem && reference.includes(oem);
    const text = normalizeText(`${product.name.fr} ${product.name.ar} ${product.brand}`).replace(/[^\p{L}\p{N}]+/gu, " ");
    const textMatch = tokens.length > 0 && tokens.every((token) => text.includes(token));
    if (rawQuery && !exact && !partial && !textMatch) return [];
    return [{ product, rank: exact ? 3 : partial ? 2 : textMatch ? 1 : 0, fit: fit === true ? 1 : 0, index }];
  });
  return ranked.sort((a, b) => b.rank - a.rank || b.fit - a.fit || a.index - b.index).map(({ product }) => product);
}
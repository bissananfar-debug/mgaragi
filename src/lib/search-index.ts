import { normalizeOEM } from './catalog-search';

type Row = {
  id: string; name_fr: string; name_ar: string | null; brand: string; oem: string; category: string; condition: string;
  vehicle_type: string; fits: string[]; vendors?: { name?: string | null; city?: string | null } | null;
};

// Only searchable text goes to the search service. Prices, stock and photos stay in the database.
export const toSearchRecord = (r: Row) => ({
  objectID: r.id, name_fr: r.name_fr, name_ar: r.name_ar ?? '', brand: r.brand, oem: r.oem, oem_normalized: normalizeOEM(r.oem),
  category: r.category, condition: r.condition, vehicle_type: r.vehicle_type, fits: r.fits, vendor: r.vendors?.name ?? '', city: r.vendors?.city ?? '',
});

export const SEARCH_SETTINGS = {
  searchableAttributes: ['unordered(name_fr)', 'unordered(name_ar)', 'brand', 'unordered(oem)', 'oem_normalized', 'fits', 'vendor', 'city'],
  queryLanguages: ['fr', 'ar'], ignorePlurals: true, removeStopWords: true,
};

/** Keeps only the items found by the search, in the search service's order. */
export function rankByIds<T extends { id: string }>(items: T[], ids: string[]): T[] {
  const position = new Map(ids.map((id, index) => [id, index]));
  return items.filter(item => position.has(item.id)).sort((a, b) => position.get(a.id)! - position.get(b.id)!);
}

/** Search-service results first, then anything only the built-in search found, so nothing disappears. */
export function mergeResults<T extends { id: string }>(ranked: T[], local: T[]): T[] {
  const seen = new Set(ranked.map(item => item.id));
  return [...ranked, ...local.filter(item => !seen.has(item.id))];
}

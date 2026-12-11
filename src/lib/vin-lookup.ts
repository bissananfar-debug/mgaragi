export type IdentifiedVehicle = { make: string; model: string; year: number | null; engine: string | null };
export type LookupResult = { vehicle: IdentifiedVehicle | null; source: 'cache' | 'nhtsa' | 'unavailable' };
export function parseNhtsa(row: Record<string, unknown>): IdentifiedVehicle | null {
  const text = (key: string) => typeof row[key] === 'string' ? String(row[key]).trim() : '';
  if (text('ErrorCode') !== '0' || !text('Make') || !text('Model')) return null;
  const year = Number(text('ModelYear'));
  return { make: text('Make'), model: text('Model'), year: Number.isInteger(year) && year >= 1886 && year <= 2100 ? year : null,
    engine: [text('EngineModel'), text('DisplacementL') ? `${text('DisplacementL')} L` : '', text('FuelTypePrimary')].filter(Boolean).join(' · ') || null };
}
export function cacheIsFresh(fetchedAt: string, now = Date.now()): boolean {
  const age = now - Date.parse(fetchedAt);
  return age >= 0 && age < 30 * 24 * 60 * 60 * 1000;
}
export async function resolveVinLookup(deps: {
  read: () => Promise<{ vehicle: IdentifiedVehicle; fetchedAt: string } | null>;
  fetch: () => Promise<IdentifiedVehicle | null>;
  write: (vehicle: IdentifiedVehicle) => Promise<void>;
}): Promise<LookupResult> {
  const cached = await deps.read();
  if (cached && cacheIsFresh(cached.fetchedAt)) return { vehicle: cached.vehicle, source: 'cache' };
  const vehicle = await deps.fetch();
  if (!vehicle) return { vehicle: null, source: 'unavailable' };
  await deps.write(vehicle);
  return { vehicle, source: 'nhtsa' };
}

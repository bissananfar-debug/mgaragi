import { describe, expect, it, vi } from 'vitest';
import { cacheIsFresh, parseNhtsa, resolveVinLookup } from '@/lib/vin-lookup';
const vehicle = { make: 'BMW', model: 'X3', year: 2011, engine: '3.0 L' };
describe('private VIN identification', () => {
  it('reuses a fresh cached VIN without another provider call', async () => {
    const fetch = vi.fn(); const write = vi.fn();
    expect(await resolveVinLookup({ read: async () => ({ vehicle, fetchedAt: new Date().toISOString() }), fetch, write })).toEqual({ vehicle, source: 'cache' });
    expect(fetch).not.toHaveBeenCalled(); expect(write).not.toHaveBeenCalled();
  });
  it('stores a successful first lookup', async () => {
    const write = vi.fn();
    expect(await resolveVinLookup({ read: async () => null, fetch: async () => vehicle, write })).toEqual({ vehicle, source: 'nhtsa' });
    expect(write).toHaveBeenCalledWith(vehicle);
  });
  it('does not store incomplete decodes', async () => {
    const write = vi.fn();
    expect(parseNhtsa({ ErrorCode: '7', Make: 'Dacia', Model: '' })).toBeNull();
    expect(await resolveVinLookup({ read: async () => null, fetch: async () => null, write })).toEqual({ vehicle: null, source: 'unavailable' });
    expect(write).not.toHaveBeenCalled();
  });
  it('expires old cache entries', () => {
    expect(cacheIsFresh('2020-01-01', Date.parse('2026-01-01'))).toBe(false);
  });
  it('keeps unknown engines and years unknown', () => {
    expect(parseNhtsa({ ErrorCode: '0', Make: 'BMW', Model: 'X3' })).toEqual({ make: 'BMW', model: 'X3', year: null, engine: null });
  });
});

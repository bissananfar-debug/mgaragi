import { describe, expect, it } from 'vitest';
import { searchedValues } from '@/lib/search-stats';
import { normalizeSettings } from '@/lib/platform-settings';
import { CAR_CATALOG } from '@/lib/vehicles';
import { CITIES } from '@/lib/data';

describe('search statistics', () => {
  it('reads the car from the parts tree and the words from the catalogue', () => {
    expect(searchedValues('/parts', { make: 'Dacia', model: 'Logan', year: 2018 })).toEqual([{ kind: 'car', label: 'Dacia Logan' }]);
    expect(searchedValues('/catalog', { q: ' alternateur ' })).toEqual([{ kind: 'term', label: 'alternateur' }]);
    expect(searchedValues('/parts', { make: 'Dacia' })).toEqual([]);
    expect(searchedValues('/', { q: 'x' })).toEqual([]);
  });
});

describe('admin choices and lists', () => {
  it('keeps a clean, limited list of featured stores', () => {
    expect(normalizeSettings({}).featuredStores).toEqual([]);
    expect(normalizeSettings({ featuredStores: ['a', 'a', 4, '', 'b'] }).featuredStores).toEqual(['a', 'b']);
    expect(normalizeSettings({ featuredStores: Array.from({ length: 30 }, (_, i) => `s${i}`) }).featuredStores).toHaveLength(12);
  });
  it('covers luxury and Chinese makes without losing detailed engines', () => {
    for (const make of ['Porsche', 'McLaren', 'Ferrari', 'Changan', 'Haval', 'Jetour', 'Omoda', 'Xiaomi']) expect(Object.keys(CAR_CATALOG[make] ?? {}).length).toBeGreaterThan(0);
    expect(CAR_CATALOG['Dacia']?.['Logan']).toContain('1.5 dCi 75');
    expect(CAR_CATALOG['BYD']?.['Atto3']).toEqual(['Électrique']);
  });
  it('lists every region with unique city names', () => {
    const cities = Object.values(CITIES).flat();
    expect(Object.keys(CITIES)).toHaveLength(12);
    expect(new Set(cities).size).toBe(cities.length);
    expect(cities.length).toBeGreaterThan(190);
  });
});

import { describe, expect, it } from 'vitest';
import { mergeResults, rankByIds, toSearchRecord } from '@/lib/search-index';

describe('search index', () => {
  it('keeps only searchable text', () => {
    const record = toSearchRecord({ id: 'a', name_fr: 'Filtre', name_ar: null, brand: 'Bosch', oem: '04E-115', category: 'engine', condition: 'oem', vehicle_type: 'car', fits: ['golf'], vendors: { name: 'Auto', city: 'Rabat' } });
    expect(record).toMatchObject({ objectID: 'a', oem_normalized: '04e115', name_ar: '', vendor: 'Auto' });
    expect(Object.keys(record)).not.toContain('price');
  });
  it('orders by the search service and keeps local-only matches', () => {
    const items = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
    expect(rankByIds(items, ['c', 'a']).map(i => i.id)).toEqual(['c', 'a']);
    expect(mergeResults(rankByIds(items, ['c']), [{ id: 'a' }, { id: 'c' }]).map(i => i.id)).toEqual(['c', 'a']);
  });
});

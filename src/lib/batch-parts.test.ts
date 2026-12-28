import { describe, expect, it } from 'vitest';
import { mergeUp, missingFields, newPart, readPart } from './batch-parts';

const found = { name_fr: 'Alternateur', name_ar: 'منوب', brand: 'Valeo', oem: null, category: 'electric' as const, condition: 'used' as const, vehicle_type: 'car' as const, description: 'd', fits: null, notes: 'n', oem_suggestions: [{ oem: '12345678', confidence: 'low' as const, basis: '' }], price_estimate: { low: 300, high: 500, confidence: 'low' as const, basis: '' } };

describe('batch of parts', () => {
  it('never fills the price or a guessed reference by itself', () => {
    const part = readPart(newPart('a', 'x', 'car'), found);
    expect(part.draft.price).toBe(0);
    expect(part.draft.oem).toBe('');
    expect(missingFields(part.draft, false)).toEqual(['prix']);
    expect(missingFields({ ...part.draft, price: 400 }, false)).toEqual([]);
  });
  it('joins two photos of the same part', () => {
    const parts = [newPart('a', '1', 'car'), newPart('b', '2', 'car')];
    expect(mergeUp(parts, 1).map((p) => p.images)).toEqual([['1', '2']]);
    expect(mergeUp(parts, 0)).toBe(parts);
  });
});

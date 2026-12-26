import { describe, expect, it } from 'vitest';
import { photoAnalysisSchema } from '@/lib/product-draft';

const base = { name_fr: 'x', name_ar: null, brand: null, oem: null, category: null, condition: null, vehicle_type: null, description: null, fits: null, notes: '' };

describe('AI photo suggestions', () => {
  it('drops unusable references instead of failing the whole analysis', () => {
    const r = photoAnalysisSchema.parse({ ...base, oem_suggestions: [{ oem: '1', confidence: 'high', basis: '' }, { oem: '8200768913', confidence: 'sure', basis: 'x'.repeat(400) }], price_estimate: { low: 0, high: 0, confidence: 'low', basis: '' } });
    expect(r.oem_suggestions.map((s) => s.oem)).toEqual(['8200768913']);
    expect(r.oem_suggestions[0]!.confidence).toBe('low');
    expect(r.price_estimate).toBeNull();
  });
});

import { describe, expect, it } from 'vitest';
import { applyPhotoSuggestions, emptyDraft, photoAnalysisSchema, photoEstimate } from '@/lib/product-draft';

const base = photoAnalysisSchema.parse({ name_fr: 'Filtre', name_ar: 'فلتر', brand: null, oem: null, category: 'engine', condition: null, vehicle_type: 'car', description: null, fits: null, notes: '', oem_suggestion: '8200768913', price_min_mad: 40, price_max_mad: 90 });

describe('photo estimates', () => {
  it('offers a suggestion without writing it into the draft', () => {
    expect(photoEstimate(base)).toEqual({ oem: '8200768913', price: { min: 40, max: 90 } });
    const draft = applyPhotoSuggestions(emptyDraft, base);
    expect(draft.oem).toBe('');
    expect(draft.price).toBe(0);
  });
  it('ignores the guess when a reference was read on the part', () => {
    expect(photoEstimate({ ...base, oem: '7701479124' }).oem).toBeNull();
  });
  it('drops placeholder references and impossible price ranges', () => {
    expect(photoEstimate({ ...base, oem_suggestion: '0000', price_min_mad: 90, price_max_mad: 40 })).toEqual({ oem: null, price: null });
    expect(photoEstimate({ ...base, price_min_mad: -5 }).price).toBeNull();
  });
});

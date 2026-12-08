import { z } from 'zod';

export const productDraftSchema = z.object({
  name_fr: z.string().trim().min(2).max(160),
  name_ar: z.string().trim().max(160),
  brand: z.string().trim().min(1).max(80),
  oem: z.string().trim().min(1).max(100),
  condition: z.enum(['oem', 'adaptable', 'used']),
  category: z.enum(['engine', 'brakes', 'electric', 'suspension', 'accessories', 'moto']),
  price: z.coerce.number().positive(),
  old_price: z.coerce.number().min(0).default(0),
  stock: z.coerce.number().int().min(0),
  vehicle_type: z.enum(['car', 'moto']),
  fits: z.string().max(2000),
  description: z.string().trim().max(3000).default(''),
});
export type ProductDraft = z.infer<typeof productDraftSchema>;
export const emptyDraft: ProductDraft = { name_fr: '', name_ar: '', brand: '', oem: '', condition: 'adaptable', category: 'engine', price: 0, old_price: 0, stock: 1, vehicle_type: 'car', fits: '', description: '' };

export const photoAnalysisSchema = z.object({
  name_fr: z.string().nullable(), name_ar: z.string().nullable(), brand: z.string().nullable(),
  oem: z.string().nullable(), category: z.enum(['engine', 'brakes', 'electric', 'suspension', 'accessories', 'moto']).nullable(),
  condition: z.enum(['oem', 'adaptable', 'used']).nullable(),
  vehicle_type: z.enum(['car', 'moto']).nullable(),
  description: z.string().nullable(),
  fits: z.string().nullable(),
  notes: z.string(),
}).strict();
export function applyPhotoSuggestions(draft: ProductDraft, suggestions: z.infer<typeof photoAnalysisSchema>): ProductDraft {
  return { ...draft, name_fr: suggestions.name_fr || draft.name_fr, name_ar: suggestions.name_ar || draft.name_ar,
    brand: suggestions.brand || draft.brand, oem: suggestions.oem || draft.oem,
    category: suggestions.category || draft.category, condition: suggestions.condition || draft.condition,
    vehicle_type: suggestions.vehicle_type || draft.vehicle_type, description: draft.description || suggestions.description || '', fits: draft.fits || suggestions.fits || '' };
}
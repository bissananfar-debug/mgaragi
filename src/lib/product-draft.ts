import { z } from 'zod';
import { isAcceptableOem, isValidOem } from './oem';
import { WARRANTY_MONTHS } from './warranty';

export const productDraftSchema = z.object({
  name_fr: z.string().trim().min(2).max(160),
  name_ar: z.string().trim().max(160),
  brand: z.string().trim().min(1).max(80),
  oem: z.string().trim().max(100).refine(isAcceptableOem, 'oem'),
  condition: z.enum(['oem', 'adaptable', 'used']),
  category: z.enum(['engine', 'brakes', 'electric', 'suspension', 'accessories', 'moto']),
  price: z.coerce.number().positive(),
  old_price: z.coerce.number().min(0).default(0),
  stock: z.coerce.number().int().min(0),
  vehicle_type: z.enum(['car', 'moto']),
  fits: z.string().max(2000),
  description: z.string().trim().max(3000).default(''),
  warranty: z.enum(['', ...WARRANTY_MONTHS]).default(''),
});
export type ProductDraft = z.infer<typeof productDraftSchema>;
export const emptyDraft: ProductDraft = { name_fr: '', name_ar: '', brand: '', oem: '', condition: 'adaptable', category: 'engine', price: 0, old_price: 0, stock: 1, vehicle_type: 'car', fits: '', description: '', warranty: '' };

const confidence = z.enum(['low', 'medium', 'high']).catch('low');
const basis = z.string().default('').transform((text) => text.slice(0, 200));
const oemSuggestion = z.object({ oem: z.string().trim().max(40), confidence, basis });

export const photoAnalysisSchema = z.object({
  name_fr: z.string().nullable(), name_ar: z.string().nullable(), brand: z.string().nullable(),
  oem: z.string().nullable(), category: z.enum(['engine', 'brakes', 'electric', 'suspension', 'accessories', 'moto']).nullable(),
  condition: z.enum(['oem', 'adaptable', 'used']).nullable(),
  vehicle_type: z.enum(['car', 'moto']).nullable(),
  description: z.string().nullable(),
  fits: z.string().nullable(),
  notes: z.string(),
  // Suggestions only: never copied into the OEM or price fields without the seller choosing them.
  oem_suggestions: z.array(z.unknown()).default([]).catch([]).transform((list) => list.flatMap((item) => {
    const parsed = oemSuggestion.safeParse(item);
    return parsed.success && isValidOem(parsed.data.oem) ? [parsed.data] : [];
  }).slice(0, 3)),
  price_estimate: z.object({ low: z.number().positive(), high: z.number().positive(), confidence, basis }).nullable().default(null).catch(null),
}).strict();

export function applyPhotoSuggestions(draft: ProductDraft, suggestions: z.infer<typeof photoAnalysisSchema>): ProductDraft {
  return { ...draft, name_fr: suggestions.name_fr || draft.name_fr, name_ar: suggestions.name_ar || draft.name_ar,
    brand: suggestions.brand || draft.brand, oem: suggestions.oem || draft.oem,
    category: suggestions.category || draft.category, condition: suggestions.condition || draft.condition,
    vehicle_type: suggestions.vehicle_type || draft.vehicle_type, description: draft.description || suggestions.description || '', fits: draft.fits || suggestions.fits || '' };
}

type StoredProduct = {
  name_fr: string; name_ar: string | null; brand: string; oem: string;
  condition: string; category: string; price: number; old_price: number | null;
  stock: number; vehicle_type: string; fits: string[]; specs: unknown;
};

export function galleryFromSpecs(specs: unknown, imageUrl?: string | null): string[] {
  const gallery = specs && typeof specs === 'object' && !Array.isArray(specs) ? (specs as Record<string, unknown>)['gallery'] : null;
  if (Array.isArray(gallery)) return gallery.filter((image): image is string => typeof image === 'string' && image.length > 0).slice(0, 6);
  return imageUrl ? [imageUrl] : [];
}

export function productToDraft(product: StoredProduct): ProductDraft {
  const specs = product.specs && typeof product.specs === 'object' && !Array.isArray(product.specs) ? product.specs as Record<string, unknown> : {};
  return productDraftSchema.parse({
    name_fr: product.name_fr,
    name_ar: product.name_ar ?? '',
    brand: product.brand,
    oem: product.oem,
    condition: product.condition,
    category: product.category,
    price: Number(product.price),
    old_price: product.old_price ? Number(product.old_price) : 0,
    stock: product.stock,
    vehicle_type: product.vehicle_type,
    fits: product.fits.join(', '),
    description: typeof specs['description'] === 'string' ? specs['description'] : '',
    warranty: (WARRANTY_MONTHS as readonly unknown[]).includes(specs['warranty']) ? specs['warranty'] : '',
  });
}
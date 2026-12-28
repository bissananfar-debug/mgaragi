import { applyPhotoSuggestions, emptyDraft, productDraftSchema, type photoAnalysisSchema, type ProductDraft } from './product-draft';
import type { z } from 'zod';

export const MAX_BATCH = 20;
type Analysis = z.infer<typeof photoAnalysisSchema>;

export type BatchPart = {
  key: string;
  images: string[];
  draft: ProductDraft;
  status: 'new' | 'reading' | 'read' | 'failed';
  note: string;
  hints: Pick<Analysis, 'oem_suggestions' | 'price_estimate'> | null;
  /** A reference the seller took from the AI's guesses, so they are warned to compare it. */
  guessedOem: string;
};

export const newPart = (key: string, image: string, vehicle_type: ProductDraft['vehicle_type']): BatchPart =>
  ({ key, images: [image], draft: { ...emptyDraft, vehicle_type }, status: 'new', note: '', hints: null, guessedOem: '' });

/** What was read from the photos; price and suggested references stay for the seller to choose. */
export const readPart = (part: BatchPart, found: Analysis): BatchPart => ({
  ...part, status: 'read', draft: applyPhotoSuggestions(part.draft, found), note: found.notes,
  hints: { oem_suggestions: found.oem_suggestions, price_estimate: found.price_estimate },
});

/** Two photos of one part: the second card gives its pictures to the one before it. */
export function mergeUp(parts: BatchPart[], index: number): BatchPart[] {
  const above = parts[index - 1];
  const part = parts[index];
  if (!above || !part || above.images.length + part.images.length > 6) return parts;
  return parts.flatMap((p, i) => (i === index ? [] : i === index - 1 ? [{ ...above, images: [...above.images, ...part.images] }] : [p]));
}

/** Fields still to fill before this part can be published. */
export function missingFields(draft: ProductDraft, ar: boolean): string[] {
  const result = productDraftSchema.safeParse(draft);
  if (result.success) return [];
  const names: Record<string, [string, string]> = { name_fr: ['الاسم بالفرنسية', 'nom'], brand: ['الماركة', 'marque'], price: ['الثمن', 'prix'], stock: ['الكمية', 'quantité'], oem: ['رقم OEM غير صحيح', 'référence OEM'] };
  return [...new Set(result.error.issues.map((issue) => names[String(issue.path[0])]?.[ar ? 0 : 1] ?? String(issue.path[0])))];
}

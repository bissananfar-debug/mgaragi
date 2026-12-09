import { describe, expect, it } from 'vitest';
import { parsePublicPageUrl, scannedListingResponseSchema } from '@/lib/page-import';
import { parseFbPosts } from '@/lib/fb-import';
import { galleryFromSpecs, productToDraft } from '@/lib/product-draft';

describe('page and bulk imports', () => {
  it('accepts public http links and rejects local or non-web links', () => {
    expect(parsePublicPageUrl('https://example.com/parts')).toBe('https://example.com/parts');
    expect(() => parsePublicPageUrl('http://localhost:8080/admin')).toThrow();
    expect(() => parsePublicPageUrl('file:///tmp/private')).toThrow();
  });

  it('keeps only valid extracted listings and limits a batch to 20', () => {
    expect(scannedListingResponseSchema.safeParse({ listings: [{ title: 'Filtre', price: 120, phone: '0612345678', description: '', image: '', brand: '', oem: '' }] }).success).toBe(true);
    expect(scannedListingResponseSchema.safeParse({ listings: [{ title: '', price: 0 }] }).success).toBe(false);
    expect(scannedListingResponseSchema.safeParse({ listings: Array.from({ length: 21 }, () => ({ title: 'Filtre', price: 120, phone: '', description: '', image: '', brand: '', oem: '' })) }).success).toBe(false);
  });

  it('parses several pasted ads separated by a dashed line', () => {
    const ads = parseFbPosts('Phare Clio 4\n800 dh\n0612345678\n---\nTurbo Logan\n2500 درهم\n0700112233');
    expect(ads).toHaveLength(2);
    expect(ads[0]?.price).toBe('800');
    expect(ads[1]?.phone).toBe('0700112233');
  });
});

describe('full product editing', () => {
  it('loads every editable product field and preserves gallery images', () => {
    const product = { name_fr: 'Filtre à huile', name_ar: 'فلتر الزيت', brand: 'Mann', oem: '8200768913', condition: 'oem', category: 'engine', price: 90, old_price: 120, stock: 4, vehicle_type: 'car', fits: ['Dacia|Logan'], specs: { gallery: ['one.jpg', 'two.jpg'], description: 'Origine' } };
    expect(productToDraft(product)).toMatchObject({ name_ar: 'فلتر الزيت', old_price: 120, fits: 'Dacia|Logan', description: 'Origine' });
    expect(galleryFromSpecs(product.specs, 'fallback.jpg')).toEqual(['one.jpg', 'two.jpg']);
  });

  it('falls back to the main image when no gallery exists', () => {
    expect(galleryFromSpecs({}, 'main.jpg')).toEqual(['main.jpg']);
    expect(galleryFromSpecs({}, null)).toEqual([]);
  });
});

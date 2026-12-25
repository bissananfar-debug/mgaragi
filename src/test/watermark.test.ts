import { describe, expect, it } from 'vitest';
import { needsUpload } from '@/lib/image-storage';
import { thumbUrl } from '@/lib/thumbs';

const base = 'https://x.supabase.co/storage/v1/object/public/product-images/u/1';

describe('watermarked photos', () => {
  it('processes new and old photos once', () => {
    for (const old of ['data:image/jpeg;base64,AA', `${base}.jpeg`, `${base}-f.jpeg`]) expect(needsUpload(old)).toBe(true);
    for (const done of [`${base}-w-f.jpeg`, `${base}-w.jpeg`, 'https://elsewhere.ma/a.jpg']) expect(needsUpload(done)).toBe(false);
    expect(thumbUrl(`${base}-w-f.jpeg`)).toBe(`${base}-w-t.jpeg`);
  });
});

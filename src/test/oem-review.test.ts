import { describe, expect, it } from 'vitest';
import { classifyOem, collectImages, isOwnStorageUrl } from '@/lib/oem-review';

describe('oem review helpers', () => {
  it('separates missing, made-up and real references', () => {
    expect(classifyOem('')).toBe('missing');
    expect(classifyOem('   ')).toBe('missing');
    expect(classifyOem(null)).toBe('missing');
    for (const fake of ['0', '12', '0000', '12345677789', 'AAAA']) expect(classifyOem(fake), fake).toBe('doubtful');
    for (const real of ['04E 115 561', '81611-30250', '7700 273 369']) expect(classifyOem(real), real).toBe('ok');
  });
  it('collects the main photo then the gallery without duplicates', () => {
    expect(collectImages('https://a/1.jpg', { gallery: ['https://a/1.jpg', 'https://a/2.jpg', 'https://a/3.jpg', 'https://a/4.jpg'] })).toEqual(['https://a/1.jpg', 'https://a/2.jpg', 'https://a/3.jpg']);
    expect(collectImages(null, null)).toEqual([]);
    expect(collectImages(null, { gallery: 'oops' })).toEqual([]);
  });
  it('downloads only from the site storage', () => {
    const base = 'https://abc.supabase.co';
    expect(isOwnStorageUrl('https://abc.supabase.co/storage/v1/object/public/product-images/x.jpg', base)).toBe(true);
    expect(isOwnStorageUrl('http://abc.supabase.co/storage/v1/object/public/x.jpg', base)).toBe(false);
    expect(isOwnStorageUrl('https://evil.example/storage/v1/object/public/x.jpg', base)).toBe(false);
    expect(isOwnStorageUrl('https://abc.supabase.co/rest/v1/products', base)).toBe(false);
    expect(isOwnStorageUrl('not a url', base)).toBe(false);
    expect(isOwnStorageUrl('https://abc.supabase.co/storage/v1/object/public/x.jpg', undefined)).toBe(false);
  });
});

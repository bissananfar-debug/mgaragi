import { describe, expect, it } from 'vitest';
import { lightImages, serveProductImage } from '@/lib/inline-images';

const id = '11111111-1111-1111-1111-111111111111';
const src = 'data:image/jpeg;base64,aGVsbG8=';
const row = { id, image_url: src, specs: { gallery: [src] } };

describe('product images', () => {
  it('replaces embedded photos with links', () => {
    expect(JSON.stringify(lightImages(row))).not.toContain('base64');
  });
  it('serves the photo behind a link', async () => {
    const url = 'http://x' + lightImages(row).image_url;
    const res = await serveProductImage(new Request(url), async () => row);
    expect(await res!.text()).toBe('hello');
  });
});

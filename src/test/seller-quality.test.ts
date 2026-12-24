import { describe, expect, it } from 'vitest';
import { isValidOem } from '@/lib/oem';
import { thumbUrl } from '@/lib/thumbs';
import { buildSitemap } from '@/lib/sitemap';
import { productJsonLd } from '@/lib/product-seo';
import { PRODUCTS } from './fixtures/demo';

describe('OEM references', () => {
  it.each(['', '0', '1', '12', '123', '1234', '0000', 'ABCD', '---'])('rejects %j', v => expect(isValidOem(v)).toBe(false));
  it.each(['8200768913', '5PX-W2254-00', 'JR5-130', 'BP6ES', '195/65R15'])('accepts %s', v => expect(isValidOem(v)).toBe(true));
});
describe('speed and search engines', () => {
  it('points cards at the small copy only when one can exist', () => {
    expect(thumbUrl('/product-image/abc/main')).toBe('/product-image/abc/thumb');
    expect(thumbUrl('https://x.co/storage/v1/object/public/product-images/u/a-f.jpeg')).toBe('https://x.co/storage/v1/object/public/product-images/u/a-t.jpeg');
    expect(thumbUrl('https://elsewhere.example/a-f.jpg')).toBe('https://elsewhere.example/a-f.jpg');
  });
  it('lists parts and stores once', () => {
    const xml = buildSitemap([{ id: 'a', vendor_id: 'v' }, { id: 'b', vendor_id: 'v' }]);
    expect(xml).toContain('https://www.garagima.com/product/a');
    expect(xml.match(/\/store\/v</g)).toHaveLength(1);
  });
  it('cannot be closed by seller text', () => {
    const json = productJsonLd({ ...PRODUCTS[0]!, name: { fr: '</script><script>x', ar: 'x' } });
    expect(json).not.toContain('</script>');
    expect(JSON.parse(json).offers.priceCurrency).toBe('MAD');
  });
});

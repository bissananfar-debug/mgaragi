import { describe, expect, it } from 'vitest';
import { visitPage } from '@/lib/visits';

describe('visit pages', () => {
  it('groups public pages by section and ignores private areas', () => {
    expect(visitPage('/')).toBe('/');
    expect(visitPage('/product/9b2f1c00-0000-0000-0000-000000000000')).toBe('/product');
    expect(visitPage('/catalog')).toBe('/catalog');
    for (const path of ['/admin', '/vendor', '/account/orders', '/invoice/abc', '/auth']) expect(visitPage(path)).toBeNull();
  });
});

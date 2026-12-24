import type { Product } from './data';
import { vendorOf } from './data';
import { isValidOem } from './oem';
import { SITE_URL } from './site';

export const absoluteUrl = (src: string) => (src.startsWith('https://') ? src : `${SITE_URL}${src}`);

// schema.org data so search engines can show price and availability.
export function productJsonLd(p: Product): string {
  const vendor = vendorOf(p);
  const url = `${SITE_URL}/product/${p.id}`;
  return JSON.stringify({
    '@context': 'https://schema.org', '@type': 'Product', name: p.name.fr, url,
    ...(p.brand ? { brand: { '@type': 'Brand', name: p.brand } } : {}),
    ...(isValidOem(p.oem) ? { sku: p.oem, mpn: p.oem } : {}),
    ...(p.image.startsWith('data:') ? {} : { image: absoluteUrl(p.image) }),
    offers: {
      '@type': 'Offer', url, price: p.price, priceCurrency: 'MAD',
      availability: `https://schema.org/${p.stock > 0 ? 'InStock' : 'OutOfStock'}`,
      itemCondition: `https://schema.org/${p.condition === 'used' ? 'UsedCondition' : 'NewCondition'}`,
      seller: { '@type': 'Organization', name: vendor.name },
    },
  // "<" is escaped so seller text can never close the script tag.
  }).replace(/</g, '\\u003c');
}

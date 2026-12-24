import { describe, expect, it } from 'vitest';
import { marketPosition, otherOffers } from '@/lib/price-compare';

const offer = (id: string, vendorId: string, price: number, oem = '04E-115-561', stock = 3) => ({ id, vendorId, price, oem, stock });

describe('price comparison', () => {
  const all = [offer('a', 'v1', 100), offer('b', 'v2', 90, '04e 115 561'), offer('c', 'v3', 120), offer('d', 'v2', 50, '99999'), offer('e', 'v4', 80, '04E115561', 0)];
  it('finds other sellers for the same reference, ignoring formatting and empty stock', () => {
    expect(otherOffers(all, all[0]!).map(o => o.id)).toEqual(['b', 'c']);
  });
  it('reports the position against the cheapest competitor', () => {
    expect(marketPosition(all, all[0]!)).toEqual({ offers: 2, lowest: 90, diff: 10, rank: 2 });
    expect(marketPosition(all, all[1]!)).toEqual({ offers: 2, lowest: 100, diff: -10, rank: 1 });
  });
  it('does not compare short or unique references', () => {
    expect(marketPosition(all, all[3]!)).toBeNull();
    expect(otherOffers([offer('x', 'v1', 1, 'A2'), offer('y', 'v2', 2, 'A2')], offer('x', 'v1', 1, 'A2'))).toEqual([]);
  });
});

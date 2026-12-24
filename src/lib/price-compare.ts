import { normalizeOEM } from './catalog-search';

type Offer = { id: string; oem: string; price: number; vendorId: string; stock: number };

// Very short references ("1", "A2") match unrelated parts, so they are never compared.
const key = (oem: string) => { const normalized = normalizeOEM(oem); return normalized.length >= 5 ? normalized : ''; };

/** Offers from other sellers for the same OEM reference, cheapest first. */
export function otherOffers<T extends Offer>(all: T[], mine: Pick<Offer, 'id' | 'oem' | 'vendorId'>): T[] {
  const wanted = key(mine.oem);
  if (!wanted) return [];
  return all.filter(o => o.id !== mine.id && o.vendorId !== mine.vendorId && o.stock > 0 && key(o.oem) === wanted).sort((a, b) => a.price - b.price);
}

/** Where a listing stands against the other sellers' prices. Null when nobody else sells it. */
export function marketPosition(all: Offer[], mine: Pick<Offer, 'id' | 'oem' | 'vendorId' | 'price'>) {
  const others = otherOffers(all, mine);
  if (!others.length) return null;
  const lowest = others[0]!.price;
  return { offers: others.length, lowest, diff: Math.round((mine.price - lowest) * 100) / 100, rank: 1 + others.filter(o => o.price < mine.price).length };
}

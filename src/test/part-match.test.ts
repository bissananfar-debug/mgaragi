import { describe, expect, it } from 'vitest';
import { carIndex, carsOf } from '@/lib/car-pages';
import type { Product } from '@/lib/data';
import { matchParts, partWords, vehicleIn } from '@/lib/part-match';

const product = (id: string, fr: string, ar: string, extra: Partial<Product> = {}): Product => ({
  id, name: { fr, ar }, brand: 'x', oem: '', price: 100, condition: 'used', category: 'engine', image: '', vendorId: 'v', stock: 1, fits: [], vehicleType: 'car', specs: {}, ...extra,
});
const stock = [
  product('rad', 'Radiateur Dacia Logan', 'رادياتور', { fits: ['Dacia|Logan'] }),
  product('phare', 'Phare avant gauche', 'الضو الأمامي', { oem: '260600097R' }),
  product('clio', 'Radiateur', 'رادياتور', { fits: ['Renault|Clio'] }),
  product('out', 'Radiateur', 'رادياتور', { stock: 0 }),
];
const ids = (list: Product[]) => list.map((p) => p.id);

describe('part matching', () => {
  it('ignores position words and the Arabic article', () => {
    expect(partWords('الرادياتور الأمامي')).toEqual(['رادياتور']);
    expect(partWords('Phare avant gauche')).toEqual(['phare']);
  });
  it('matches the name, drops other cars and sold-out listings', () => {
    expect(ids(matchParts(stock, { names: ['radiateur'], vehicle: 'Dacia Logan 2015' }))).toEqual(['rad']);
    expect(ids(matchParts(stock, { names: ['رادياتور'] }))).toEqual(['rad', 'clio']);
  });
  it('finds a reference even when the name differs', () => {
    expect(ids(matchParts(stock, { names: ['optique'], oems: ['26060-0097R'] }))).toEqual(['phare']);
  });
  it('does not match on a position word alone', () => {
    expect(matchParts(stock, { names: ['porte avant gauche'] })).toEqual([]);
  });
});

describe('car pages', () => {
  it('reads the model from the list or the title', () => {
    expect(vehicleIn('pare choc dacia sandero stepway 2019')).toEqual({ make: 'Dacia', model: 'Sandero Stepway' });
    expect(carsOf({ name: 'Radiateur', fits: ['Dacia|Logan'] })).toEqual(['dacia-logan']);
  });
  it('counts listings per car and city', () => {
    const [first] = carIndex([{ name: 'Phare', fits: ['Dacia|Logan'], city: 'Tanger' }, { name: 'Capot Dacia Logan', fits: [], city: 'inconnue' }]);
    expect(first).toMatchObject({ count: 2, cities: [{ slug: 'tanger', name: 'Tanger', count: 1 }] });
  });
});

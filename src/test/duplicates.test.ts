import { describe, expect, it } from 'vitest';
import { bestToKeep, duplicateGroups } from '@/lib/duplicate-stores';
import { distance, hashPixels } from '@/lib/photo-hash';

describe('duplicate stores', () => {
  const stores = [
    { id: 'a', name: 'Casse Ali', phone: '0612345678', managed_by_admin: true },
    { id: 'b', name: ' casse  ALI ', phone: null, managed_by_admin: true },
    { id: 'c', name: 'Ali Auto', whatsapp: '212612345678', managed_by_admin: false },
    { id: 'd', name: 'Autre', phone: '0700000000' },
  ];
  it('groups by name or number, whatever the writing', () => {
    expect(duplicateGroups(stores).map((g) => g.map((s) => s.id))).toEqual([['a', 'b', 'c']]);
  });
  it('keeps the seller’s own store first', () => {
    expect(bestToKeep(stores.slice(0, 3), { a: 9 }).id).toBe('c');
    expect(bestToKeep(stores.slice(0, 2), { b: 9 }).id).toBe('b');
  });
});

describe('photo fingerprints', () => {
  const picture = Array.from({ length: 272 }, (_, i) => (i * 73) % 251);
  it('stays close when brightness shifts, and ignores flat pictures', () => {
    const a = hashPixels(picture)!;
    expect(a).toMatch(/^[0-9a-f]{64}$/);
    expect(distance(a, hashPixels(picture.map((v) => v + 5))!)).toBeLessThanOrEqual(22);
    expect(distance(a, hashPixels([...picture].reverse())!)).toBeGreaterThan(22);
    expect(hashPixels(new Array(272).fill(200))).toBeNull();
  });
});

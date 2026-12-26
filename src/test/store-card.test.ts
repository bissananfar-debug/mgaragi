import { describe, expect, it } from 'vitest';
import { isValidSlug, toSlug } from '@/lib/store-card';

describe('store link', () => {
  it('turns a shop name into a link name', () => {
    expect(toSlug('Garage Amine & Fils é')).toBe('garage-amine-fils-e');
    expect(toSlug('متجر')).toBe('');
    expect(isValidSlug('garage-amine')).toBe(true);
    for (const bad of ['ab', '-abc', 'A B', 'x'.repeat(41)]) expect(isValidSlug(bad)).toBe(false);
  });
});

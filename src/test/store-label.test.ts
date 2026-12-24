import { expect, it } from 'vitest';
import { storeLabel } from '@/lib/store-label';

it('shows name, city and phone, and says when the phone is missing', () => {
  expect(storeLabel({ name: 'Atlas', city: 'Fès', phone: '0600000000' }, true)).toBe('Atlas · Fès · \u20660600000000\u2069');
  expect(storeLabel({ name: 'Atlas', city: 'Fès', phone: '', whatsapp: '212600000000' }, false)).toContain('212600000000');
  expect(storeLabel({ name: 'Atlas', city: 'Fès' }, true)).toBe('Atlas · Fès · بدون هاتف');
});

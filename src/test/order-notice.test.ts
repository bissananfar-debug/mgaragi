import { expect, it } from 'vitest';
import { orderNotices } from '@/lib/order-notice';
import { matchesStore } from '@/lib/store-label';

const line = (vendor_id: string, name: string, vendor_status = 'pending') => ({ vendor_id, name, qty: 1, vendor_status });

it('sends each store only its own open lines', () => {
  const notices = orderNotices('GR-1', [line('a', 'Filtre'), line('b', 'Disque'), line('a', 'Bougie', 'rejected')], [{ id: 'a', name: 'Atlas', phone: '0612345678' }, { id: 'b', name: 'Rif' }]);
  const text = decodeURIComponent(notices[0]!.href);
  expect(text).toContain('wa.me/212612345678');
  expect(text).toContain('Filtre');
  expect(text).not.toContain('Disque');
  expect(text).not.toContain('Bougie');
  expect(notices[1]!.href).toBe('');
});

it('finds a store by name or by any way of writing its number', () => {
  const store = { name: 'Atlas Auto', city: 'Fès', phone: '06 12 34 56 78' };
  for (const q of ['atlas', 'fès', '0612345678', '+212 612 34', '٠٦١٢']) expect(matchesStore(store, q)).toBe(true);
  expect(matchesStore(store, '0700')).toBe(false);
  expect(matchesStore(store, 'rif')).toBe(false);
});

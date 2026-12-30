import { describe, expect, it } from 'vitest';
import { matchesOrder } from './order-search';

const order = { code: 'PM-ABC123', buyer_name: 'Ahmed', phone: '06 11 22 33 44', city: 'Rabat' };

describe('order search', () => {
  it('finds by code, name and phone in either form', () => {
    for (const q of ['', 'abc1', 'ahm', 'rabat', '0611223344', '+212 611 22', '1122']) expect(matchesOrder(order, q)).toBe(true);
    for (const q of ['zzz', '0699', 'PM-999']) expect(matchesOrder(order, q)).toBe(false);
  });
});

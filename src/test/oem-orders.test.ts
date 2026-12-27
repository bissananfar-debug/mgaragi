import { describe, expect, it } from 'vitest';
import { isAcceptableOem, isValidOem } from '@/lib/oem';
import { buyerNotice } from '@/lib/order-notice';
import { partKey } from '@/lib/bulk-import';

export const FAKE = ['12345677789', '1234556789', '6612345678', '65432', '8765', '6543', '33456', '6654', '0000', '12', '1234'];
export const REAL = ['8200768913', '1109AY', '7701207795', '04465-33471', '90915YZZD4', '1K0698151', 'A2048200161', 'DW10F', '1112', '9467655', '03L115561'];

describe('part references', () => {
  it('refuses made-up numbers and keeps real ones', () => {
    for (const x of FAKE) expect(isValidOem(x), x).toBe(false);
    for (const x of REAL) expect(isValidOem(x), x).toBe(true);
  });
  it('accepts no reference at all', () => {
    expect(isAcceptableOem('')).toBe(true);
    expect(isAcceptableOem('  ')).toBe(true);
    expect(isAcceptableOem('12345')).toBe(false);
  });
  it('does not treat two different parts without a reference as one', () => {
    expect(partKey({ name_fr: 'Phare', oem: '', price: 100 })).not.toBe(partKey({ name_fr: 'Phare', oem: '', price: 250 }));
    expect(partKey({ name_fr: 'Phare', oem: '', price: '100.00' })).toBe(partKey({ name_fr: 'phare', oem: '', price: 100 }));
  });
  it('asks the buyer to confirm a new order', () => {
    const href = buyerNotice({ code: 'GA-1', buyer: 'Ali', phone: '0612345678', part: 'Phare', qty: 1, status: 'pending', store: 'S', origin: 'https://x.test' });
    expect(decodeURIComponent(href)).toContain('المرجو تأكيده');
  });
});

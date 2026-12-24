import { describe, expect, it } from 'vitest';
import { invoiceLink, vatBreakdown, whatsappNumber } from '@/lib/invoice';

describe('invoice helpers', () => {
  it('splits a tax-inclusive total', () => {
    expect(vatBreakdown(120, 20)).toEqual({ net: 100, vat: 20 });
    expect(vatBreakdown(335, 0)).toEqual({ net: 335, vat: 0 });
  });
  it('builds WhatsApp numbers for Moroccan phones', () => {
    expect(whatsappNumber('0612345678')).toBe('212612345678');
    expect(whatsappNumber('+212 6 12 34 56 78')).toBe('212612345678');
  });
  it('builds the private link', () => { expect(invoiceLink('https://garagima.com', 'abc')).toBe('https://garagima.com/invoice/abc'); });
});

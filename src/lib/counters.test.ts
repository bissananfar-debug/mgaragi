import { describe, expect, it } from 'vitest';
import { normalizeCounters } from './counters';

describe('home counters', () => {
  it('cleans admin input', () => {
    expect(normalizeCounters({ offlineSales: 12.9 })).toMatchObject({ show: true, offlineSales: 12, ambition: false });
    expect(normalizeCounters({ show: false, offlineSales: -3 })).toMatchObject({ show: false, offlineSales: 0 });
    expect(normalizeCounters({ ambition: true, targets: { parts: '5000', sales: -1 } }).targets).toEqual({ parts: 5000, stores: 0, sellers: 0, sales: 0 });
  });
});

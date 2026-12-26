import { describe, expect, it } from 'vitest';
import { dialMax, normalizeCounters } from './counters';

describe('home counters', () => {
  it('cleans admin input', () => {
    const c = normalizeCounters({ goals: { parts: '1500', stores: -4, sales: 'x' }, offlineSales: 12.9 });
    expect(c.goals).toEqual({ parts: 1500, stores: 0, sellers: 0, sales: 0 });
    expect(c.offlineSales).toBe(12);
    expect(c.show).toBe(true);
  });
  it('keeps the needle inside the dial', () => {
    expect(dialMax(40, 500)).toBe(500);
    for (const v of [0, 3, 99, 8950, 142580]) expect(dialMax(v, 0)).toBeGreaterThan(v);
  });
});

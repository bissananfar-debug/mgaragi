import { describe, expect, it } from 'vitest';
import { aftermarketWarning, CONDITION_HELP, likelyAftermarket } from '@/lib/condition-help';
import { canonicalRedirect } from '@/lib/site';

describe('condition help', () => {
  it('recognises aftermarket brands whatever the spelling', () => {
    for (const brand of ['LuK', ' luk ', 'VALEO', 'Mann-Filter', 'Lemförder']) expect(likelyAftermarket(brand)).toBe(true);
    for (const brand of ['Renault', 'Toyota', 'Dacia', '']) expect(likelyAftermarket(brand)).toBe(false);
  });
  it('warns only when an aftermarket brand is marked as original', () => {
    expect(aftermarketWarning('oem', 'LuK', false)).toContain('Adaptable');
    expect(aftermarketWarning('oem', 'LuK', true)).toContain('بديل');
    expect(aftermarketWarning('adaptable', 'LuK', false)).toBe('');
    expect(aftermarketWarning('oem', 'Renault', false)).toBe('');
  });
  it('explains every condition in both languages', () => {
    for (const key of ['oem', 'adaptable', 'used'] as const) { expect(CONDITION_HELP[key].ar.length).toBeGreaterThan(10); expect(CONDITION_HELP[key].fr.length).toBeGreaterThan(10); }
  });
});

describe('canonical host', () => {
  it('sends the apex domain to www and leaves other hosts alone', () => {
    const moved = canonicalRedirect(new Request('https://garagima.com/product/abc?x=1'))!;
    expect(moved.status).toBe(301);
    expect(moved.headers.get('location')).toBe('https://www.garagima.com/product/abc?x=1');
    expect(canonicalRedirect(new Request('https://www.garagima.com/'))).toBeNull();
    expect(canonicalRedirect(new Request('https://mgaragi.bissananfar.workers.dev/'))).toBeNull();
  });
});

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Every tab listed in the admin page must have a matching content branch.
describe('admin tabs', () => {
  it('renders content for each tab key', () => {
    const source = readFileSync('src/routes/_authenticated/admin.tsx', 'utf-8');
    const keys = [...source.matchAll(/\['([a-z]+)',\s*ar\?/g)].map(m => m[1]!);
    expect(keys).toContain('support');
    for (const key of keys) expect(source, `tab "${key}"`).toContain(`tab==='${key}'`);
  });
});

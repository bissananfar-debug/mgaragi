import { describe, expect, it } from 'vitest';
import { TEMPLATE_CSV, parseTable, partKey, tableFromText, tableFromXlsx } from '@/lib/bulk-import';
import { XLSX_BASE64 } from './bulk-import.fixture';

describe('bulk import', () => {
  it('reads the template it offers', () => {
    const rows = parseTable(tableFromText(TEMPLATE_CSV))!;
    expect(rows.map((r) => r.draft?.category)).toEqual(['brakes', 'electric']);
    expect(rows[1]!.draft).toMatchObject({ price: 650, condition: 'used', fits: 'Renault Clio 3' });
  });
  it('reads cells pasted from Excel and quoted CSV', () => {
    expect(tableFromText('a\tb\n1\t2')).toEqual([['a', 'b'], ['1', '2']]);
    expect(tableFromText('nom,prix\n"Phare, gauche ""LED""",10')[1]).toEqual(['Phare, gauche "LED"', '10']);
  });
  it('reads a real .xlsx file and explains rejected rows', async () => {
    const bytes = Uint8Array.from(atob(XLSX_BASE64), (c) => c.charCodeAt(0));
    const rows = parseTable(await tableFromXlsx(bytes))!;
    expect(rows[0]!.draft).toMatchObject({ name_fr: 'Filtre à huile', price: 45.5, oem: '7700274177', stock: 3, category: 'engine' });
    expect(rows[1]!.draft).toMatchObject({ name_ar: 'مصباح أمامي', brand: 'Autre', stock: 1, condition: 'used' });
    expect(rows[2]).toMatchObject({ error: 'oem', line: 6 });
  });
  it('needs a header row and recognises the same part again', () => {
    expect(parseTable([['x', 'y']])).toBeNull();
    expect(partKey({ name_fr: ' Filtre  A ', oem: '77 00-1' })).toBe(partKey({ name_fr: 'filtre a', oem: '77001' }));
  });
});

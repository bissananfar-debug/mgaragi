import { describe, expect, it } from 'vitest';
import { TEMPLATE_CSV, parseTable, partKey, tableFromText, readXlsx } from '@/lib/bulk-import';
import { XLSX_BASE64, XLSX_PHOTOS_BASE64 } from './bulk-import.fixture';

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
    const rows = parseTable((await readXlsx(bytes)).table)!;
    expect(rows[0]!.draft).toMatchObject({ name_fr: 'Filtre à huile', price: 45.5, oem: '7700274177', stock: 3, category: 'engine' });
    expect(rows[1]!.draft).toMatchObject({ name_ar: 'مصباح أمامي', brand: 'Autre', stock: 1, condition: 'used' });
    expect(rows[2]).toMatchObject({ line: 6, draft: { oem: '' } });
  });
  it('finds the pictures placed beside each part', async () => {
    const bytes = Uint8Array.from(atob(XLSX_PHOTOS_BASE64), (c) => c.charCodeAt(0));
    const { images } = await readXlsx(bytes);
    expect([...images].map(([line, list]) => [line, list.map((i) => i.type)])).toEqual([[2, ['image/png', 'image/jpeg']], [3, ['image/png']]]);
    expect(images.get(2)![0]!.bytes.slice(1, 4)).toEqual(new Uint8Array([80, 78, 71]));
  });
  it('needs a header row and recognises the same part again', () => {
    expect(parseTable([['x', 'y']])).toBeNull();
    expect(partKey({ name_fr: ' Filtre  A ', oem: '77 00-1' })).toBe(partKey({ name_fr: 'filtre a', oem: '77001' }));
  });
});

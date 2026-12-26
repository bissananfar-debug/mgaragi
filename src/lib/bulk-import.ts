// Many parts at once from an Excel (.xlsx), CSV or pasted table.
import { emptyDraft, productDraftSchema, type ProductDraft } from './product-draft';
import { CATEGORIES } from './data';
import { isValidOem } from './oem';

export const MAX_ROWS = 500;

const COLUMNS = {
  name_fr: ['الاسم', 'اسم القطعة', 'nom', 'désignation', 'designation', 'name'],
  price: ['السعر', 'الثمن', 'prix', 'price'],
  oem: ['oem', 'المرجع', 'رقم القطعة', 'référence', 'reference', 'ref'],
  brand: ['الماركة', 'marque', 'brand'],
  stock: ['الكمية', 'المخزون', 'stock', 'quantité', 'quantite', 'qte'],
  category: ['الفئة', 'catégorie', 'categorie', 'category'],
  condition: ['الحالة', 'état', 'etat', 'condition'],
  fits: ['السيارات', 'السيارات المتوافقة', 'véhicules', 'vehicules', 'compatibilité'],
  description: ['الوصف', 'description'],
} as const;
type Column = keyof typeof COLUMNS;

export const TEMPLATE_CSV = '\uFEFF' + [
  'الاسم;السعر;OEM;الماركة;الكمية;الفئة;الحالة;السيارات;الوصف',
  'Plaquettes de frein avant;180;410608481R;Renault;4;الفرامل;جديد;Dacia Logan, Dacia Sandero;',
  'Alternateur;650;8200660034;Valeo;1;الكهرباء;مستعمل;Renault Clio 3;ضمان التجربة',
].join('\r\n');

/** CSV (; or ,) and text pasted from Excel (tabs). */
export function tableFromText(text: string): string[][] {
  const clean = text.replace(/^\uFEFF/, '');
  const first = clean.split(/\r?\n/, 1)[0] ?? '';
  const delimiter = first.includes('\t') ? '\t' : first.split(';').length >= first.split(',').length ? ';' : ',';
  const rows: string[][] = [[]];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < clean.length; i++) {
    const c = clean[i]!;
    if (quoted) {
      if (c !== '"') cell += c;
      else if (clean[i + 1] === '"') { cell += '"'; i++; }
      else quoted = false;
    } else if (c === '"' && !cell) quoted = true;
    else if (c === delimiter) { rows.at(-1)!.push(cell); cell = ''; }
    else if (c === '\n') { rows.at(-1)!.push(cell); cell = ''; rows.push([]); }
    else if (c !== '\r') cell += c;
  }
  rows.at(-1)!.push(cell);
  return rows;
}

// An .xlsx file is a zip of XML files; only the first sheet and the shared texts are needed.
async function unzip(data: Uint8Array<ArrayBuffer>, wanted: (name: string) => boolean): Promise<Map<string, string>> {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  let end = data.length - 22;
  while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw new Error('not a zip');
  const files = new Map<string, string>();
  let at = view.getUint32(end + 16, true);
  for (let n = view.getUint16(end + 10, true); n > 0; n--) {
    const method = view.getUint16(at + 10, true);
    const size = view.getUint32(at + 20, true);
    const nameLength = view.getUint16(at + 28, true);
    const local = view.getUint32(at + 42, true);
    const name = new TextDecoder().decode(data.subarray(at + 46, at + 46 + nameLength));
    at += 46 + nameLength + view.getUint16(at + 30, true) + view.getUint16(at + 32, true);
    if (!wanted(name)) continue;
    const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
    const body = data.slice(start, start + size);
    const stream = method === 0 ? new Response(body).body! : new Response(body).body!.pipeThrough(new DecompressionStream('deflate-raw'));
    files.set(name, await new Response(stream).text());
  }
  return files;
}

export async function tableFromXlsx(data: Uint8Array<ArrayBuffer>): Promise<string[][]> {
  const files = await unzip(data, (name) => name === 'xl/sharedStrings.xml' || /^xl\/worksheets\/sheet\d+\.xml$/.test(name));
  const xml = (text: string) => new DOMParser().parseFromString(text, 'application/xml');
  const texts = (node: Element) => Array.from(node.getElementsByTagName('t'), (t) => t.textContent ?? '').join('');
  const shared = files.has('xl/sharedStrings.xml') ? Array.from(xml(files.get('xl/sharedStrings.xml')!).getElementsByTagName('si'), texts) : [];
  const sheet = [...files.keys()].filter((n) => n.startsWith('xl/worksheets/')).sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))[0];
  if (!sheet) throw new Error('no sheet');
  // Excel leaves empty rows out of the file: keep its row numbers so errors point at the right line.
  const table: string[][] = [];
  for (const row of Array.from(xml(files.get(sheet)!).getElementsByTagName('row'))) {
    const at = Number(row.getAttribute('r')) - 1;
    if (at >= 5000) break;
    const cells: string[] = [];
    for (const cell of Array.from(row.getElementsByTagName('c'))) {
      const letters = /^[A-Z]+/.exec(cell.getAttribute('r') ?? '')?.[0];
      const column = letters ? [...letters].reduce((n, l) => n * 26 + l.charCodeAt(0) - 64, 0) - 1 : cells.length;
      if (column > 50) continue;
      const type = cell.getAttribute('t');
      const value = cell.getElementsByTagName('v')[0]?.textContent ?? '';
      // Long references typed as numbers can be stored as 7.7E+12.
      cells[column] = type === 's' ? shared[Number(value)] ?? '' : type === 'inlineStr' ? texts(cell) : !type && /e\+?\d+$/i.test(value) ? String(Number(value)) : value;
    }
    table[at >= 0 ? at : table.length] = Array.from(cells, (c) => c ?? '');
  }
  return Array.from(table, (row) => row ?? []);
}

const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');
const number = (s: string) => {
  const t = s.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660)).replace(/(dh|mad|درهم)/gi, '').replace(/\s/g, '').replace(',', '.');
  return t === '' ? NaN : Number(t);
};

function categoryOf(value: string): ProductDraft['category'] {
  const v = norm(value);
  const found = CATEGORIES.find((c) => [c.id, c.fr, c.ar].some((label) => norm(label) === v));
  return found?.id ?? 'accessories';
}
function conditionOf(value: string): ProductDraft['condition'] {
  const v = norm(value);
  if (/مستعمل|used|occasion/.test(v)) return 'used';
  if (/أصلي|اصلي|oem|origine/.test(v)) return 'oem';
  return 'adaptable';
}

export type ImportRow = { line: number; name: string } & ({ draft: ProductDraft; error?: undefined } | { draft?: undefined; error: 'name' | 'price' | 'oem' | 'other' });

/** `null` when no header row with a name and a price column is found. */
export function parseTable(table: string[][]): ImportRow[] | null {
  let header = -1;
  let index: Partial<Record<Column, number>> = {};
  for (let r = 0; r < Math.min(10, table.length) && header < 0; r++) {
    index = {};
    table[r]!.forEach((cell, i) => {
      const key = (Object.keys(COLUMNS) as Column[]).find((k) => (COLUMNS[k] as readonly string[]).includes(norm(cell)));
      if (key && index[key] === undefined) index[key] = i;
    });
    if (index.name_fr !== undefined && index.price !== undefined) header = r;
  }
  if (header < 0) return null;
  const rows: ImportRow[] = [];
  for (let r = header + 1; r < table.length && rows.length < MAX_ROWS; r++) {
    const get = (key: Column) => (index[key] === undefined ? '' : (table[r]![index[key]!] ?? '').trim());
    if (table[r]!.every((c) => !c.trim())) continue;
    const name = get('name_fr');
    const line = r + 1;
    const price = number(get('price'));
    const stock = number(get('stock'));
    const category = categoryOf(get('category'));
    const result = productDraftSchema.safeParse({
      ...emptyDraft,
      name_fr: name,
      name_ar: /[\u0600-\u06FF]/.test(name) ? name : '',
      price,
      oem: get('oem'),
      brand: get('brand') || 'Autre',
      stock: Number.isFinite(stock) ? Math.max(0, Math.floor(stock)) : 1,
      category,
      vehicle_type: category === 'moto' ? 'moto' : 'car',
      condition: conditionOf(get('condition')),
      fits: get('fits'),
      description: get('description'),
    });
    if (result.success) rows.push({ line, name, draft: result.data });
    else rows.push({ line, name, error: name.length < 2 ? 'name' : !(price > 0) ? 'price' : !isValidOem(get('oem')) ? 'oem' : 'other' });
  }
  return rows;
}

export const partKey = (p: { name_fr: string; oem: string }) => `${norm(p.name_fr)}|${p.oem.replace(/[^\p{L}\p{N}]/gu, '').toUpperCase()}`;

// Finds the photo of the generation built in a given year, from the infoboxes of a model's Wikipedia article.

/** `first` is the first year whose cars are mostly this generation: a launch late in a year counts from the next one. */
export type Generation = { file: string; from: number; to: number; first: number };

const PRESENT = 9999;
// Body variants and specials that must not stand in for the everyday car.
const VARIANT = /\b(mcv|estate|wagon|break|pick-?up|van|coup[ée]|cabriolet|convertible|concept|sport|rs|gti|rallye?|cup)\b/i;

/** The infoboxes of one piece of wikitext, each split into its top-level fields. */
function infoboxes(text: string): Array<Record<string, string>> {
  const boxes: Array<Record<string, string>> = [];
  const start = /\{\{\s*Infobox[ _](?:automobile|motorcycle|electric vehicle)/gi;
  for (let found = start.exec(text); found; found = start.exec(text)) {
    let depth = 0;
    let part = '';
    const parts: string[] = [];
    for (let i = found.index; i < text.length; i++) {
      const pair = text.slice(i, i + 2);
      if (pair === '{{' || pair === '[[') { depth++; part += pair; i++; continue; }
      if (pair === '}}' || pair === ']]') { depth--; if (!depth) break; part += pair; i++; continue; }
      if (text[i] === '|' && depth === 1) { parts.push(part); part = ''; continue; }
      part += text[i];
    }
    parts.push(part);
    boxes.push(Object.fromEntries(parts.slice(1).flatMap((field) => {
      const at = field.indexOf('=');
      return at < 0 ? [] : [[field.slice(0, at).trim().toLowerCase(), field.slice(at + 1).trim()]];
    })));
  }
  return boxes;
}

function readBox(box: Record<string, string>): Generation | null {
  if (VARIANT.test(box['name'] ?? '')) return null;
  const file = /([^[\]|={}:\n]+\.(?:jpe?g|png|webp))/i.exec(box['image'] ?? '')?.[1]?.trim();
  const built = mainMarket(box['production'] || box['model_years'] || '');
  const years = (built.match(/\b(?:19|20)\d\d\b/g) ?? []).map(Number);
  if (!file || !years.length) return null;
  const from = Math.min(...years);
  const late = /\b(?:October|November|December)\s+(?:19|20)\d\d/i.exec(built);
  const first = late && late.index === built.search(/\b(?:January|February|March|April|May|June|July|August|September|October|November|December)\b/i) ? from + 1 : from;
  return { file, from, first, to: /present/i.test(built) ? PRESENT : Math.max(...years) };
}

/** Articles list one line per country, the home market first; later lines (licence builds) would stretch the years. */
function mainMarket(production: string): string {
  const flat = production
    .replace(/\{\{\s*(?:start date|nowrap|dts)[^|{}]*\|([^{}]*)\}\}/gi, '$1')
    .replace(/\{\{\s*(?:ubl|unbulleted list|plainlist)\s*\|?/gi, '');
  return flat.split(/<br\s*\/?>|\||\n/i).find((line) => /\b(?:19|20)\d\d\b/.test(line)) ?? '';
}

export function readGenerations(wikitext: string): Generation[] {
  const clean = wikitext.replace(/<!--[\s\S]*?-->/g, '').replace(/<ref[^>]*\/>/gi, '').replace(/<ref[\s\S]*?<\/ref>/gi, '');
  // One per main section: the first box there is the generation itself, later ones are its variants.
  const found = clean.split(/^(?===[^=])/m).flatMap((section) => {
    const first = infoboxes(section).map(readBox).find((g) => g !== null);
    return first ? [first] : [];
  });
  // A box covering all the others is the overview of the whole model, not a generation.
  return found.filter((g) => found.length < 3 || !found.every((o) => g.from <= o.from && g.to >= o.to));
}

/** The newest generation already in production that year. */
export function generationFor(list: Generation[], year: number): Generation | null {
  return list.filter((g) => year >= g.first && year <= g.to).sort((a, b) => b.first - a.first || a.to - b.to)[0] ?? null;
}

export const yearsLabel = (g: Generation, ar: boolean) => `${g.from}–${g.to === PRESENT ? (ar ? 'الآن' : 'aujourd’hui') : g.to}`;

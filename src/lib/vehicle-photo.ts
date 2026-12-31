// A real photo of a model, taken from its Wikipedia article (free, no key, free-licence images only).
import { generationFor, readGenerations, type Generation } from './vehicle-generation';

const TITLES: Record<string, string> = {
  'Mercedes-Benz|190 (W201)': 'Mercedes-Benz W201',
  'Mercedes-Benz|Classe A': 'Mercedes-Benz A-Class',
  'Mercedes-Benz|Classe C': 'Mercedes-Benz C-Class',
  'Mercedes-Benz|Classe E': 'Mercedes-Benz E-Class',
  'Mercedes-Benz|Classe CLA': 'Mercedes-Benz CLA',
  'Mazda|Mazda 2': 'Mazda2',
  'Mazda|Mazda 3': 'Mazda3',
  'BYD|Atto3': 'BYD Atto 3',
  'MG|MG5': 'MG 5',
  'Peugeot|206+': 'Peugeot 206',
  'Renault|R4': 'Renault 4',
  'Nissan|Pick-up': 'Nissan Navara',
};

export function photoTitle(make: string, model: string): string {
  const fixed = TITLES[`${make}|${model}`];
  if (fixed) return fixed;
  const series = make === 'BMW' ? /^Série (\d)$/.exec(model) : null;
  if (series) return `BMW ${series[1]} Series`;
  // Scooters are listed by engine size ("NMAX 155"), but the article covers the whole model.
  if (make === 'Yamaha') {
    const name = model.replace(/^(NMAX|T-Max|X-Max) \d+$/, '$1').replace('T-Max', 'TMAX').replace('X-Max', 'XMAX');
    return `${make} ${name}`;
  }
  return `${make} ${model}`;
}

export type VehiclePhoto = { src: string; page: string; generation?: Generation };

const FROM_WIKIMEDIA = /^https:\/\/(thumb|upload)\.wikimedia\.org\//;

async function ask<T>(params: Record<string, string>): Promise<T> {
  const query = new URLSearchParams({ format: 'json', origin: '*', redirects: '1', ...params });
  const response = await fetch(`https://en.wikipedia.org/w/api.php?${query}`);
  if (!response.ok) throw new Error('photo unavailable');
  return (await response.json()) as T;
}

type Answer = { query?: { pages?: Record<string, { title?: string; pageimage?: string; thumbnail?: { source?: string } }> } };

const plain = (text: string) => text.normalize('NFD').replace(/[^a-z0-9]/gi, '').toLowerCase();

/** Reads Wikipedia's answer. Returns null rather than risk showing something that is not the vehicle. */
export function readPhoto(answer: Answer, make: string): VehiclePhoto | null {
  const page = Object.values(answer.query?.pages ?? {})[0];
  const src = page?.thumbnail?.source;
  const file = page?.pageimage;
  // Thumbnails come from thumb.wikimedia.org, originals from upload.wikimedia.org.
  if (!src || !FROM_WIKIMEDIA.test(src) || !file || /\.svg$|logo|emblem|badge/i.test(file)) return null;
  // A redirect to an unrelated article (a town, a person) must not be shown as the car.
  if (!isAbout(page?.title, make)) return null;
  return { src, page: `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(file)}` };
}

const isAbout = (title: string | undefined, make: string) => plain(title ?? '').includes(plain(make.split(/[ -]/)[0] ?? make));

type Parsed = { parse?: { title?: string; wikitext?: { '*'?: string } } };
type Info = { query?: { pages?: Record<string, { imagerepository?: string; imageinfo?: Array<{ thumburl?: string; descriptionurl?: string }> }> } };

/** The photo of the generation built that year, or null when the article does not say. */
async function generationPhoto(make: string, model: string, year: number): Promise<VehiclePhoto | null> {
  const article = await ask<Parsed>({ action: 'parse', prop: 'wikitext', page: photoTitle(make, model) });
  if (!isAbout(article.parse?.title, make)) return null;
  const generation = generationFor(readGenerations(article.parse?.wikitext?.['*'] ?? ''), year);
  if (!generation) return null;
  const answer = await ask<Info>({ action: 'query', prop: 'imageinfo', iiprop: 'url', iiurlwidth: '500', titles: `File:${generation.file}` });
  const file = Object.values(answer.query?.pages ?? {})[0];
  const info = file?.imageinfo?.[0];
  // "shared" means the file lives on Wikimedia Commons, where only free images are kept.
  if (file?.imagerepository !== 'shared' || !info?.thumburl || !FROM_WIKIMEDIA.test(info.thumburl) || !info.descriptionurl) return null;
  return { src: info.thumburl, page: info.descriptionurl, generation };
}

export async function fetchVehiclePhoto(make: string, model: string, year?: number | undefined): Promise<VehiclePhoto | null> {
  if (year) {
    const exact = await generationPhoto(make, model, year).catch(() => null);
    if (exact) return exact;
  }
  const answer = await ask<Answer>({ action: 'query', prop: 'pageimages', piprop: 'thumbnail|name', pithumbsize: '500', pilicense: 'free', titles: photoTitle(make, model) });
  return readPhoto(answer, make);
}

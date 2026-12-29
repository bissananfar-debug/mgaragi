// A real photo of a model, taken from its Wikipedia article (free, no key, free-licence images only).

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

export type VehiclePhoto = { src: string; page: string };

type Answer = { query?: { pages?: Record<string, { title?: string; pageimage?: string; thumbnail?: { source?: string } }> } };

const plain = (text: string) => text.normalize('NFD').replace(/[^a-z0-9]/gi, '').toLowerCase();

/** Reads Wikipedia's answer. Returns null rather than risk showing something that is not the vehicle. */
export function readPhoto(answer: Answer, make: string): VehiclePhoto | null {
  const page = Object.values(answer.query?.pages ?? {})[0];
  const src = page?.thumbnail?.source;
  const file = page?.pageimage;
  // Thumbnails come from thumb.wikimedia.org, originals from upload.wikimedia.org.
  if (!src || !/^https:\/\/(thumb|upload)\.wikimedia\.org\//.test(src) || !file || /\.svg$|logo|emblem|badge/i.test(file)) return null;
  // A redirect to an unrelated article (a town, a person) must not be shown as the car.
  if (!plain(page?.title ?? '').includes(plain(make.split(/[ -]/)[0] ?? make))) return null;
  return { src, page: `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(file)}` };
}

export async function fetchVehiclePhoto(make: string, model: string): Promise<VehiclePhoto | null> {
  const params = new URLSearchParams({
    action: 'query', format: 'json', origin: '*', redirects: '1',
    prop: 'pageimages', piprop: 'thumbnail|name', pithumbsize: '500', pilicense: 'free',
    titles: photoTitle(make, model),
  });
  const response = await fetch(`https://en.wikipedia.org/w/api.php?${params}`);
  if (!response.ok) throw new Error('photo unavailable');
  return readPhoto((await response.json()) as Answer, make);
}

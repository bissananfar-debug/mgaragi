import { normalizeText } from "./catalog-search";
import { CITIES } from "./data";
import { vehicleIn } from "./part-match";
import { CATALOG } from "./vehicles";

/** Pages such as /pieces/dacia-logan/tanger: only what a listing and its store really declare. */
export const slug = (text: string) => normalizeText(text).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export type Car = { slug: string; make: string; model: string };
export type Listing = { name: string; fits: string[]; city: string };

let cars: Map<string, Car> | null = null;
function allCars() {
  cars ??= new Map(Object.entries(CATALOG).flatMap(([make, models]) => Object.keys(models).map((model) => {
    const car = { slug: slug(`${make} ${model}`), make, model };
    return [car.slug, car] as const;
  })));
  return cars;
}
export const carBySlug = (value: string) => allCars().get(value) ?? null;
export const cityBySlug = (value: string) => Object.values(CITIES).flat().find((city) => slug(city) === value) ?? null;

/** Cars a listing names, in its vehicle list or in its title. */
export function carsOf(listing: Pick<Listing, "name" | "fits">): string[] {
  const found = [...listing.fits, listing.name].flatMap((text) => {
    const [make, model] = text.split("|");
    const car = model ? { make: make!.trim(), model: model.trim() } : vehicleIn(text);
    return car ? [slug(`${car.make} ${car.model}`)] : [];
  });
  return [...new Set(found)].filter((s) => allCars().has(s));
}

export type CarIndex = { car: Car; count: number; cities: { slug: string; name: string; count: number }[] }[];

export function carIndex(listings: Listing[]): CarIndex {
  const byCar = new Map<string, { count: number; cities: Map<string, number> }>();
  for (const listing of listings) {
    const city = cityBySlug(slug(listing.city));
    for (const key of carsOf(listing)) {
      const entry = byCar.get(key) ?? { count: 0, cities: new Map<string, number>() };
      entry.count++;
      if (city) entry.cities.set(city, (entry.cities.get(city) ?? 0) + 1);
      byCar.set(key, entry);
    }
  }
  return [...byCar].map(([key, { count, cities }]) => ({
    car: allCars().get(key)!,
    count,
    cities: [...cities].map(([name, n]) => ({ slug: slug(name), name, count: n })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)),
  })).sort((a, b) => b.count - a.count || a.car.slug.localeCompare(b.car.slug));
}

export const carPaths = (listings: Listing[]) =>
  carIndex(listings).flatMap(({ car, cities }) => [`/pieces/${car.slug}`, ...cities.map((c) => `/pieces/${car.slug}/${c.slug}`)]);

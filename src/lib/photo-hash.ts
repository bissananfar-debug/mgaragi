import { supabase } from "@/integrations/supabase/client";

export const SAME_PHOTO = 22;

/** 256-bit "difference hash" of a 17×16 grey copy. Null for a flat picture, which would match any other flat one. */
export function hashPixels(gray: ArrayLike<number>): string | null {
  let hex = "";
  let bits = 0;
  let edges = 0;
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const left = gray[y * 17 + x]!;
      const right = gray[y * 17 + x + 1]!;
      const bit = left > right + 2 ? 1 : 0;
      if (Math.abs(left - right) > 3) edges++;
      bits = (bits << 1) | bit;
      if (x % 4 === 3) { hex += bits.toString(16); bits = 0; }
    }
  }
  return edges < 12 ? null : hex;
}

export function distance(a: string, b: string): number {
  let n = 0;
  for (let i = 0; i < 64; i++) {
    let x = parseInt(a[i]!, 16) ^ parseInt(b[i]!, 16);
    for (; x; x &= x - 1) n++;
  }
  return n;
}

export async function hashPhoto(src: string): Promise<string | null> {
  try {
    const bitmap = await createImageBitmap(await (await fetch(src)).blob());
    // Halve until close, then average blocks: one big jump skips pixels and changes the fingerprint.
    let source: CanvasImageSource = bitmap;
    let width = bitmap.width, height = bitmap.height;
    const draw = (w: number, h: number) => {
      const canvas = document.createElement("canvas");
      canvas.width = w; canvas.height = h;
      const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(source, 0, 0, w, h);
      source = canvas; width = w; height = h;
      return ctx;
    };
    while (width / 2 >= 170 && height / 2 >= 160) draw(Math.floor(width / 2), Math.floor(height / 2));
    const p = draw(170, 160).getImageData(0, 0, 170, 160).data;
    bitmap.close();
    const gray = new Array<number>(272).fill(0);
    for (let y = 0; y < 160; y++) {
      for (let x = 0; x < 170; x++) {
        const i = (y * 170 + x) * 4;
        gray[Math.floor(y / 10) * 17 + Math.floor(x / 10)]! += (0.299 * p[i]! + 0.587 * p[i + 1]! + 0.114 * p[i + 2]!) / 100;
      }
    }
    return hashPixels(gray);
  } catch { return null; }
}

export class DuplicatePhotoError extends Error {}
const rpc = (name: string, args: unknown) => supabase.rpc(name as never, args as never) as unknown as PromiseLike<{ data: unknown; error: { message: string } | null }>;

/**
 * Refuses new photos (data: URLs) that another listing already shows, and returns how to remember them.
 * Until the database file is run, the check lets everything through.
 */
export async function claimPhotos(images: string[], productId?: string) {
  const hashes: string[] = [];
  for (const src of images.filter((s) => s.startsWith("data:"))) {
    const hash = await hashPhoto(src);
    if (!hash) continue;
    if (hashes.some((h) => distance(h, hash) <= SAME_PHOTO)) throw new DuplicatePhotoError("نفس الصورة مضافة مرتين للقطعة · La même photo est ajoutée deux fois");
    hashes.push(hash);
  }
  if (hashes.length) {
    const { data } = await rpc("find_duplicate_photos", { _hashes: hashes.slice(0, 12), _except: productId ?? null });
    const hit = (data as { product_name: string; store_name: string }[] | null)?.[0];
    if (hit) throw new DuplicatePhotoError(`هذه الصورة مستعملة في «${hit.product_name}» (${hit.store_name}) · Photo déjà utilisée`);
  }
  return async (id: string) => { if (hashes.length) await rpc("save_photo_hashes", { _product_id: id, _hashes: hashes }); };
}

/** Admin: fingerprints the photos that were published before this check existed. */
export async function indexOldPhotos(progress: (done: number, total: number) => void) {
  const rows: { id: string; image_url: string | null; specs: unknown }[] = [];
  for (let from = 0; ; from += 500) {
    const { data, error } = await supabase.from("products").select("id,image_url,specs").order("id").range(from, from + 499);
    if (error) throw error;
    rows.push(...data);
    if (data.length < 500) break;
  }
  let done = 0;
  for (const row of rows) {
    progress(++done, rows.length);
    const gallery = (row.specs as { gallery?: unknown } | null)?.gallery;
    const all = [...new Set([row.image_url, ...(Array.isArray(gallery) ? gallery : [])].filter((s): s is string => typeof s === "string" && s.length > 0))].slice(0, 12);
    const hashes = (await Promise.all(all.map(hashPhoto))).filter((h): h is string => h !== null);
    if (!hashes.length) continue;
    const { error } = await rpc("save_photo_hashes", { _product_id: row.id, _hashes: hashes });
    if (error) throw error;
  }
}

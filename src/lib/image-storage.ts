import { supabase } from '@/integrations/supabase/client';
import { watermark } from './watermark';

const BUCKET = 'product-images';

const STORED = `/storage/v1/object/public/${BUCKET}/`;

// A 360px copy for the catalogue cards. Returns null where the browser cannot draw it.
async function smallCopy(blob: Blob): Promise<Blob | null> {
  try {
    const bitmap = await createImageBitmap(blob);
    const ratio = Math.min(1, 360 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * ratio)); canvas.height = Math.max(1, Math.round(bitmap.height * ratio));
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height); bitmap.close();
    return await new Promise((resolve) => canvas.toBlob(resolve, blob.type, 0.7));
  } catch { return null; }
}

// Photos that are embedded, or were uploaded before the watermark ("-w" in the name) existed.
export const needsUpload = (src: string) => src.startsWith('data:') || (src.includes(STORED) && !/-w(-f)?\.[a-z]+$/i.test(src));

// Watermarks and uploads a photo (and its small copy) and returns the public address.
// If anything fails the photo is returned unchanged, so nothing is lost.
export async function storeImage(src: string, { mark = true } = {}): Promise<string> {
  if (!needsUpload(src)) return src;
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return src;
  let blob: Blob;
  try { blob = await (await fetch(src)).blob(); } catch { return src; }
  if (mark) {
    const marked = await watermark(blob);
    if (!marked) return src;
    blob = marked;
  }
  const base = `${auth.user.id}/${crypto.randomUUID()}${mark ? '-w' : ''}`;
  const ext = blob.type.split('/')[1] ?? 'jpg';
  const options = { contentType: blob.type, cacheControl: '31536000' };
  const small = await smallCopy(blob);
  const hasSmall = Boolean(small) && !(await supabase.storage.from(BUCKET).upload(`${base}-t.${ext}`, small!, options)).error;
  // Without a small copy the old name is kept, so no card ever points at a missing file.
  if (!hasSmall && !src.startsWith('data:')) return src;
  const path = hasSmall ? `${base}-f.${ext}` : `${base}.${ext}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, blob, options);
  if (error) { console.error('Image upload failed', error.message); return src; }
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

export const storeImages = (images: string[]) => Promise.all(images.map((src) => storeImage(src)));

// Watermarks old photos one product at a time, so no request is too heavy.
export async function migrateImages(progress: (done: number, total: number) => void) {
  const ids: { id: string }[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase.from('products').select('id').order('id').range(from, from + 999);
    if (error) throw error;
    ids.push(...data);
    if (data.length < 1000) break;
  }
  const { data: covers, error: coverError } = await supabase.from('vendors').select('id, cover_url').not('cover_url', 'is', null);
  if (coverError) throw coverError;
  const total = ids.length + covers.length;
  let done = 0;
  let failed = 0;
  for (const { id } of ids) {
    progress(++done, total);
    const { data: row, error: readError } = await supabase.from('products').select('image_url, specs').eq('id', id).single();
    if (readError) { failed++; continue; }
    const specs = (row.specs ?? {}) as { gallery?: unknown; [key: string]: unknown };
    const old = Array.isArray(specs.gallery) ? specs.gallery.filter((x): x is string => typeof x === 'string') : [];
    const all = [...new Set([...(row.image_url ? [row.image_url] : []), ...old])];
    if (!all.some(needsUpload)) continue;
    const moved = new Map<string, string>();
    for (const s of all) moved.set(s, await storeImage(s));
    if ([...moved.values()].some(needsUpload)) failed++;
    const { error: saveError } = await supabase.from('products').update({
      image_url: row.image_url ? moved.get(row.image_url)! : null,
      specs: { ...specs, ...(old.length ? { gallery: old.map((s) => moved.get(s)!) } : {}) } as never,
    }).eq('id', id);
    if (saveError) failed++;
  }
  for (const store of covers) {
    progress(++done, total);
    if (!store.cover_url || !needsUpload(store.cover_url)) continue;
    const moved = await storeImage(store.cover_url);
    if (moved === store.cover_url) { failed++; continue; }
    const { error: saveError } = await supabase.from('vendors').update({ cover_url: moved }).eq('id', store.id);
    if (saveError) failed++;
  }
  return { total, failed };
}

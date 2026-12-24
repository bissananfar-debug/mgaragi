import { supabase } from '@/integrations/supabase/client';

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

// Photos that are embedded, or were uploaded before small copies existed.
export const needsUpload = (src: string) => src.startsWith('data:') || (src.includes(STORED) && !/-f\.[a-z]+$/i.test(src));

// Uploads a photo (and its small copy) and returns the public address.
// If the upload fails the photo is returned unchanged, so nothing is lost.
export async function storeImage(src: string): Promise<string> {
  if (!needsUpload(src)) return src;
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return src;
  let blob: Blob;
  try { blob = await (await fetch(src)).blob(); } catch { return src; }
  const base = `${auth.user.id}/${crypto.randomUUID()}`;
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

export const storeImages = (images: string[]) => Promise.all(images.map(storeImage));

// Moves old embedded photos one product at a time, so no request is too heavy.
export async function migrateImages(progress: (done: number, total: number) => void) {
  const { data: ids, error } = await supabase.from('products').select('id').limit(1000);
  if (error) throw error;
  let failed = 0;
  for (const [i, { id }] of ids.entries()) {
    const { data: row, error: readError } = await supabase.from('products').select('image_url, specs').eq('id', id).single();
    if (readError) { failed++; continue; }
    const specs = (row.specs ?? {}) as { gallery?: unknown; [key: string]: unknown };
    const old = Array.isArray(specs.gallery) ? specs.gallery.filter((x): x is string => typeof x === 'string') : [];
    const all = [...new Set([...(row.image_url ? [row.image_url] : []), ...old])];
    if (all.some(needsUpload)) {
      const moved = new Map<string, string>();
      for (const s of all) moved.set(s, await storeImage(s));
      if ([...moved.values()].some((s) => s.startsWith('data:'))) failed++;
      else {
        const { error: saveError } = await supabase.from('products').update({
          image_url: row.image_url ? moved.get(row.image_url)! : null,
          specs: { ...specs, ...(old.length ? { gallery: old.map((s) => moved.get(s)!) } : {}) } as never,
        }).eq('id', id);
        if (saveError) failed++;
      }
    }
    progress(i + 1, ids.length);
  }
  return { total: ids.length, failed };
}

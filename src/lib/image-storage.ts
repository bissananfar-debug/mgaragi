import { supabase } from '@/integrations/supabase/client';

const BUCKET = 'product-images';

// Uploads an embedded (base64) photo and returns its public address.
// If the upload fails the photo is returned unchanged, so nothing is lost.
export async function storeImage(src: string): Promise<string> {
  if (!src.startsWith('data:')) return src;
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return src;
  const blob = await (await fetch(src)).blob();
  const path = `${auth.user.id}/${crypto.randomUUID()}.${blob.type.split('/')[1] ?? 'jpg'}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, blob, { contentType: blob.type, cacheControl: '31536000' });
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
    if (all.some((s) => s.startsWith('data:'))) {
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

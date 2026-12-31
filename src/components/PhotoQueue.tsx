import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Camera, Images } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { prepareProductImage } from '@/lib/product-images';
import { storeImages } from '@/lib/image-storage';
import { claimPhotos } from '@/lib/photo-hash';

/** Parts published without a photo: one tap opens the camera, no file names needed. */
export function PhotoQueue({ ar, vendorId }: { ar: boolean; vendorId?: string | undefined }) {
  const qc = useQueryClient();
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState('');
  const { data: parts = [] } = useQuery({
    queryKey: ['photo-queue', vendorId ?? 'all'],
    queryFn: async () => {
      let query = supabase.from('products').select('id, name_fr, name_ar, oem').is('image_url', null).order('created_at', { ascending: false }).limit(200);
      if (vendorId) query = query.eq('vendor_id', vendorId);
      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });

  async function add(id: string, files: File[]) {
    if (!files.length) return;
    setBusy(id); setMessage('');
    try {
      const prepared = [];
      for (const file of files.slice(0, 6)) prepared.push(await prepareProductImage(file));
      const remember = await claimPhotos(prepared, id);
      const urls = await storeImages(prepared);
      const { data: row, error: readError } = await supabase.from('products').select('specs').eq('id', id).single();
      if (readError) throw readError;
      const specs = row.specs && typeof row.specs === 'object' && !Array.isArray(row.specs) ? row.specs : {};
      const { error } = await supabase.from('products').update({ image_url: urls[0]!, specs: { ...specs, gallery: urls } }).eq('id', id);
      if (error) throw error;
      await remember(id).catch(() => undefined);
      await Promise.all(['photo-queue', 'own-vendor', 'admin-content', 'market-products'].map((key) => qc.invalidateQueries({ queryKey: [key] })));
    } catch (e) {
      setMessage(e instanceof Error && e.message.includes('·') ? e.message : ar ? 'تعذر حفظ الصورة، حاول من جديد.' : 'Photo non enregistrée, réessayez.');
    } finally { setBusy(''); }
  }

  if (!parts.length) return null;
  const pick = 'inline-flex cursor-pointer items-center gap-1 rounded-md px-3 py-2 text-sm font-bold';
  return (
    <details open className="my-4 rounded-xl border-2 border-amber-400 bg-card p-3 text-sm">
      <summary className="cursor-pointer font-bold">{ar ? `قطع تنتظر الصور (${parts.length}${parts.length === 200 ? '+' : ''})` : `Pièces sans photo (${parts.length}${parts.length === 200 ? '+' : ''})`}</summary>
      {message && <p role="alert" className="mt-2 text-destructive">{message}</p>}
      <ul className="mt-2 max-h-96 divide-y overflow-y-auto">
        {parts.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center gap-2 py-2">
            <div className="min-w-0 flex-1"><p className="font-semibold" dir="auto">{ar ? p.name_ar || p.name_fr : p.name_fr}</p><p dir="ltr" className="font-mono text-xs text-muted-foreground">{p.oem}</p></div>
            {busy === p.id ? <span>…</span> : <>
              <label className={`${pick} bg-primary text-primary-foreground`}><Camera className="size-4" />{ar ? 'صوّر' : 'Photo'}
                <input type="file" accept="image/jpeg,image/png,image/webp" capture="environment" className="sr-only" disabled={Boolean(busy)} onChange={(e) => { void add(p.id, Array.from(e.target.files ?? [])); e.target.value = ''; }} />
              </label>
              <label className={`${pick} border`}><Images className="size-4" />{ar ? 'المعرض' : 'Galerie'}
                <input type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" disabled={Boolean(busy)} onChange={(e) => { void add(p.id, Array.from(e.target.files ?? [])); e.target.value = ''; }} />
              </label>
            </>}
          </li>
        ))}
      </ul>
    </details>
  );
}

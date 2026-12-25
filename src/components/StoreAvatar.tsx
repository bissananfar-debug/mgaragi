import { useRef, useState } from 'react';
import { Camera, Trash2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { storeImage } from '@/lib/image-storage';
import { prepareAvatar } from '@/lib/product-images';
import { Button } from '@/components/ui/button';

export function StoreAvatar({ vendorId, name, avatarUrl, ar, onSaved }: { vendorId: string; name: string; avatarUrl: string | null; ar: boolean; onSaved: () => Promise<void> }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function save(value: string | null) {
    const { error: saveError } = await supabase.from('vendors').update({ avatar_url: value }).eq('id', vendorId);
    if (saveError) throw saveError;
    await onSaved();
  }
  async function pick(file: File | undefined) {
    if (!file) return;
    setBusy(true); setError('');
    try { await save(await storeImage(await prepareAvatar(file), { mark: false })); }
    catch (e) { setError(e instanceof Error ? e.message : ar ? 'تعذر الحفظ' : 'Enregistrement impossible'); }
    finally { setBusy(false); if (input.current) input.current.value = ''; }
  }
  return <div className="flex items-center gap-4">
    <div className="grid size-20 shrink-0 place-items-center overflow-hidden rounded-xl border bg-secondary font-display text-2xl font-extrabold text-primary">
      {avatarUrl ? <img src={avatarUrl} alt={name} width={80} height={80} className="size-full object-cover" /> : name.slice(0, 2).toUpperCase()}
    </div>
    <div className="flex flex-col gap-2">
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={e => pick(e.target.files?.[0])} />
      <div className="flex gap-2">
        <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => input.current?.click()}><Camera />{avatarUrl ? (ar ? 'تغيير الصورة' : 'Changer la photo') : (ar ? 'إضافة صورة المتجر' : 'Ajouter une photo')}</Button>
        {avatarUrl && <Button type="button" size="sm" variant="ghost" disabled={busy} onClick={() => save(null).catch(() => setError(ar ? 'تعذر الحذف' : 'Suppression impossible'))} aria-label={ar ? 'حذف الصورة' : 'Supprimer la photo'}><Trash2 /></Button>}
      </div>
      {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
    </div>
  </div>;
}

import { useEffect, useState } from 'react';
import { Download, FileSpreadsheet, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { MAX_ROWS, TEMPLATE_CSV, parseTable, partKey, readXlsx, tableFromText, type ImportRow, type SheetImage } from '@/lib/bulk-import';
import type { ProductDraft } from '@/lib/product-draft';
import { prepareProductImage } from '@/lib/product-images';
import { storeImages } from '@/lib/image-storage';
import { claimPhotos } from '@/lib/photo-hash';

type Props = {
  ar: boolean;
  /** Parts the store already has, so sending the same file twice does not duplicate them. */
  existing: () => Promise<{ name_fr: string; oem: string; price?: number | string }[]>;
  add: (draft: ProductDraft, images: string[]) => Promise<string | void>;
  onDone: () => Promise<void>;
};

// Shows which picture landed on which part before anything is published.
function Preview({ image }: { image: SheetImage }) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    const next = URL.createObjectURL(new Blob([image.bytes], { type: image.type }));
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [image]);
  return url ? <img src={url} alt="" className="size-24 rounded-md border object-cover" /> : null;
}

export function BulkImport({ ar, existing, add, onDone }: Props) {
  const [rows, setRows] = useState<ImportRow[]>([]);
  const [busy, setBusy] = useState(false);
  const [images, setImages] = useState(new Map<number, SheetImage[]>());
  const [message, setMessage] = useState('');
  const good = rows.filter((r) => r.draft);
  const bad = rows.filter((r) => r.error);
  const reasons = ar
    ? { name: 'الاسم ناقص', price: 'السعر ناقص', oem: 'رقم OEM ناقص أو غير صحيح', other: 'قيمة غير مقبولة' }
    : { name: 'nom manquant', price: 'prix manquant', oem: 'référence OEM manquante ou invalide', other: 'valeur refusée' };

  function read(table: string[][], pictures = new Map<number, SheetImage[]>()) {
    setImages(pictures);
    const parsed = parseTable(table);
    setRows(parsed ?? []);
    setMessage(!parsed ? (ar ? 'لم أجد سطر العناوين. يجب أن يحتوي على «الاسم» و«السعر».' : 'En-têtes introuvables : il faut au moins « nom » et « prix ».') : !parsed.length ? (ar ? 'الملف فارغ.' : 'Fichier vide.') : '');
  }

  async function open(file?: File) {
    if (!file) return;
    setRows([]); setMessage('');
    try {
      if (file.size > 50 * 1024 * 1024) throw new Error('big');
      const bytes = new Uint8Array(await file.arrayBuffer());
      if (/\.xlsx$/i.test(file.name)) {
        const sheet = await readXlsx(bytes);
        return read(sheet.table, sheet.images);
      }
      let text: string;
      try { text = new TextDecoder('utf-8', { fatal: true }).decode(bytes); } catch { text = new TextDecoder('windows-1256').decode(bytes); }
      read(tableFromText(text));
    } catch {
      setMessage(ar ? 'تعذر قراءة الملف. احفظه بصيغة xlsx أو CSV (أقل من 50 ميغا).' : 'Fichier illisible : enregistrez-le en xlsx ou CSV (50 Mo maximum).');
    }
  }

  async function publish() {
    setBusy(true); setMessage('');
    let added = 0; let skipped = 0;
    const failed: number[] = [];
    try {
      const have = new Set((await existing()).map(partKey));
      for (const [i, row] of good.entries()) {
        setMessage(`${i + 1} / ${good.length}`);
        const draft = row.draft!;
        if (have.has(partKey(draft))) { skipped++; continue; }
        try {
          // A picture that cannot be read leaves the part without a photo rather than blocking it.
          const prepared: string[] = [];
          for (const image of (images.get(row.line) ?? []).slice(0, 6)) {
            try { prepared.push(await prepareProductImage(new File([image.bytes], 'photo', { type: image.type }))); } catch { /* skipped */ }
          }
          let remember: ((id: string) => Promise<void>) | undefined;
          try { remember = await claimPhotos(prepared); } catch { prepared.length = 0; }
          const id = await add(draft, await storeImages(prepared));
          if (id) await remember?.(id).catch(() => undefined);
          added++; have.add(partKey(draft));
        } catch { failed.push(row.line); }
      }
      setRows([]);
      setMessage(ar
        ? `تم نشر ${added} قطعة${skipped ? `، وتجاوز ${skipped} موجودة من قبل` : ''}${failed.length ? `، وتعذرت الأسطر: ${failed.slice(0, 20).join('، ')}` : ''}. أضف الصور الناقصة من «قطع تنتظر الصور».`
        : `${added} pièces publiées${skipped ? `, ${skipped} déjà présentes` : ''}${failed.length ? `, lignes en échec : ${failed.slice(0, 20).join(', ')}` : ''}. Ajoutez les photos manquantes dans « Pièces sans photo ».`);
      await onDone();
    } catch {
      setMessage(ar ? 'تعذر الاتصال، حاول من جديد.' : 'Connexion impossible, réessayez.');
    } finally { setBusy(false); }
  }

  function template() {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([TEMPLATE_CSV], { type: 'text/csv;charset=utf-8' }));
    link.download = 'garagima-modele.csv';
    link.click();
    URL.revokeObjectURL(link.href);
  }

  return (
    <details className="my-4 rounded-xl border bg-card p-3 text-sm">
      <summary className="flex cursor-pointer items-center gap-2 font-bold"><FileSpreadsheet className="size-5 text-primary" />{ar ? 'إضافة قطع كثيرة من ملف Excel' : 'Ajouter beaucoup de pièces depuis Excel'}</summary>
      <div className="mt-3 space-y-3">
        <p>{ar ? `الأعمدة الضرورية: الاسم، السعر، OEM. حتى ${MAX_ROWS} قطعة في المرة.` : `Colonnes obligatoires : nom, prix, OEM. Jusqu’à ${MAX_ROWS} pièces à la fois.`}</p>
        <Button type="button" variant="outline" size="sm" onClick={template}><Download />{ar ? 'تحميل ملف نموذجي' : 'Télécharger le modèle'}</Button>
        <input type="file" accept=".xlsx,.csv,.txt" aria-label={ar ? 'ملف القطع' : 'Fichier des pièces'} disabled={busy} className="block w-full" onChange={(e) => { void open(e.target.files?.[0]); e.target.value = ''; }} />
        <textarea disabled={busy} aria-label={ar ? 'لصق جدول' : 'Coller un tableau'} placeholder={ar ? 'أو انسخ الخلايا من Excel (مع سطر العناوين) والصقها هنا' : 'ou collez ici les cellules copiées depuis Excel (avec les en-têtes)'} rows={3} className="w-full rounded-md border bg-background p-2" onChange={(e) => { if (e.target.value.trim()) read(tableFromText(e.target.value)); else { setRows([]); setMessage(''); } }} />
        <p className="text-muted-foreground">{ar ? 'للصور: في Excel اختر «إدراج ← صور»، وضع كل صورة فوق سطر قطعتها، ثم ارفع ملف xlsx.' : 'Photos : dans Excel, « Insertion → Images », posez chaque image sur la ligne de sa pièce, puis envoyez le fichier xlsx.'}</p>
        {good.length > 0 && images.size > 0 && <ul className="flex flex-wrap gap-2">{good.filter((r) => images.has(r.line)).slice(0, 8).map((r) => <li key={r.line} className="w-24 text-xs"><Preview image={images.get(r.line)![0]!} />{r.name.slice(0, 30)}</li>)}</ul>}
        {good.length > 0 && <p>{ar ? `${good.filter((r) => images.has(r.line)).length} من ${good.length} قطعة معها صورة.` : `${good.filter((r) => images.has(r.line)).length} pièces sur ${good.length} ont une photo.`}</p>}
        {bad.length > 0 && <ul className="text-destructive">{bad.slice(0, 10).map((r) => <li key={r.line}>{ar ? 'سطر' : 'Ligne'} {r.line}{r.name && ` (${r.name.slice(0, 40)})`}: {reasons[r.error!]}</li>)}{bad.length > 10 && <li>+{bad.length - 10}</li>}</ul>}
        {good.length > 0 && <Button type="button" disabled={busy} onClick={() => void publish()}><Upload />{ar ? `نشر ${good.length} قطعة` : `Publier ${good.length} pièces`}</Button>}
        {message && <p role="status">{message}</p>}
      </div>
    </details>
  );
}

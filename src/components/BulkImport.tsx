import { useState } from 'react';
import { Download, FileSpreadsheet, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { MAX_ROWS, TEMPLATE_CSV, parseTable, partKey, tableFromText, tableFromXlsx, type ImportRow } from '@/lib/bulk-import';
import type { ProductDraft } from '@/lib/product-draft';

type Props = {
  ar: boolean;
  /** Parts the store already has, so sending the same file twice does not duplicate them. */
  existing: () => Promise<{ name_fr: string; oem: string }[]>;
  add: (draft: ProductDraft) => Promise<void>;
  onDone: () => Promise<void>;
};

export function BulkImport({ ar, existing, add, onDone }: Props) {
  const [rows, setRows] = useState<ImportRow[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const good = rows.filter((r) => r.draft);
  const bad = rows.filter((r) => r.error);
  const reasons = ar
    ? { name: 'الاسم ناقص', price: 'السعر ناقص', oem: 'رقم OEM ناقص أو غير صحيح', other: 'قيمة غير مقبولة' }
    : { name: 'nom manquant', price: 'prix manquant', oem: 'référence OEM manquante ou invalide', other: 'valeur refusée' };

  function read(table: string[][]) {
    const parsed = parseTable(table);
    setRows(parsed ?? []);
    setMessage(!parsed ? (ar ? 'لم أجد سطر العناوين. يجب أن يحتوي على «الاسم» و«السعر».' : 'En-têtes introuvables : il faut au moins « nom » et « prix ».') : !parsed.length ? (ar ? 'الملف فارغ.' : 'Fichier vide.') : '');
  }

  async function open(file?: File) {
    if (!file) return;
    setRows([]); setMessage('');
    try {
      if (file.size > 5 * 1024 * 1024) throw new Error('big');
      const bytes = new Uint8Array(await file.arrayBuffer());
      if (/\.xlsx$/i.test(file.name)) return read(await tableFromXlsx(bytes));
      let text: string;
      try { text = new TextDecoder('utf-8', { fatal: true }).decode(bytes); } catch { text = new TextDecoder('windows-1256').decode(bytes); }
      read(tableFromText(text));
    } catch {
      setMessage(ar ? 'تعذر قراءة الملف. احفظه بصيغة xlsx أو CSV (أقل من 5 ميغا).' : 'Fichier illisible : enregistrez-le en xlsx ou CSV (5 Mo maximum).');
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
        try { await add(draft); added++; have.add(partKey(draft)); } catch { failed.push(row.line); }
      }
      setRows([]);
      setMessage(ar
        ? `تم نشر ${added} قطعة${skipped ? `، وتجاوز ${skipped} موجودة من قبل` : ''}${failed.length ? `، وتعذرت الأسطر: ${failed.slice(0, 20).join('، ')}` : ''}. أضف الصور من زر التعديل.`
        : `${added} pièces publiées${skipped ? `, ${skipped} déjà présentes` : ''}${failed.length ? `, lignes en échec : ${failed.slice(0, 20).join(', ')}` : ''}. Ajoutez les photos via « Modifier ».`);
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
        {bad.length > 0 && <ul className="text-destructive">{bad.slice(0, 10).map((r) => <li key={r.line}>{ar ? 'سطر' : 'Ligne'} {r.line}{r.name && ` (${r.name.slice(0, 40)})`}: {reasons[r.error!]}</li>)}{bad.length > 10 && <li>+{bad.length - 10}</li>}</ul>}
        {good.length > 0 && <Button type="button" disabled={busy} onClick={() => void publish()}><Upload />{ar ? `نشر ${good.length} قطعة` : `Publier ${good.length} pièces`}</Button>}
        {message && <p role="status">{message}</p>}
      </div>
    </details>
  );
}

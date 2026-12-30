import { useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { DatabaseBackup } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { collectBackup } from '@/lib/backup';
import { backupPage } from '@/lib/backup.functions';

const KEY = 'garagi-last-backup';

function lastBackup(): string {
  try { return localStorage.getItem(KEY) ?? ''; } catch { return ''; }
}

/** Saves a copy of the whole database as one file on the administrator's device. */
export function AdminBackup({ ar }: { ar: boolean }) {
  const page = useServerFn(backupPage);
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState('');
  const [last, setLast] = useState(lastBackup);

  async function download() {
    setMessage('');
    setBusy(ar ? 'جاري تحضير النسخة…' : 'Préparation…');
    try {
      const backup = await collectBackup(
        async (table, from) => {
          const result = await page({ data: { table, from } });
          return { rows: JSON.parse(result.rows) as unknown[], missing: result.missing };
        },
        (_table, done, total) => setBusy(ar ? `جاري القراءة ${done} من ${total}…` : `Lecture ${done} sur ${total}…`),
      );
      const url = URL.createObjectURL(new Blob([JSON.stringify(backup)], { type: 'application/json' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `garagi-backup-${backup.created_at.slice(0, 10)}.json`;
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30_000);
      try { localStorage.setItem(KEY, backup.created_at); } catch { /* storage blocked: the date is just not remembered */ }
      setLast(backup.created_at);
      const count = (name: string) => backup.tables[name]?.length ?? 0;
      setMessage(ar
        ? `نزلت النسخة: ${count('vendors')} متجر، ${count('products')} قطعة، ${count('orders')} طلب.`
        : `Copie téléchargée : ${count('vendors')} boutiques, ${count('products')} pièces, ${count('orders')} commandes.`);
    } catch {
      setMessage(ar ? 'تعذر تنزيل النسخة. حاول من جديد.' : 'Téléchargement impossible, réessayez.');
    }
    setBusy('');
  }

  return (
    <section className="my-4 rounded-xl border-2 border-emerald-600 bg-card p-4">
      <div className="flex flex-wrap items-center gap-3">
        <DatabaseBackup className="size-8 text-emerald-600" />
        <div className="min-w-0 flex-1">
          <h2 className="font-bold">{ar ? 'نسخة احتياطية' : 'Sauvegarde'}</h2>
          <p className="text-sm text-muted-foreground">
            {ar ? 'تضم المتاجر والقطع والطلبات والزبائن. لا تضم ملفات الصور ولا كلمات السر. فيها بيانات شخصية، فاحفظها في مكان خاص.' : 'Boutiques, pièces, commandes et clients. Sans les fichiers photo ni les mots de passe. Contient des données personnelles : gardez-la en lieu sûr.'}
          </p>
          {last && <p className="text-xs text-muted-foreground">{ar ? 'آخر نسخة من هذا الجهاز: ' : 'Dernière copie depuis cet appareil : '}{new Date(last).toLocaleDateString('fr-MA')}</p>}
        </div>
        <Button disabled={Boolean(busy)} className="bg-emerald-600 text-white hover:bg-emerald-700" onClick={() => void download()}><DatabaseBackup />{ar ? 'تنزيل نسخة' : 'Télécharger'}</Button>
      </div>
      {(busy || message) && <p role="status" className="mt-3 text-sm font-semibold">{busy || message}</p>}
    </section>
  );
}

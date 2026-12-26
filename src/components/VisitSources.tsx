import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { callShop } from '@/lib/shop-extras';
import { SOURCES, type Source } from '@/lib/visit-source';
import { Button } from '@/components/ui/button';

type Row = { source: Source; week: number; month: number };

export function VisitSources({ ar }: { ar: boolean }) {
  const { data, isLoading } = useQuery({ queryKey: ['admin-visit-sources'], queryFn: () => callShop<Row[]>('admin_visit_sources'), retry: false });
  const [copied, setCopied] = useState('');
  if (isLoading) return null;
  const total = data?.reduce((n, r) => n + Number(r.month), 0) ?? 0;
  return (
    <section className="rounded-xl border bg-card p-4 text-sm md:col-span-2">
      <h2 className="font-display text-base font-bold">{ar ? 'من أين يأتي الزوار' : 'Origine des visites'}</h2>
      {!data ? <p className="mt-2">{ar ? 'شغّل ملف 0026_visit_sources.sql.' : 'Exécutez la migration 0026_visit_sources.sql.'}</p> : !data.length ? <p className="mt-2 text-muted-foreground">{ar ? 'لا توجد بيانات بعد.' : 'Pas encore de données.'}</p> : (
        <table className="mt-2 w-full">
          <thead><tr className="text-muted-foreground"><th className="text-start font-semibold">{ar ? 'المصدر' : 'Source'}</th><th className="text-end font-semibold">{ar ? '7 أيام' : '7 j'}</th><th className="text-end font-semibold">{ar ? '30 يوماً' : '30 j'}</th><th className="text-end font-semibold">%</th></tr></thead>
          <tbody>{data.map((r) => <tr key={r.source} className="border-t"><td className="py-2">{SOURCES[r.source]?.[ar ? 'ar' : 'fr'] ?? r.source}</td><td className="text-end">{r.week}</td><td className="text-end font-bold">{r.month}</td><td className="text-end">{total ? Math.round((Number(r.month) * 100) / total) : 0}%</td></tr>)}</tbody>
        </table>
      )}
      <p className="mt-3">{ar ? 'ليُحسب المصدر بدقة، انشر هذه الروابط في إعلاناتك:' : 'Pour un comptage fiable, partagez ces liens :'}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {(['facebook', 'instagram', 'whatsapp', 'tiktok'] as const).map((s) => <Button key={s} type="button" size="sm" variant="outline" onClick={() => void navigator.clipboard.writeText(`${window.location.origin}/?src=${s}`).then(() => setCopied(s))}>{copied === s ? '✓ ' : ''}{ar ? `نسخ رابط ${SOURCES[s].ar}` : `Lien ${SOURCES[s].fr}`}</Button>)}
      </div>
    </section>
  );
}

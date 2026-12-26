import { useQuery } from '@tanstack/react-query';
import { Car, ClipboardList, Megaphone, Search } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

type Row = { label: string; hits: number };
type Insights = { cars: Row[]; terms: Row[]; ordered: Row[]; requested: Row[] };

export function VendorInsights({ ar }: { ar: boolean }) {
  const { data, isError } = useQuery({
    queryKey: ['vendor-insights'], staleTime: 60_000, retry: false,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('vendor_insights');
      if (error) throw error;
      return data as unknown as Insights;
    },
  });
  if (isError) return <p role="alert" className="mt-4 rounded-xl border p-4 text-sm">{ar ? 'الإحصائيات غير مفعلة بعد. على الإدارة تشغيل ملف قاعدة البيانات 0024.' : 'Statistiques non activées : l’administrateur doit exécuter le fichier SQL 0024.'}</p>;
  if (!data) return <p role="status" className="mt-4 text-sm text-muted-foreground">{ar ? 'جاري التحميل…' : 'Chargement…'}</p>;
  const lists = [
    { I: Car, title: ar ? 'أكثر السيارات بحثاً' : 'Véhicules les plus recherchés', rows: data.cars, color: 'bg-sky-500' },
    { I: ClipboardList, title: ar ? 'أكثر القطع شراءً' : 'Pièces les plus commandées', rows: data.ordered, color: 'bg-emerald-500' },
    { I: Megaphone, title: ar ? 'قطع يطلبها الزبائن' : 'Pièces demandées par les clients', rows: data.requested, color: 'bg-orange-500' },
    { I: Search, title: ar ? 'أكثر الكلمات بحثاً' : 'Mots les plus recherchés', rows: data.terms, color: 'bg-violet-500' },
  ];
  return <div className="mt-4">
    <p className="text-sm text-muted-foreground">{ar ? 'آخر 90 يوماً في كل الموقع. وفّر هذه القطع لتبيع أكثر.' : '90 derniers jours sur tout le site. Proposez ces pièces pour vendre davantage.'}</p>
    <div className="mt-3 grid gap-4 md:grid-cols-2">{lists.map(({ I, title, rows, color }) => { const max = Math.max(1, ...rows.map(r => Number(r.hits))); return <section key={title} aria-label={title} className="rounded-2xl border bg-card p-4">
      <h3 className="flex items-center gap-2 font-bold"><I aria-hidden className="size-5 text-primary" />{title}</h3>
      {!rows.length ? <p className="mt-3 text-sm text-muted-foreground">{ar ? 'لا توجد بيانات كافية بعد.' : 'Pas encore assez de données.'}</p> : <ol className="mt-3 space-y-2">{rows.map((r, i) => <li key={r.label} className="text-sm">
        <div className="flex items-center justify-between gap-3"><span className="min-w-0 truncate"><b className="me-2 text-muted-foreground">{i + 1}</b><bdi>{r.label}</bdi></span><b>{r.hits}</b></div>
        <div className="mt-1 h-1.5 rounded-full bg-secondary"><div className={`h-full rounded-full ${color}`} style={{ width: `${(Number(r.hits) / max) * 100}%` }} /></div>
      </li>)}</ol>}
    </section>; })}</div>
  </div>;
}

import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

const dayKey = (offset: number) => new Date(Date.now() - offset * 86_400_000).toLocaleDateString('en-CA', { timeZone: 'Africa/Casablanca' });

export function AdminVisits({ ar }: { ar: boolean }) {
  const { data } = useQuery({
    queryKey: ['admin-visits'], staleTime: 60_000, retry: false,
    queryFn: async () => {
      const since = dayKey(13);
      const [days, pages] = await Promise.all([
        supabase.from('visit_days').select('day, views, visitors').gte('day', since).order('day'),
        supabase.from('visit_pages').select('page, views').gte('day', dayKey(6)),
      ]);
      if (days.error) throw days.error;
      const byPage = new Map<string, number>();
      for (const row of pages.data ?? []) byPage.set(row.page, (byPage.get(row.page) ?? 0) + Number(row.views));
      return { days: days.data ?? [], pages: [...byPage.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5) };
    },
  });
  if (!data) return null;
  const series = Array.from({ length: 14 }, (_, i) => { const day = dayKey(13 - i); const row = data.days.find(d => d.day === day); return { day, views: Number(row?.views ?? 0), visitors: Number(row?.visitors ?? 0) }; });
  const max = Math.max(1, ...series.map(s => s.views));
  const week = series.slice(7);
  const sum = (key: 'views' | 'visitors') => week.reduce((total, s) => total + s[key], 0);
  const label = (page: string) => page === '/' ? (ar ? 'الرئيسية' : 'Accueil') : page;
  return <section className="mb-6 rounded-2xl border bg-card p-4" aria-label={ar ? 'إحصائيات الزيارات' : 'Statistiques de visites'}>
    <div className="flex flex-wrap items-end justify-between gap-3"><h2 className="font-display text-lg font-bold">{ar ? 'الزيارات' : 'Visites'}</h2>
      <p className="text-sm text-muted-foreground">{ar ? '7 أيام: ' : '7 jours : '}<b className="text-foreground">{sum('views')}</b> {ar ? 'مشاهدة' : 'pages vues'} · <b className="text-foreground">{sum('visitors')}</b> {ar ? 'زائر' : 'visiteurs'}</p></div>
    <div className="mt-3 flex h-24 items-end gap-1" role="img" aria-label={ar ? 'المشاهدات في آخر 14 يوما' : 'Pages vues sur 14 jours'}>{series.map(s => <div key={s.day} title={`${s.day}: ${s.views}`} className="flex-1 rounded-t bg-gradient-to-t from-sky-600 to-cyan-400" style={{ height: `${Math.max(4, (s.views / max) * 100)}%` }} />)}</div>
    {!!data.pages.length && <ul className="mt-3 flex flex-wrap gap-2 text-xs">{data.pages.map(([page, views]) => <li key={page} className="rounded-full bg-secondary px-3 py-1">{label(page)} <b>{views}</b></li>)}</ul>}
  </section>;
}

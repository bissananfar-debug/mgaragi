import { useQuery } from '@tanstack/react-query';
import { Eye } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useStore } from '@/lib/store';

export function VisitCounter() {
  const { lang } = useStore();
  const ar = lang === 'ar';
  const { data } = useQuery({
    queryKey: ['visit-totals'], staleTime: 5 * 60_000, retry: false,
    queryFn: async () => { const { data: totals, error } = await supabase.rpc('get_visit_totals'); if (error) throw error; return totals as { views: number; visitors_today: number }; },
  });
  if (!data) return null;
  const format = new Intl.NumberFormat(ar ? 'ar-MA-u-nu-latn' : 'fr-MA');
  return <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs"><span className="inline-flex items-center gap-1.5"><Eye aria-hidden className="size-4" /><b className="text-foreground">{format.format(data.views)}</b> {ar ? 'زيارة' : 'visites'}</span><span>{ar ? 'زوار اليوم' : "Visiteurs aujourd'hui"} : <b className="text-foreground">{format.format(data.visitors_today)}</b></span></p>;
}

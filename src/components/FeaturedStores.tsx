import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { Award, BadgeCheck, Pause, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { settingsOptions } from '@/lib/platform-settings';
import { useStore } from '@/lib/store';

/** Merchants picked by the admin, in the order they were picked. */
export function FeaturedStores() {
  const ar = useStore().lang === 'ar';
  const { data: settings } = useQuery(settingsOptions);
  const ids = settings?.featuredStores ?? [];
  const { data: stores = [] } = useQuery({
    queryKey: ['featured-stores', ids],
    enabled: ids.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase.from('vendors').select('id, name, city, verified, avatar_url').in('id', ids);
      if (error) throw error;
      return ids.flatMap(id => data.filter(v => v.id === id));
    },
  });
  const [paused, setPaused] = useState(false);
  if (!stores.length) return null;

  // With one or two stores a loop would only show the same card again and again, so they stay centred.
  const moving = stores.length > 2;
  // Each half of the loop must be wider than the screen.
  const run = moving ? Array.from({ length: Math.ceil(8 / stores.length) }, () => stores).flat() : stores;
  const colors = ['from-amber-400 to-rose-500', 'from-sky-400 to-indigo-500', 'from-emerald-400 to-teal-600', 'from-fuchsia-400 to-violet-600'];
  const list = (copy: number) => (
    <ul key={copy} aria-hidden={copy === 1} className="flex shrink-0">
      {run.map((v, i) => {
        const repeat = copy === 1 || i >= stores.length;
        const color = colors[(i % stores.length) % colors.length];
        return <li key={i} aria-hidden={repeat} className="mx-2 w-36 shrink-0 sm:w-44" dir={ar ? 'rtl' : 'ltr'}>
          <Link to="/store/$id" params={{ id: v.id }} tabIndex={repeat ? -1 : undefined} className={`block h-full rounded-2xl bg-gradient-to-br ${color} p-[2px] shadow-md transition hover:-translate-y-1 hover:shadow-xl`}>
            <span className="relative flex h-full flex-col items-center gap-1.5 overflow-hidden rounded-[0.9rem] bg-card p-3 text-center">
              <span aria-hidden className={`absolute inset-x-0 top-0 h-10 bg-gradient-to-br ${color} opacity-25`} />
              <span className={`relative grid size-16 place-items-center overflow-hidden rounded-full bg-gradient-to-br ${color} p-[3px]`}>
                <span className="grid size-full place-items-center overflow-hidden rounded-full bg-card font-display text-xl font-extrabold text-primary">
                  {v.avatar_url ? <img src={v.avatar_url} alt="" width={64} height={64} loading="lazy" className="size-full object-cover" /> : v.name.slice(0, 2).toUpperCase()}
                </span>
              </span>
              <span className="line-clamp-1 text-sm font-extrabold">{v.name}</span>
              <span className="flex items-center gap-1 text-xs text-muted-foreground">{v.verified && <BadgeCheck aria-label={ar ? 'موثق' : 'Vérifié'} className="size-3.5 text-primary" />}{v.city}</span>
            </span>
          </Link>
        </li>;
      })}
    </ul>
  );

  return <section aria-label={ar ? 'أفضل التجار' : 'Meilleurs vendeurs'} className={`mt-6 ${paused ? 'garagi-paused' : ''}`}>
    <div className="flex items-center gap-2">
      <span className="garagi-wiggle grid size-9 place-items-center rounded-full bg-gradient-to-br from-amber-300 to-orange-500 text-white shadow"><Award aria-hidden className="size-5" /></span>
      <h2 className="font-display text-xl font-extrabold">{ar ? 'أفضل التجار' : 'Nos meilleurs vendeurs'}</h2>
      {moving && <Button size="icon" variant="ghost" className="ms-auto size-8" aria-pressed={paused} aria-label={paused ? (ar ? 'تشغيل حركة التجار' : 'Animer les vendeurs') : (ar ? 'إيقاف حركة التجار' : 'Arrêter les vendeurs')} onClick={() => setPaused(!paused)}>{paused ? <Play /> : <Pause />}</Button>}
    </div>
    {moving
      ? <div className="garagi-ticker mt-2 py-2" dir="ltr"><div className="garagi-ticker-track" style={{ animationDuration: `${run.length * 4}s` }}>{[0, 1].map(list)}</div></div>
      : <div className="mt-2 flex justify-center py-2" dir="ltr">{list(0)}</div>}
  </section>;
}

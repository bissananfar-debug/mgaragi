import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { Award, BadgeCheck } from 'lucide-react';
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
  if (!stores.length) return null;
  return <section aria-label={ar ? 'أفضل التجار' : 'Meilleurs vendeurs'} className="mt-8">
    <h2 className="font-display flex items-center gap-2 text-xl font-bold"><Award aria-hidden className="size-5 text-primary" />{ar ? 'أفضل التجار' : 'Nos meilleurs vendeurs'}</h2>
    <ul className="mt-3 flex snap-x gap-3 overflow-x-auto pb-2">
      {stores.map(v => <li key={v.id} className="w-40 shrink-0 snap-start sm:w-48">
        <Link to="/store/$id" params={{ id: v.id }} className="flex h-full flex-col items-center gap-2 rounded-xl border bg-card p-4 text-center transition hover:border-primary hover:shadow">
          <span className="grid size-16 place-items-center overflow-hidden rounded-full bg-secondary font-display text-xl font-extrabold text-primary">
            {v.avatar_url ? <img src={v.avatar_url} alt="" width={64} height={64} loading="lazy" className="size-full object-cover" /> : v.name.slice(0, 2).toUpperCase()}
          </span>
          <span className="line-clamp-2 text-sm font-bold">{v.name}</span>
          <span className="flex items-center gap-1 text-xs text-muted-foreground">{v.verified && <BadgeCheck aria-label={ar ? 'موثق' : 'Vérifié'} className="size-3.5 text-primary" />}{v.city}</span>
        </Link>
      </li>)}
    </ul>
  </section>;
}

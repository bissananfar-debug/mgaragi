import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Fuel, Package, ShoppingCart, Store } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { settingsOptions } from '@/lib/platform-settings';
import { COUNTER_KEYS, dialMax, type CounterKey } from '@/lib/counters';
import { useStore } from '@/lib/store';

const CARDS = {
  sales: { icon: ShoppingCart, color: '#22d3ee', ends: ['C', 'H'], ar: 'عملية شراء ناجحة', fr: 'Achats réussis' },
  sellers: { icon: Fuel, color: '#4ade80', ends: ['E', 'F'], ar: 'بائع مسجل', fr: 'Vendeurs inscrits' },
  stores: { icon: Store, color: '#f43f5e', ends: ['0', ''], ar: 'متجر', fr: 'Boutiques' },
  parts: { icon: Package, color: '#3b82f6', ends: ['0', ''], ar: 'قطعة معروضة', fr: 'Pièces en ligne' },
} as const;

const START = -120;
const SWEEP = 240;
const point = (deg: number, r: number) => { const a = (deg * Math.PI) / 180; return [60 + r * Math.sin(a), 60 - r * Math.cos(a)] as const; };
const arc = (from: number, to: number) => { const [x1, y1] = point(from, 44); const [x2, y2] = point(to, 44); return `M${x1} ${y1}A44 44 0 ${to - from > 180 ? 1 : 0} 1 ${x2} ${y2}`; };
const format = (n: number) => n.toLocaleString('en-US');

/** 0 → 1 once the section is on screen, like a dashboard waking up. */
function useStartUp(ready: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!ready || !el) return;
    let frame = 0;
    const run = () => {
      let start = 0;
      const step = (now: number) => {
        start ||= now;
        const t = Math.min(1, (now - start) / 2200);
        setProgress(t);
        if (t < 1) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    };
    if (typeof IntersectionObserver === 'undefined') { run(); return () => cancelAnimationFrame(frame); }
    const seen = new IntersectionObserver(([entry]) => { if (entry?.isIntersecting) { seen.disconnect(); run(); } }, { threshold: 0.25 });
    seen.observe(el);
    return () => { seen.disconnect(); cancelAnimationFrame(frame); };
  }, [ready]);
  return { ref, progress };
}

const ease = (t: number) => 1 - (1 - t) ** 3;

function Gauge({ id, value, goal, progress, ar }: { id: CounterKey; value: number; goal: number; progress: number; ar: boolean }) {
  const card = CARDS[id];
  const Icon = card.icon;
  const max = dialMax(value, goal);
  const target = value / max;
  // The needle sweeps to the end first, then settles on the real position.
  const level = progress < 0.45 ? ease(progress / 0.45) : 1 + (target - 1) * ease((progress - 0.45) / 0.55);
  const angle = START + SWEEP * (progress === 0 ? 0 : level);
  const shown = Math.round(value * ease(progress));
  return (
    <li className="rounded-2xl border border-white/10 bg-gradient-to-b from-slate-800 to-slate-950 p-3 text-center shadow-lg">
      <svg viewBox="0 0 120 118" aria-hidden className="mx-auto w-full max-w-52" style={{ direction: 'ltr' }}>
        <circle cx="60" cy="60" r="54" fill="#020617" stroke="#64748b" strokeWidth="2.5" />
        <circle cx="60" cy="60" r="50.5" fill="none" stroke={card.color} strokeOpacity=".25" strokeWidth="1" />
        <path d={arc(START, START + SWEEP)} fill="none" stroke="#1e293b" strokeWidth="6" strokeLinecap="round" />
        {angle > START + 1 && <path d={arc(START, angle)} fill="none" stroke={card.color} strokeWidth="6" strokeLinecap="round" style={{ filter: `drop-shadow(0 0 4px ${card.color})` }} />}
        {Array.from({ length: 11 }, (_, i) => { const d = START + (SWEEP / 10) * i; const [x1, y1] = point(d, 38); const [x2, y2] = point(d, i % 5 ? 35 : 32); return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#cbd5e1" strokeWidth={i % 5 ? 0.8 : 1.6} />; })}
        <text x="27" y="92" fontSize="9" fontWeight="700" fill="#94a3b8" textAnchor="middle">{card.ends[0]}</text>
        <text x="93" y="92" fontSize="9" fontWeight="700" fill="#94a3b8" textAnchor="middle">{card.ends[1] || (max >= 1000 ? `${+(max / 1000).toFixed(1)}k` : max)}</text>
        <g transform={`rotate(${angle} 60 60)`}><path d="M58.4 62 L60 20 L61.6 62 Z" fill="#ef4444" /></g>
        <circle cx="60" cy="60" r="6" fill="#0f172a" stroke="#cbd5e1" strokeWidth="2" />
        <Icon x="50" y="76" width="20" height="20" color={card.color} />
      </svg>
      <strong className="mt-1 block font-display text-2xl font-extrabold tabular-nums text-white sm:text-3xl" dir="ltr">
        <span aria-hidden>{format(shown)}</span><span className="sr-only">{format(value)}</span>
      </strong>
      <span className="block text-sm font-bold text-slate-200">{ar ? card.ar : card.fr}</span>
      {goal > value && <span className="mt-1 block text-xs font-semibold" style={{ color: card.color }}>{ar ? 'هدفنا' : 'Objectif'} <bdi>{format(goal)}</bdi></span>}
    </li>
  );
}

export function MarketCounters() {
  const ar = useStore().lang === 'ar';
  const { data: settings } = useQuery(settingsOptions);
  const counters = settings?.counters;
  const { data } = useQuery({
    queryKey: ['market-counters'],
    staleTime: 60_000,
    refetchInterval: 120_000,
    retry: false,
    queryFn: async () => {
      // Cast: the function comes with migration 0025 and is not in the generated types yet.
      const rpc = supabase.rpc.bind(supabase) as unknown as (fn: string) => PromiseLike<{ data: unknown; error: unknown }>;
      const { data: totals, error } = await rpc('market_counters');
      if (error || !totals) throw new Error('counters unavailable');
      return totals as Record<CounterKey, number>;
    },
  });
  const ready = Boolean(data && counters?.show);
  const { ref, progress } = useStartUp(ready);
  if (!ready || !data || !counters) return null;
  const offline = counters.offlineSales;
  return (
    <div ref={ref}>
      <section aria-labelledby="market-counters" className="mt-8 rounded-3xl bg-slate-950 p-3 sm:p-6">
        <div className="text-center">
          <h2 id="market-counters" className="font-display text-2xl font-extrabold text-white">{ar ? 'سوقنا بالأرقام' : 'Notre marché en chiffres'}</h2>
          <p className="mt-1 inline-flex items-center gap-2 text-sm text-slate-300"><span className="size-2 rounded-full bg-emerald-400" />{ar ? 'أرقام من الموقع، تتحدث تلقائياً' : 'Chiffres du site, mis à jour automatiquement'}</p>
        </div>
        <ul className="mt-4 grid grid-cols-2 gap-2 sm:gap-4 lg:grid-cols-4">
          {COUNTER_KEYS.map((id) => <Gauge key={id} id={id} value={Number(data[id] ?? 0) + (id === 'sales' ? offline : 0)} goal={counters.goals[id]} progress={progress} ar={ar} />)}
        </ul>
        {offline > 0 && <p className="mt-3 text-center text-xs text-slate-400">{ar ? 'عمليات الشراء تشمل المبيعات عبر الهاتف وواتساب.' : 'Les achats incluent les ventes par téléphone et WhatsApp.'}</p>}
      </section>
    </div>
  );
}

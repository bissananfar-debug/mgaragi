import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Fuel, Store } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { settingsOptions } from '@/lib/platform-settings';
import { COUNTER_KEYS, type CounterKey } from '@/lib/counters';
import { useStore } from '@/lib/store';

type Dial = 'temp' | 'fuel' | 'rpm' | 'speed';
const CARDS: Record<CounterKey, { dial: Dial; color: string; rest: number; plain: [string, string]; ar: [string, string]; fr: [string, string] }> = {
  sales: { dial: 'temp', color: '#67e8f9', rest: 0.62, plain: ['عملية شراء', 'Achats'], ar: ['عملية شراء ناجحة', 'قطع غيار تم تسليمها بنجاح للزبائن'], fr: ['Achats réussis', 'Pièces livrées aux clients'] },
  sellers: { dial: 'fuel', color: '#67e8f9', rest: 0.82, plain: ['بائع', 'Vendeurs'], ar: ['بائع مسجل', 'تجار وورش ووكلاء قطع الغيار'], fr: ['Vendeurs inscrits', 'Commerçants et garages'] },
  stores: { dial: 'rpm', color: '#fb5a4b', rest: 0.7, plain: ['متجر', 'Boutiques'], ar: ['متجر', 'متاجر وموزعو قطع الغيار'], fr: ['Boutiques', 'Magasins et distributeurs'] },
  parts: { dial: 'speed', color: '#5ec8ff', rest: 0.72, plain: ['قطعة', 'Pièces'], ar: ['قطعة معروضة', 'قطع غيار وإكسسوارات للبيع'], fr: ['Pièces en ligne', 'Pièces et accessoires à vendre'] },
};

const point = (deg: number, r: number) => { const a = (deg * Math.PI) / 180; return [100 + r * Math.sin(a), 100 - r * Math.cos(a)] as const; };
const arc = (from: number, to: number, r: number) => { const [x1, y1] = point(from, r); const [x2, y2] = point(to, r); return `M${x1} ${y1}A${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${x2} ${y2}`; };
const format = (n: number) => n.toLocaleString('en-US');

/** Scale of each instrument: sweep in degrees, number of small divisions and how often a long one comes. */
const SCALES: Record<Dial, { from: number; to: number; steps: number; long: number; redFrom: number }> = {
  temp: { from: -62, to: 62, steps: 12, long: 6, redFrom: 0.8 },
  fuel: { from: -62, to: 62, steps: 12, long: 6, redFrom: 0.84 },
  rpm: { from: -128, to: 128, steps: 50, long: 5, redFrom: 0.7 },
  speed: { from: -128, to: 128, steps: 50, long: 5, redFrom: 2 },
};

function Symbol({ dial }: { dial: Dial }) {
  const grey = '#cbd5e1';
  if (dial === 'temp') return (
    <>
      {/* coolant thermometer */}
      <g stroke={grey} strokeWidth="2.2" fill="none" strokeLinecap="round"><path d="M100 36v18M100 40h6M100 45h6M100 50h6" /><circle cx="100" cy="57" r="3" fill={grey} /><path d="M86 63q3.500-3 7 0t7 0t7 0t7 0" /></g>
      {/* cart with a check mark */}
      <g transform="translate(78 126)" fill="none" stroke={grey} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round"><path d="M2 6h7l5 22h20l4-14H12" /><circle cx="17" cy="35" r="2.6" fill={grey} /><circle cx="31" cy="35" r="2.6" fill={grey} /></g>
      <circle cx="116" cy="130" r="8.500" fill={grey} /><path d="M112 130l3 3l5-6" fill="none" stroke="#0b1018" strokeWidth="2.4" />
    </>
  );
  if (dial === 'fuel') return (<><Fuel x="90" y="40" width="20" height="20" color={grey} /><Fuel x="81" y="124" width="38" height="38" color={grey} strokeWidth={2.4} /></>);
  if (dial === 'rpm') return (<><text x="100" y="70" fontSize="10" fill="#94a3b8" textAnchor="middle">x1000 RPM</text><Store x="80" y="126" width="40" height="40" color={grey} strokeWidth={2.2} /></>);
  return (
    // shock absorber
    <g transform="translate(100 146) rotate(45)" fill="none" stroke={grey} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
      <circle cy="-22" r="4" /><path d="M0 -18v6M-8 -12h16M-8 -8l16 5M-8 -1l16 5M-8 6l16 5M-8 12h16M0 12v6" /><circle cy="22" r="4" />
    </g>
  );
}

function Instrument({ id, level }: { id: CounterKey; level: number }) {
  const { dial, color } = CARDS[id];
  const { from, to, steps, long, redFrom } = SCALES[dial];
  const sweep = to - from;
  const glow = dial === 'rpm' ? '#ef4444' : dial === 'speed' ? '#38bdf8' : '';
  const labels: [string, number][] = dial === 'temp' ? [['C', 0], ['H', 1]] : dial === 'fuel' ? [['E', 0], ['F', 1]]
    : Array.from({ length: 11 }, (_, i) => [String(dial === 'rpm' ? i : i * 20), i / 10]);
  const short = dial === 'temp' || dial === 'fuel';
  return (
    <svg viewBox="0 0 200 200" aria-hidden className="mx-auto block w-full max-w-60" style={{ direction: 'ltr', filter: glow ? `drop-shadow(0 0 9px ${glow}99)` : 'drop-shadow(0 4px 6px rgb(0 0 0 / .5))' }}>
      <defs>
        <linearGradient id={`chrome-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f8fafc" /><stop offset=".28" stopColor="#94a3b8" /><stop offset=".52" stopColor="#334155" /><stop offset=".76" stopColor="#cbd5e1" /><stop offset="1" stopColor="#475569" />
        </linearGradient>
        <radialGradient id={`face-${id}`} cx=".5" cy=".4" r=".65"><stop offset="0" stopColor="#263041" /><stop offset="1" stopColor="#090d14" /></radialGradient>
      </defs>
      <circle cx="100" cy="100" r="96" fill={`url(#chrome-${id})`} />
      <circle cx="100" cy="100" r="87" fill="#0b0f17" />
      <circle cx="100" cy="100" r="84" fill={`url(#face-${id})`} />
      <path d={arc(from, to, 78)} fill="none" stroke={glow || '#cbd5e1'} strokeWidth="1.6" />
      {redFrom < 1 && <path d={arc(from + sweep * redFrom, to, 74)} fill="none" stroke="#dc2626" strokeWidth="6" />}
      {Array.from({ length: steps + 1 }, (_, i) => {
        const big = i % long === 0;
        const d = from + (sweep * i) / steps;
        const [x1, y1] = point(d, 78); const [x2, y2] = point(d, big ? 67 : 72);
        return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={i / steps >= redFrom ? '#f87171' : '#e2e8f0'} strokeWidth={big ? 2.4 : 1} />;
      })}
      {labels.map(([text, at]) => { const [x, y] = point(from + sweep * at, short ? 55 : 56); return <text key={text} x={x} y={y} fontSize={short ? 19 : 11.5} fontWeight="700" fill="#e2e8f0" textAnchor="middle" dominantBaseline="middle">{text}</text>; })}
      <Symbol dial={dial} />
      <g transform={`rotate(${from + sweep * level} 100 100)`}>
        <g className="garagi-idle">
          <path d="M97 112L99.2 30h1.6L103 112Z" fill={color} style={{ filter: `drop-shadow(0 0 4px ${color})` }} />
        </g>
      </g>
      <circle cx="100" cy="100" r="13" fill="#111827" stroke={color} strokeOpacity=".5" strokeWidth="2" />
      <circle cx="100" cy="100" r="5" fill="#374151" />
    </svg>
  );
}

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

function Gauge({ id, value, progress, ar, ambition }: { id: CounterKey; value: number; progress: number; ar: boolean; ambition: boolean }) {
  const card = CARDS[id];
  const [achieved, hint] = ar ? card.ar : card.fr;
  // An ambition is never worded as something already achieved.
  const label = ambition ? card.plain[ar ? 0 : 1] : achieved;
  const rest = value > 0 ? card.rest : 0;
  // The needle sweeps to the end first, then settles, like a car being switched on.
  const level = progress < 0.45 ? ease(progress / 0.45) : 1 + (rest - 1) * ease((progress - 0.45) / 0.55);
  return (
    <li dir={ar ? 'rtl' : 'ltr'} className={`relative rounded-2xl border border-white/10 bg-gradient-to-b from-[#2b333f] to-[#161c26] px-2 pb-4 text-center shadow-xl sm:px-4 ${ambition ? 'pt-4' : 'pt-10'}`}>
      {!ambition && <span className="absolute end-2 top-2 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-2 py-0.5 text-[10px] font-semibold text-slate-300 sm:text-xs"><span className="size-2 rounded-full bg-emerald-400 shadow-[0_0_6px_#34d399]" />{ar ? 'تحديث تلقائي' : 'Mise à jour auto'}</span>}
      <Instrument id={id} level={progress === 0 ? 0 : level} />
      <strong className="mt-4 block font-display text-3xl font-extrabold tabular-nums text-white sm:text-4xl" dir="ltr">
        <span aria-hidden>{format(Math.round(value * ease(progress)))}</span><span className="sr-only">{format(value)}</span>
      </strong>
      <span className="block text-base font-extrabold text-white sm:text-lg">{label}</span>
      {!ambition && <span className="mt-1 block text-xs text-slate-400 sm:text-sm">{hint}</span>}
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
  const ambition = counters?.ambition === true;
  const ready = Boolean(counters?.show && (ambition || data));
  const { ref, progress } = useStartUp(ready);
  if (!ready || !counters) return null;
  const offline = ambition ? 0 : counters.offlineSales;
  const value = (id: CounterKey) => (ambition ? counters.targets[id] : Number(data?.[id] ?? 0) + (id === 'sales' ? offline : 0));
  return (
    <div ref={ref}>
      <section aria-labelledby="market-counters" className="mt-8 rounded-3xl bg-gradient-to-br from-[#252e3a] to-[#10151d] p-3 sm:p-8">
        <div className="pt-3 text-center sm:pt-0">
          <h2 id="market-counters" className="font-display text-3xl font-extrabold text-white sm:text-4xl">{ambition ? (ar ? 'طموحنا بالأرقام' : 'Nos ambitions en chiffres') : (ar ? 'سوقنا بالأرقام' : 'Notre marché en chiffres')}</h2>
          <p className="mt-2 text-sm text-slate-300 sm:text-lg">{ambition ? (ar ? 'ما نسعى للوصول إليه مع زبائننا وبائعينا' : 'Ce que nous voulons atteindre avec nos clients et vendeurs') : (ar ? 'أرقام حقيقية من سوق قطع غيار السيارات والدراجات' : 'Les vrais chiffres de notre marché de pièces auto et moto')}</p>
        </div>
        <ul dir="ltr" className="mt-6 grid grid-cols-2 gap-2 sm:gap-5 lg:grid-cols-4">
          {COUNTER_KEYS.map((id) => <Gauge key={id} id={id} value={value(id)} progress={progress} ar={ar} ambition={ambition} />)}
        </ul>
        {offline > 0 && <p className="mt-3 text-center text-xs text-slate-400">{ar ? 'عمليات الشراء تشمل المبيعات عبر الهاتف وواتساب.' : 'Les achats incluent les ventes par téléphone et WhatsApp.'}</p>}
      </section>
    </div>
  );
}

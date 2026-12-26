import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Eye, MessageCircle, Package, RotateCcw, ShoppingBag, Store, Wallet } from 'lucide-react';
import { mad } from '@/lib/data';

type Data = { products: { active: boolean; stock: number }[]; vendors: { verified: boolean }[]; orders: { total: number }[]; returns: unknown[] };

export function AdminOverview({ data, ar }: { data: Data; ar: boolean }) {
  const unread = useQuery({
    queryKey: ['admin-support-unread'], refetchInterval: 30_000, retry: false,
    queryFn: async () => { const { count } = await supabase.from('support_messages').select('id', { count: 'exact', head: true }).eq('from_admin', false).eq('read_by_admin', false); return count ?? 0; },
  });
  const visits = useQuery({ queryKey: ['admin-visit-totals'], refetchInterval: 60_000, retry: false, queryFn: async () => {
    // Row level security lets only the admin read these.
    const { data: days, error } = await supabase.from('visit_days').select('day, views');
    if (error) throw error;
    const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Casablanca' });
    return { total: days.reduce((sum, d) => sum + Number(d.views), 0), today: Number(days.find((d) => d.day === today)?.views ?? 0) };
  } });
  const cards = [
    { icon: Eye, value: visits.data ? String(visits.data.total) : '—', label: ar ? 'الزيارات' : 'Visites', hint: visits.data ? `${ar ? 'اليوم' : 'Aujourd’hui'}: ${visits.data.today}` : '', tone: 'from-slate-700 to-slate-500' },
    { icon: Package, value: String(data.products.length), label: ar ? 'القطع' : 'Pièces', hint: ar ? `${data.products.filter(p => p.stock === 0).length} نفدت` : `${data.products.filter(p => p.stock === 0).length} en rupture`, tone: 'from-blue-600 to-sky-400' },
    { icon: Store, value: String(data.vendors.length), label: ar ? 'البائعون' : 'Vendeurs', hint: ar ? `${data.vendors.filter(v => !v.verified).length} غير موثقين` : `${data.vendors.filter(v => !v.verified).length} non vérifiés`, tone: 'from-violet-600 to-fuchsia-400' },
    { icon: ShoppingBag, value: String(data.orders.length), label: ar ? 'الطلبات' : 'Commandes', hint: '', tone: 'from-amber-500 to-orange-400' },
    { icon: Wallet, value: mad(data.orders.reduce((sum, o) => sum + Number(o.total), 0)), label: ar ? 'قيمة الطلبات' : 'Valeur des commandes', hint: '', tone: 'from-emerald-600 to-lime-400' },
    { icon: RotateCcw, value: String(data.returns.length), label: ar ? 'المرتجعات' : 'Retours', hint: '', tone: 'from-rose-600 to-pink-400' },
    { icon: MessageCircle, value: String(unread.data ?? 0), label: ar ? 'رسائل غير مقروءة' : 'Messages non lus', hint: '', tone: 'from-cyan-600 to-teal-400' },
  ];
  return <div className="my-6 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-7">
    {cards.map(({ icon: Icon, value, label, hint, tone }) => <div key={label} className={`relative overflow-hidden rounded-2xl bg-gradient-to-br ${tone} p-4 text-white shadow-md transition hover:-translate-y-0.5 hover:shadow-lg`}>
      <Icon aria-hidden className="absolute -end-2 -top-2 size-16 rotate-12 opacity-20" />
      <strong className="block text-2xl font-extrabold leading-tight">{value}</strong>
      <span className="text-sm font-semibold opacity-95">{label}</span>
      {hint && <span className="mt-1 block text-xs opacity-85">{hint}</span>}
    </div>)}
  </div>;
}

import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import { PackageSearch } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { OrderTracker, type TrackedItem } from '@/components/OrderTracker';
import { useStore } from '@/lib/store';
import { mad } from '@/lib/data';
import { callShop } from '@/lib/shop-extras';

type Result = { code: string; created_at: string; total: number; items: TrackedItem[] };

export const Route = createFileRoute('/track')({
  validateSearch: (s: { code?: unknown }): { code?: string | undefined } => ({ code: s.code ? String(s.code).slice(0, 20) : undefined }),
  head: () => ({ meta: [{ title: 'Suivre ma commande — Garagi' }, { name: 'description', content: 'Suivez votre commande Garagi : acceptation, expédition et livraison.' }, { name: 'robots', content: 'noindex' }] }),
  component: Track,
});

function Track() {
  const { code } = Route.useSearch();
  const { lang } = useStore();
  const ar = lang === 'ar';
  const [result, setResult] = useState<Result | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [phone, setPhone] = useState('');
  const inp = 'w-full rounded-md border bg-background px-3 py-3 text-sm';

  return <div className="mx-auto max-w-lg px-4 py-10">
    <h1 className="flex items-center gap-2 font-display text-2xl font-bold"><PackageSearch className="text-primary" />{ar ? 'تتبع طلبك' : 'Suivre ma commande'}</h1>
    <form className="mt-5 grid gap-3" onSubmit={async e => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      setPhone(String(f.get('phone')));
      setBusy(true); setMessage(''); setResult(null);
      const { data, error } = await supabase.rpc('track_order' as never, { _code: String(f.get('code')), _phone: String(f.get('phone')) } as never);
      setBusy(false);
      if (error) setMessage(ar ? 'خدمة التتبع غير متاحة حاليا.' : 'Suivi indisponible pour le moment.');
      else if (!data) setMessage(ar ? 'لم نجد طلبا بهذا الرقم والهاتف.' : 'Aucune commande avec ce code et ce téléphone.');
      else setResult(data as unknown as Result);
    }}>
      <input name="code" required defaultValue={code ?? ''} dir="ltr" maxLength={20} aria-label={ar ? 'رقم الطلب' : 'Code de commande'} placeholder={ar ? 'رقم الطلب (مثلا PM-…)' : 'Code de commande (PM-…)'} className={inp} />
      <input name="phone" required type="tel" dir="ltr" maxLength={15} aria-label={ar ? 'رقم الهاتف' : 'Téléphone'} placeholder={ar ? 'الهاتف الذي طلبت به (06…)' : 'Téléphone utilisé (06…)'} className={inp} />
      <Button disabled={busy}>{ar ? 'تتبع' : 'Suivre'}</Button>
    </form>
    {message && <p role="status" className="mt-4 rounded-lg bg-secondary p-3 text-sm font-semibold">{message}</p>}
    {result && <article className="mt-5 rounded-xl border bg-card p-4">
      <div className="flex flex-wrap justify-between gap-2"><b dir="ltr">{result.code}</b><span>{new Date(result.created_at).toLocaleDateString('fr-MA')} · {mad(Number(result.total))}</span></div>
      <OrderTracker key={result.code} ar={ar} items={result.items} onRate={async (itemId, rating) => (await callShop<boolean>('rate_vendor', { _code: result.code, _phone: phone, _item_id: itemId, _rating: rating })) === true} />
    </article>}
  </div>;
}

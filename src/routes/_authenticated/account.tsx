import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useState, type FormEvent } from 'react';
import { queryOptions, useSuspenseQuery, useQueryClient } from '@tanstack/react-query';
import { Car, Heart, Megaphone, Package, PackageSearch, RotateCcw, Store, Trash2, UserRound } from 'lucide-react';
import { OrderTracker } from '@/components/OrderTracker';
import { ChangePassword } from '@/components/ChangePassword';
import { VehiclePhoto } from '@/components/VehiclePhoto';
import { Button } from '@/components/ui/button';
import { useRole } from '@/hooks/use-role';
import { supabase } from '@/integrations/supabase/client';
import { ORDER_STAGES, orderStage, type OrderStage } from '@/lib/account';
import { CITIES, mad, isValidVehicle } from '@/lib/data';
import { useStore } from '@/lib/store';

const accountOptions = queryOptions({
  queryKey: ['account'],
  refetchOnMount: 'always',
  queryFn: async () => {
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) throw new Error('Connexion requise');
    const id = u.user.id;
    const [p, v, o, r] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', id).maybeSingle(),
      supabase.from('saved_vehicles').select('*').eq('user_id', id),
      supabase.from('orders').select('*, order_items(*)').eq('user_id', id).order('created_at', { ascending: false }),
      supabase.from('return_requests').select('*').eq('user_id', id),
    ]);
    if (p.error || v.error || o.error || r.error) throw new Error('Compte indisponible');
    return { userId: id, email: u.user.email ?? '', name: String(u.user.user_metadata?.['full_name'] ?? ''), profile: p.data, vehicles: v.data ?? [], orders: o.data ?? [], returns: r.data ?? [] };
  },
});

const TABS = ['orders', 'garage', 'profile', 'returns'] as const;
type Tab = (typeof TABS)[number];

export const Route = createFileRoute('/_authenticated/account')({
  validateSearch: (s: Record<string, unknown>): { tab?: Tab } => (TABS.includes(s['tab'] as Tab) ? { tab: s['tab'] as Tab } : {}),
  loader: ({ context }) => context.queryClient.ensureQueryData(accountOptions),
  head: () => ({ meta: [{ title: 'Mon compte — Garagi' }, { name: 'description', content: 'Vos commandes, véhicules et informations.' }, { name: 'robots', content: 'noindex' }] }),
  errorComponent: () => <p role="alert" className="p-6">Compte indisponible.</p>,
  notFoundComponent: () => <p>Compte introuvable.</p>,
  component: Account,
});

const STAGE_COLOR: Record<OrderStage, string> = {
  pending: 'bg-amber-500', confirmed: 'bg-blue-600', shipping: 'bg-violet-600', delivered: 'bg-green-600', cancelled: 'bg-rose-600',
};

function Account() {
  const { t, lang, garage, setVehicle, vehicle } = useStore();
  const ar = lang === 'ar';
  const { data } = useSuspenseQuery(accountOptions);
  const { isSeller } = useRole();
  const qc = useQueryClient();
  const nav = useNavigate();
  const tab: Tab = Route.useSearch().tab ?? 'orders';
  const [stage, setStage] = useState<OrderStage | 'all'>('all');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const name = data.profile?.full_name || data.name;
  const orders = data.orders.map((order) => ({ ...order, stage: orderStage(order.order_items) }));
  const shown = orders.filter((order) => stage === 'all' || order.stage === stage);
  const input = 'w-full rounded-md border bg-background px-3 py-2.5 text-sm';

  async function refresh() { await qc.invalidateQueries({ queryKey: ['account'] }); }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const value = (key: string) => String(form.get(key) ?? '').trim() || null;
    setBusy(true); setMessage('');
    const { error } = await supabase.from('profiles').upsert({ id: data.userId, full_name: value('full_name'), phone: value('phone'), city: value('city'), address: value('address') });
    setBusy(false);
    if (error) setMessage(ar ? 'تعذر حفظ بياناتك.' : 'Enregistrement impossible.');
    else { setMessage(ar ? 'تم حفظ بياناتك ✓' : 'Informations enregistrées ✓'); await refresh(); }
  }

  async function startSelling() {
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ data: { account_type: 'seller' } });
    setBusy(false);
    if (error) setMessage(ar ? 'تعذر تغيير نوع الحساب.' : 'Changement impossible.');
    else await nav({ to: '/vendor' });
  }

  async function saveVehicles() {
    setBusy(true);
    const rows = garage.filter(isValidVehicle).map((v) => ({ ...v, user_id: data.userId }));
    const { error } = await supabase.from('saved_vehicles').upsert(rows, { onConflict: 'user_id,year,make,model,engine', ignoreDuplicates: true });
    setBusy(false);
    if (error) setMessage(ar ? 'تعذر الحفظ.' : 'Enregistrement impossible.');
    else { setMessage(ar ? 'تم حفظ السيارات ✓' : 'Véhicules enregistrés ✓'); await refresh(); }
  }

  const tabs = [
    { id: 'orders', label: ar ? 'طلباتي' : 'Mes commandes', icon: Package, color: 'bg-blue-600', count: orders.length },
    { id: 'garage', label: ar ? 'سيارتي' : 'Mon véhicule', icon: Car, color: 'bg-rose-600', count: data.vehicles.length },
    { id: 'profile', label: ar ? 'بياناتي' : 'Mes infos', icon: UserRound, color: 'bg-emerald-600', count: 0 },
    { id: 'returns', label: ar ? 'الإرجاع' : 'Retours', icon: RotateCcw, color: 'bg-amber-600', count: data.returns.length },
  ] as const;
  const links = [
    { to: '/favorites', label: ar ? 'المفضلة' : 'Favoris', icon: Heart },
    { to: '/requests', label: ar ? 'اطلب قطعة' : 'Demander une pièce', icon: Megaphone },
    { to: '/track', label: ar ? 'تتبع طلب' : 'Suivre une commande', icon: PackageSearch },
  ] as const;

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="rounded-2xl bg-linear-to-r from-blue-800 to-sky-600 p-5 text-white shadow-lg">
        <p className="text-xs font-bold opacity-85">{isSeller ? (ar ? 'حساب بائع' : 'Compte vendeur') : ar ? 'حساب مشتري' : 'Compte acheteur'}</p>
        <h1 className="font-display text-2xl font-extrabold">{name ? `${ar ? 'مرحباً' : 'Bonjour'} ${name}` : t('account')}</h1>
        {isSeller && <Button asChild variant="secondary" className="mt-3"><Link to="/vendor"><Store />{ar ? 'لوحة متجري' : 'Ma boutique'}</Link></Button>}
      </div>

      <div className="mt-4 grid grid-cols-4 gap-2">
        {tabs.map(({ id, label, icon: Icon, color, count }) => (
          <Link key={id} to="/account" search={{ tab: id }} aria-current={tab === id ? 'page' : undefined} className={`relative flex flex-col items-center gap-2 rounded-2xl border-2 bg-card p-3 text-center text-xs font-bold ${tab === id ? 'border-primary shadow-md' : 'border-border'}`}>
            <span className={`grid size-11 place-items-center rounded-full text-white ${color}`}><Icon className="size-5" /></span>
            {label}
            {count > 0 && <span className="absolute end-1.5 top-1.5 rounded-full bg-accent px-1.5 text-[10px] text-accent-foreground">{count}</span>}
          </Link>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {links.map(({ to, label, icon: Icon }) => <Button key={to} asChild variant="outline" size="sm" className="min-h-11 md:min-h-9"><Link to={to}><Icon />{label}</Link></Button>)}
      </div>
      {message && <p role="status" className="mt-4 rounded-lg bg-secondary p-3 text-sm font-semibold">{message}</p>}

      {tab === 'orders' && (
        <section className="mt-6">
          <div className="flex flex-wrap gap-2">
            {[{ id: 'all' as const, ar: 'الكل', fr: 'Toutes' }, ...ORDER_STAGES].map((s) => (
              <Button key={s.id} size="sm" variant={stage === s.id ? 'default' : 'outline'} onClick={() => setStage(s.id)}>
                {ar ? s.ar : s.fr} ({s.id === 'all' ? orders.length : orders.filter((o) => o.stage === s.id).length})
              </Button>
            ))}
          </div>
          <div className="mt-4 space-y-4">
            {shown.map((order) => {
              const info = ORDER_STAGES.find((s) => s.id === order.stage)!;
              return (
                <article key={order.id} className="rounded-xl border bg-card p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <b className="font-mono">{order.code}</b>
                    <span className={`rounded-full px-3 py-1 text-xs font-bold text-white ${STAGE_COLOR[order.stage]}`}>{ar ? info.ar : info.fr}</span>
                    <span className="text-sm">{new Date(order.created_at).toLocaleDateString('fr-MA')} · {mad(Number(order.total))}</span>
                  </div>
                  <OrderTracker ar={ar} items={order.order_items} />
                </article>
              );
            })}
            {!shown.length && <p className="py-6 text-center text-muted-foreground">{ar ? 'لا توجد طلبات هنا.' : 'Aucune commande ici.'}</p>}
          </div>
        </section>
      )}

      {tab === 'garage' && (
        <section className="mt-6">
          <div className="grid gap-3 sm:grid-cols-2">
            {data.vehicles.map((v) => (
              <article key={v.id} className="rounded-2xl border bg-card p-4">
                <VehiclePhoto make={v.make} model={v.model} year={v.year} ar={ar} className="h-40" />
                <b className="mt-2 block text-lg">{v.make} {v.model}</b>
                <p className="text-sm text-muted-foreground">{v.year} · {v.engine}</p>
                <div className="mt-3 flex gap-2">
                  <Button className="flex-1" onClick={() => { setVehicle({ year: v.year, make: v.make, model: v.model, engine: v.engine }); void nav({ to: '/parts', search: {} }); }}>{ar ? 'قطع سيارتي' : 'Pièces pour ce véhicule'}</Button>
                  <Button size="icon" variant="outline" aria-label={`${ar ? 'حذف' : 'Supprimer'} ${v.make} ${v.model}`} onClick={async () => { const { error } = await supabase.from('saved_vehicles').delete().eq('id', v.id); if (error) setMessage(ar ? 'تعذر الحذف.' : 'Suppression impossible.'); else await refresh(); }}><Trash2 /></Button>
                </div>
              </article>
            ))}
          </div>
          {vehicle && !data.vehicles.length && <div className="mx-auto max-w-sm"><VehiclePhoto make={vehicle.make} model={vehicle.model} year={vehicle.year} ar={ar} className="h-44" /></div>}
          {!data.vehicles.length && <p className="my-3 text-center text-muted-foreground">{ar ? 'اختر سيارتك من الشريط أعلى الصفحة، ثم احفظها هنا.' : 'Choisissez votre véhicule en haut de page, puis enregistrez-le ici.'}</p>}
          <Button className="mt-4" variant="outline" disabled={busy || !garage.length} onClick={() => void saveVehicles()}><Car />{ar ? 'حفظ السيارة المختارة' : 'Enregistrer mon véhicule'}</Button>
        </section>
      )}

      {tab === 'profile' && (
        <section className="mt-6">
          <form key={data.profile?.updated_at ?? 'new'} onSubmit={(e) => void saveProfile(e)} className="grid gap-3 rounded-xl border bg-card p-4 sm:grid-cols-2">
            <label className="grid gap-1.5 text-sm font-medium">{ar ? 'الاسم الكامل' : 'Nom complet'}<input name="full_name" maxLength={120} defaultValue={name} className={input} /></label>
            <label className="grid gap-1.5 text-sm font-medium">{ar ? 'الهاتف' : 'Téléphone'}<input name="phone" type="tel" dir="ltr" maxLength={30} defaultValue={data.profile?.phone ?? ''} className={input} /></label>
            <label className="grid gap-1.5 text-sm font-medium">{ar ? 'المدينة' : 'Ville'}
              <select name="city" defaultValue={data.profile?.city ?? ''} className={input}>
                <option value="">—</option>
                {data.profile?.city && !Object.values(CITIES).flat().includes(data.profile.city) && <option>{data.profile.city}</option>}
                {Object.values(CITIES).flat().map((city) => <option key={city}>{city}</option>)}
              </select>
            </label>
            <label className="grid gap-1.5 text-sm font-medium">{ar ? 'العنوان' : 'Adresse'}<input name="address" maxLength={250} defaultValue={data.profile?.address ?? ''} className={input} /></label>
            <p className="text-sm text-muted-foreground sm:col-span-2" dir="ltr">{data.email}</p>
            <Button disabled={busy} className="sm:col-span-2">{ar ? 'حفظ بياناتي' : 'Enregistrer'}</Button>
          </form>
          <ChangePassword ar={ar} />
          {!isSeller && (
            <div className="mt-6 rounded-xl border-2 border-dashed p-4">
              <p className="font-bold">{ar ? 'تريد بيع قطع الغيار؟' : 'Vous voulez vendre des pièces ?'}</p>
              <p className="mb-3 text-sm text-muted-foreground">{ar ? 'حوّل حسابك إلى حساب بائع، وتبقى لك كل خدمات المشتري.' : 'Passez en compte vendeur : vous gardez tous les services acheteur.'}</p>
              <Button variant="outline" disabled={busy} onClick={() => void startSelling()}><Store />{ar ? 'أريد أن أبيع' : 'Devenir vendeur'}</Button>
            </div>
          )}
        </section>
      )}

      {tab === 'returns' && (
        <section className="mt-6">
          <form className="grid gap-3" onSubmit={async (e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget); setBusy(true);
            const { error } = await supabase.from('return_requests').insert({ user_id: data.userId, order_id: String(f.get('order')), reason: String(f.get('reason')), details: String(f.get('details')) });
            setBusy(false);
            if (error) setMessage(ar ? 'تعذر إرسال الطلب أو سبق إرساله.' : 'Demande impossible ou déjà envoyée.');
            else { setMessage(ar ? 'تم إرسال طلب الإرجاع.' : 'Demande de retour enregistrée.'); await refresh(); }
          }}>
            <select name="order" required aria-label="Commande à retourner" className="rounded-md border bg-background p-3"><option value="">{t('orders')}</option>{data.orders.filter((o) => !data.returns.some((r) => r.order_id === o.id)).map((o) => <option key={o.id} value={o.id}>{o.code}</option>)}</select>
            <select name="reason" required aria-label="Motif du retour" className="rounded-md border bg-background p-3"><option value="incompatible">Pièce non compatible · غير متوافقة</option><option value="defective">Pièce défectueuse · معيبة</option><option value="incorrect">Erreur de commande · خطأ في الطلب</option></select>
            <textarea name="details" maxLength={2000} aria-label="Détails du retour" placeholder="Détails · التفاصيل" className="rounded-md border bg-background p-3" />
            <Button disabled={busy || !data.orders.length}>{t('returns')}</Button>
          </form>
          {data.returns.map((r) => <p key={r.id} className="mt-4 border-t py-3">{data.orders.find((o) => o.id === r.order_id)?.code} · {r.status === 'requested' ? 'Demande reçue · تم استلام الطلب' : r.status}</p>)}
        </section>
      )}
    </div>
  );
}

import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { CARRIERS, DEFAULT_SETTINGS, normalizeSettings, settingsOptions, SOCIAL_NETWORKS, MAX_RENTALS, type PlatformSettings, type Rental } from '@/lib/platform-settings';

export function SettingsPanel({ ar }: { ar: boolean }) {
  const qc = useQueryClient();
  const { data } = useQuery(settingsOptions);
  const [s, setS] = useState<PlatformSettings>(DEFAULT_SETTINGS);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (data) setS(data); }, [data]);

  const Row = ({ label, hint, checked, onChange, disabled }: { label: string; hint?: string; checked: boolean; onChange?: (v: boolean) => void; disabled?: boolean }) => (
    <label className="flex items-center justify-between gap-4 py-3">
      <span><span className="block font-medium">{label}</span>{hint && <span className="text-xs text-muted-foreground">{hint}</span>}</span>
      <Switch checked={checked} disabled={disabled} onCheckedChange={v => onChange?.(v)} />
    </label>
  );

  async function save() {
    setBusy(true);
    setMsg('');
    const next = normalizeSettings(s);
    // Keys managed elsewhere (featured stores, automatic social posts) must survive this save.
    const { data: row, error: readError } = await supabase.from('platform_settings').select('settings').eq('id', 'main').maybeSingle();
    const current = (row?.settings ?? {}) as Record<string, unknown>;
    const merged = { ...current, ...next, featuredStores: normalizeSettings(current).featuredStores };
    const { error } = readError ? { error: readError } : await supabase.from('platform_settings').update({ settings: merged as never, updated_at: new Date().toISOString() }).eq('id', 'main');
    setBusy(false);
    setS(next);
    setMsg(error ? (ar ? 'تعذر الحفظ' : 'Enregistrement impossible') : (ar ? 'تم الحفظ' : 'Enregistré'));
    if (!error) await qc.invalidateQueries({ queryKey: ['platform-settings'] });
  }

  const rental = (id: string, next: Partial<Rental>) => setS({ ...s, rentals: s.rentals.map(r => r.id === id ? { ...r, ...next } : r) });

  const soon = ar ? 'غير مربوط بعد' : 'Pas encore connecté';
  return (
    <div className="max-w-xl space-y-6 py-4">
      <section className="divide-y">
        <h2 className="pb-2 text-lg font-bold">{ar ? 'طرق الدفع' : 'Paiements'}</h2>
        <Row label={ar ? 'الدفع عند الاستلام' : 'Paiement à la livraison'} checked={s.payments.cod} onChange={v => setS({ ...s, payments: { ...s.payments, cod: v } })} />
        <Row label={ar ? 'البطاقة البنكية (CMI)' : 'Carte bancaire (CMI)'} hint={soon} checked={false} disabled />
        <Row label={ar ? 'المحافظ الإلكترونية' : 'Portefeuille mobile'} hint={soon} checked={false} disabled />
      </section>
      <section className="divide-y">
        <h2 className="pb-2 text-lg font-bold">{ar ? 'شركات التوصيل' : 'Transporteurs'}</h2>
        {CARRIERS.map(c => <div key={c.id} className="pb-3"><Row label={c.name} hint={c.kind === 'agency' ? (ar ? 'استلام من الوكالة' : 'Retrait en agence') : (ar ? 'توصيل للمنزل' : 'À domicile')} checked={!!s.carriers[c.id]} onChange={v => setS({ ...s, carriers: { ...s.carriers, [c.id]: v } })} />
          <div className="grid grid-cols-2 gap-2 text-xs">{(['base', 'perItem'] as const).map(k => <label key={k} className="space-y-1"><span>{k === 'base' ? (ar ? 'الثمن الثابت (درهم)' : 'Prix fixe (DH)') : (ar ? 'لكل قطعة إضافية (درهم)' : 'Par pièce en plus (DH)')}</span><input type="number" min={0} max={1000} value={s.carrierRates[c.id]?.[k] ?? 0} onChange={e => setS({ ...s, carrierRates: { ...s.carrierRates, [c.id]: { ...(s.carrierRates[c.id] ?? c.rate), [k]: Math.max(0, Number(e.target.value) || 0) } } })} className="w-full rounded-md border bg-background px-2 py-1 text-sm" /></label>)}</div></div>)}
      </section>
      <section className="divide-y">
        <h2 className="pb-2 text-lg font-bold">{ar ? 'الخدمات' : 'Services'}</h2>
        <Row label={ar ? 'التوصيل + التركيب' : 'Livraison + montage'} checked={s.install} onChange={v => setS({ ...s, install: v })} />
        <Row label={ar ? 'الطلب عبر واتساب' : 'Commande WhatsApp'} checked={s.whatsapp.enabled} onChange={v => setS({ ...s, whatsapp: { ...s.whatsapp, enabled: v } })} />
        <input inputMode="tel" placeholder="212600000000" aria-label={ar ? 'رقم واتساب' : 'Numéro WhatsApp'} value={s.whatsapp.number} onChange={e => setS({ ...s, whatsapp: { ...s.whatsapp, number: e.target.value.replace(/[^0-9]/g, '') } })} className="mt-2 w-full rounded-md border bg-background px-3 py-2 text-sm" />
      </section>
      <section>
        <h2 className="pb-2 text-lg font-bold">{ar ? 'صفحات التواصل الاجتماعي' : 'Réseaux sociaux'}</h2>
        <p className="mb-3 text-sm text-muted-foreground">{ar ? 'أضف الروابط الكاملة وستظهر أيقوناتها أسفل الموقع.' : 'Ajoutez les liens complets ; leurs icônes apparaîtront dans le pied de page.'}</p>
        <div className="grid gap-3">{SOCIAL_NETWORKS.map(network => <label key={network.id} className="grid gap-1.5 text-sm font-medium">{network.label}<input type="url" dir="ltr" aria-label={`${network.label} URL`} placeholder={`https://${network.id}.com/…`} value={s.social[network.id]} onChange={e => setS({ ...s, social: { ...s.social, [network.id]: e.target.value } })} className="w-full rounded-md border bg-background px-3 py-2 text-sm" /></label>)}</div>
      </section>
      <section>
        <h2 className="pb-2 text-lg font-bold">{ar ? 'إشهار شركات كراء السيارات' : 'Agences de location (publicité)'}</h2>
        <p className="mb-3 text-sm text-muted-foreground">{ar ? 'تظهر أسفل الصفحة الرئيسية. اضغط «حفظ الإعدادات» بعد التعديل.' : 'Affichées en bas de l’accueil. Enregistrez après modification.'}</p>
        {s.rentals.map(r => <fieldset key={r.id} className="mb-3 grid grid-cols-2 gap-2 rounded-xl border p-3">
          {([['name', ar ? 'اسم الشركة' : 'Agence', 'text'], ['city', ar ? 'المدينة' : 'Ville', 'text'], ['whatsapp', ar ? 'رقم واتساب' : 'WhatsApp', 'tel'], ['pricePerDay', ar ? 'ثمن اليوم (درهم)' : 'Prix/jour (DH)', 'number'], ['offer', ar ? 'العرض' : 'Offre', 'text'], ['url', ar ? 'الموقع (https://)' : 'Site (https://)', 'url']] as const).map(([key, label, type]) => <label key={key} className="grid gap-1 text-xs">{label}<input type={type} dir={type === 'text' ? 'auto' : 'ltr'} value={r[key] || ''} onChange={e => rental(r.id, { [key]: key === 'pricePerDay' ? Number(e.target.value) : e.target.value })} className="w-full rounded-md border bg-background px-2 py-1.5 text-sm" /></label>)}
          <label className="flex items-center gap-2 text-sm"><Switch checked={r.active} onCheckedChange={active => rental(r.id, { active })} />{ar ? 'ظاهر' : 'Visible'}</label>
          <Button type="button" variant="outline" size="sm" onClick={() => setS({ ...s, rentals: s.rentals.filter(x => x.id !== r.id) })}>{ar ? 'حذف' : 'Supprimer'}</Button>
        </fieldset>)}
        <Button type="button" variant="outline" disabled={s.rentals.length >= MAX_RENTALS} onClick={() => setS({ ...s, rentals: [...s.rentals, { id: crypto.randomUUID(), name: '', city: '', whatsapp: '', pricePerDay: 0, offer: '', url: '', active: true }] })}>{ar ? '➕ إضافة شركة' : '➕ Ajouter une agence'}</Button>
      </section>
      <section>
        <h2 className="pb-2 text-lg font-bold">{ar ? 'عدادات «سوقنا بالأرقام»' : 'Compteurs de l’accueil'}</h2>
        <Row label={ar ? 'إظهار العدادات' : 'Afficher les compteurs'} checked={s.counters.show} onChange={show => setS({ ...s, counters: { ...s.counters, show } })} />
        <Row label={ar ? 'أكتب الأرقام بنفسي' : 'Saisir les chiffres moi-même'} hint={ar ? 'يصبح العنوان «طموحنا بالأرقام»' : 'Le titre devient « Nos ambitions en chiffres »'} checked={s.counters.ambition} onChange={ambition => setS({ ...s, counters: { ...s.counters, ambition } })} />
        {s.counters.ambition ? (
          <div className="grid grid-cols-2 gap-3 py-2">
            {([['sales', ar ? 'عمليات الشراء' : 'Achats'], ['sellers', ar ? 'البائعون' : 'Vendeurs'], ['stores', ar ? 'المتاجر' : 'Boutiques'], ['parts', ar ? 'القطع' : 'Pièces']] as const).map(([key, label]) => <label key={key} className="grid gap-1 text-sm font-medium">{label}<input type="number" min={0} inputMode="numeric" value={s.counters.targets[key] || ''} placeholder="0" onChange={e => setS({ ...s, counters: { ...s.counters, targets: { ...s.counters.targets, [key]: Number(e.target.value) } } })} className="rounded-md border bg-background px-3 py-2" /></label>)}
          </div>
        ) : (
          <label className="grid gap-1 py-2 text-sm font-medium">{ar ? 'مبيعات تمت فعلاً عبر الهاتف أو واتساب' : 'Ventes réelles par téléphone ou WhatsApp'}<input type="number" min={0} inputMode="numeric" value={s.counters.offlineSales || ''} placeholder="0" onChange={e => setS({ ...s, counters: { ...s.counters, offlineSales: Number(e.target.value) } })} className="rounded-md border bg-background px-3 py-2" /><span className="text-xs text-muted-foreground">{ar ? 'تضاف إلى الطلبات المسلمة، ويُكتب للزوار أنها تشمل هذه المبيعات.' : 'Ajoutées aux commandes livrées, et signalées aux visiteurs.'}</span></label>
        )}
      </section>
      <Button disabled={busy} onClick={save}>{busy ? (ar ? 'جاري الحفظ…' : 'Enregistrement…') : (ar ? 'حفظ الإعدادات' : 'Enregistrer')}</Button>
      {msg && <p role="status">{msg}</p>}
    </div>
  );
}

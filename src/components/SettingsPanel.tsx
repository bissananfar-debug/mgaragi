import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { CARRIERS, DEFAULT_SETTINGS, settingsOptions, type PlatformSettings } from '@/lib/platform-settings';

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
    setBusy(true); setMsg('');
    const { error } = await supabase.from('platform_settings').update({ settings: s, updated_at: new Date().toISOString() }).eq('id', 'main');
    setBusy(false);
    setMsg(error ? (ar ? 'تعذر الحفظ' : 'Enregistrement impossible') : (ar ? 'تم الحفظ' : 'Enregistré'));
    if (!error) await qc.invalidateQueries({ queryKey: ['platform-settings'] });
  }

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
        {CARRIERS.map(c => <Row key={c.id} label={c.name} checked={!!s.carriers[c.id]} onChange={v => setS({ ...s, carriers: { ...s.carriers, [c.id]: v } })} />)}
      </section>
      <section className="divide-y">
        <h2 className="pb-2 text-lg font-bold">{ar ? 'الخدمات' : 'Services'}</h2>
        <Row label={ar ? 'التوصيل + التركيب' : 'Livraison + montage'} checked={s.install} onChange={v => setS({ ...s, install: v })} />
        <Row label={ar ? 'الطلب عبر واتساب' : 'Commande WhatsApp'} checked={s.whatsapp.enabled} onChange={v => setS({ ...s, whatsapp: { ...s.whatsapp, enabled: v } })} />
        <input inputMode="tel" placeholder="212600000000" aria-label={ar ? 'رقم واتساب' : 'Numéro WhatsApp'} value={s.whatsapp.number} onChange={e => setS({ ...s, whatsapp: { ...s.whatsapp, number: e.target.value.replace(/[^0-9]/g, '') } })} className="mt-2 w-full rounded-md border bg-background px-3 py-2 text-sm" />
      </section>
      <Button disabled={busy} onClick={save}>{ar ? 'حفظ الإعدادات' : 'Enregistrer'}</Button>
      {msg && <p role="status">{msg}</p>}
    </div>
  );
}

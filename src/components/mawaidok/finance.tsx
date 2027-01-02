import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { getFinance, financeAction, getFollowUps, confirmFollowUp } from '@/lib/finance.functions';
import { moroccoToUtc } from '@/lib/booking';
import { useLanguage, errorText } from './shared';

const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Casablanca' });

export function FinancePage() {
  const { t, fr } = useLanguage();
  const qc = useQueryClient();
  const [month, setMonth] = useState(today().slice(0, 7));
  const get = useServerFn(getFinance), act = useServerFn(financeAction);
  const q = useQuery({ queryKey: ['finance', month], queryFn: () => get({ data: { month } }) });
  const m = useMutation({ mutationFn: act, onSuccess: () => qc.invalidateQueries({ queryKey: ['finance'] }) });
  const [e, setE] = useState({ label: '', amount: '', day: today() });
  if (q.error) return <p className="form-error">{errorText(q.error, fr)}</p>;
  if (!q.data) return <p>…</p>;
  const sum = (l: { amount: number }[]) => l.reduce((s, x) => s + x.amount, 0);
  const income = sum(q.data.visits), spent = sum(q.data.expenses);
  const prices = [0, ...Array.from({ length: 15 }, (_, i) => 100 + i * 50)];
  const price = (label: string, value: number, save: (n: number) => void) => <select aria-label={label} value={value} onChange={ev => save(Number(ev.target.value))}>{(prices.includes(value) ? prices : [...prices, value]).map(v => <option key={v} value={v}>{v} {t('درهم', 'DH')}</option>)}</select>;
  return <>
    <input type="month" value={month} onChange={ev => ev.target.value && setMonth(ev.target.value)} />
    <div className="workspace-stats">{([[t('المداخيل', 'Recettes'), income], [t('المصاريف', 'Dépenses'), spent], [t('الصافي', 'Net'), income - spent]] as const).map(([l, v]) => <div className="stat-card" key={l}><span>{l}</span><strong>{v} {t('درهم', 'DH')}</strong></div>)}</div>
    {m.error && <p className="form-error">{errorText(m.error, fr)}</p>}
    <div className="panel"><p>{t('ثمن الزيارة الافتراضي (درهم)', 'Prix de visite')} {price('price', q.data.price, amount => m.mutate({ data: { action: 'price', amount } }))}</p></div>
    <form className="panel" style={{ marginTop: 20 }} onSubmit={ev => { ev.preventDefault(); m.mutate({ data: { action: 'expense', label: e.label, day: e.day, amount: Math.round(Number(e.amount)) } }, { onSuccess: () => setE({ ...e, label: '', amount: '' }) }); }}>
      <h2>{t('المصاريف', 'Dépenses')}</h2>
      <div className="form-grid"><input required minLength={2} placeholder={t('البيان', 'Libellé')} value={e.label} onChange={ev => setE({ ...e, label: ev.target.value })} />
        <input required type="number" min={1} placeholder={t('المبلغ', 'Montant')} value={e.amount} onChange={ev => setE({ ...e, amount: ev.target.value })} />
        <input required type="date" value={e.day} onChange={ev => setE({ ...e, day: ev.target.value })} /></div>
      <button className="btn btn-green">{t('إضافة', 'Ajouter')}</button>
      {q.data.expenses.map(x => <p key={x.id}>{x.day} · {x.label} · {x.amount} <button type="button" className="btn btn-slate" onClick={() => m.mutate({ data: { action: 'delete', id: x.id } })}>{t('حذف', 'Retirer')}</button></p>)}
    </form>
    <div className="panel" style={{ marginTop: 20 }}><h2>{t('الزيارات المكتملة', 'Visites terminées')}</h2>
      {q.data.visits.map(v => <p key={v.id}>{v.day} · {v.name} · {price(v.name, v.amount, amount => m.mutate({ data: { action: 'paid', id: v.id, amount } }))}</p>)}</div>
  </>;
}

export function FollowUps() {
  const { t, fr } = useLanguage();
  const qc = useQueryClient();
  const get = useServerFn(getFollowUps), confirm = useServerFn(confirmFollowUp);
  const q = useQuery({ queryKey: ['followups'], queryFn: () => get(), refetchInterval: 30000 });
  const m = useMutation({ mutationFn: confirm, onSuccess: () => { qc.invalidateQueries({ queryKey: ['followups'] }); qc.invalidateQueries({ queryKey: ['workspace'] }); } });
  const [times, setTimes] = useState<Record<string, string>>({});
  if (!q.data?.length) return null;
  return <div className="panel" style={{ marginBottom: 20 }}><h2>{t('مراجعات بعد 15 يوماً بانتظار التأكيد', 'Contrôles à confirmer')}</h2>
    {m.error && <p className="form-error">{errorText(m.error, fr)}</p>}
    {q.data.map(f => <p key={f.id}><strong>{f.name}</strong> {f.phone} · {new Date(f.start_at).toLocaleString(fr ? 'fr-MA' : 'ar-MA', { timeZone: 'Africa/Casablanca', dateStyle: 'medium', timeStyle: 'short' })}{' '}
      <input type="datetime-local" aria-label={t('وقت آخر', 'Autre horaire')} onChange={e => setTimes({ ...times, [f.id]: e.target.value })} />{' '}
      <button className="btn btn-green" disabled={m.isPending} onClick={() => { const v = times[f.id]; m.mutate({ data: { id: f.id, start: v ? `${moroccoToUtc(v)}:00Z` : null } }); }}>{t('تأكيد الموعد', 'Confirmer')}</button></p>)}
  </div>;
}

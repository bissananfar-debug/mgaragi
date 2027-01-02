import { useEffect, useState, type ChangeEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Save, ImagePlus, Trash2 } from 'lucide-react';
import { getMyProfile, saveProfile, setHours, workspaceAction } from '@/lib/mawaidok.functions';
import { cities, specialties, type MyProfile } from '@/lib/catalog';
import { moroccoToUtc } from '@/lib/booking';
import { ClinicExtras } from './clinic-extras';
import { EclinicSettings } from './eclinic-settings';
import { useLanguage, errorText, FieldSelect } from './shared';

const dayNames = [['الأحد', 'Dim'], ['الاثنين', 'Lun'], ['الثلاثاء', 'Mar'], ['الأربعاء', 'Mer'], ['الخميس', 'Jeu'], ['الجمعة', 'Ven'], ['السبت', 'Sam']];
type Mode = 'morning' | 'evening' | 'both' | 'continuous' | 'closed';

/** Crop to a centred square and shrink, so the photo stays small enough to store. */
async function squarePhoto(file: File) {
  const image = await createImageBitmap(file);
  const side = Math.min(image.width, image.height);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 320;
  canvas.getContext('2d')!.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, 320, 320);
  return canvas.toDataURL('image/jpeg', 0.82);
}

export function ClinicSettings() {
  const { t, fr } = useLanguage();
  const fn = useServerFn(getMyProfile);
  const query = useQuery({ queryKey: ['my-profile'], queryFn: () => fn() });
  if (query.error) return <div className="form-error">{errorText(query.error, fr)}</div>;
  if (!query.data) return <p>{t('جارٍ التحميل…', 'Chargement…')}</p>;
  return <><ProfileForm doctor={query.data.doctor} />{query.data.doctor && <><EclinicSettings doctor={query.data.doctor} /><ClinicExtras slug={String((query.data.doctor as unknown as {slug:string}).slug)} /><HoursForm hours={query.data.hours} /><TimeOffForm /></>}</>;
}

function ProfileForm({ doctor }: { doctor: MyProfile['doctor'] }) {
  const { t, fr } = useLanguage();
  const qc = useQueryClient();
  const [form, setForm] = useState({
    name_ar: doctor?.name_ar ?? '', name_fr: doctor?.name_fr ?? '', address: doctor?.address ?? '',
    city_slug: doctor?.city_slug ?? '', specialty_slug: doctor?.specialty_slug ?? '',
    slot_duration_min: doctor?.slot_duration_min ?? 30, auto_confirm: doctor?.auto_confirm ?? false,
    fee_range: doctor?.fee_range ?? '', maps_url: doctor?.maps_url ?? '', photo_url: doctor?.photo_url ?? '',
  });
  const [photoError, setPhotoError] = useState(false);
  const saveFn = useServerFn(saveProfile);
  const mutation = useMutation({ mutationFn: saveFn, onSuccess: () => { qc.invalidateQueries({ queryKey: ['my-profile'] }); qc.invalidateQueries({ queryKey: ['catalog'] }); qc.invalidateQueries({ queryKey: ['workspace'] }); } });
  const set = (patch: Partial<typeof form>) => setForm(f => ({ ...f, ...patch }));
  const field = (key: 'name_ar' | 'name_fr' | 'address' | 'maps_url', label: string, props: Record<string, unknown> = {}) =>
    <div className="form-field"><label htmlFor={`p-${key}`}>{label}</label><input id={`p-${key}`} value={form[key]} onChange={e => set({ [key]: e.target.value })} {...props} /></div>;

  async function pick(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try { set({ photo_url: await squarePhoto(file) }); setPhotoError(false); } catch { setPhotoError(true); }
  }

  return <form className="panel" onSubmit={e => { e.preventDefault(); mutation.mutate({ data: { ...form, fee_range: doctor?.fee_range ?? '', slot_duration_min: doctor?.slot_duration_min ?? 30 } }); }}>
    <h2>{t('ملف الطبيب والعيادة', 'Profil du cabinet')}</h2>
    <div className="photo-picker">
      <span className="strip-photo">{form.photo_url ? <img src={form.photo_url} alt="" /> : <ImagePlus />}</span>
      <label className="btn btn-blue"><ImagePlus />{t('اختر صورة', 'Choisir une photo')}<input type="file" accept="image/*" hidden onChange={pick} /></label>
      {form.photo_url && <button type="button" className="btn btn-slate" onClick={() => set({ photo_url: '' })}><Trash2 />{t('حذف الصورة', 'Retirer')}</button>}
    </div>
    {photoError && <p className="form-error">{t('تعذّرت قراءة الصورة. جرّب صورة JPG أو PNG.', 'Image illisible.')}</p>}
    <div className="form-grid">{field('name_ar', t('الاسم بالعربية', 'Nom (arabe)'), { required: true, minLength: 3, maxLength: 100 })}{field('name_fr', t('الاسم بالفرنسية', 'Nom (français)'), { dir: 'ltr', maxLength: 100 })}</div>
    {field('address', t('العنوان', 'Adresse'), { required: true, maxLength: 250 })}
    <div className="form-grid">{field('maps_url', t('رابط خرائط Google', 'Lien Google Maps'), { type: 'url', dir: 'ltr', placeholder: 'https://', maxLength: 500 })}</div>
    <div className="form-grid">
      <FieldSelect label={t('المدينة', 'Ville')} value={form.city_slug} onChange={city_slug => set({ city_slug })} options={cities} placeholder={t('اختر المدينة', 'Ville')} />
      <FieldSelect label={t('التخصص', 'Spécialité')} value={form.specialty_slug} onChange={specialty_slug => set({ specialty_slug })} options={specialties} placeholder={t('اختر التخصص', 'Spécialité')} />
    </div>
    <label className="checkbox-row"><input type="checkbox" checked={form.auto_confirm} onChange={e => set({ auto_confirm: e.target.checked })} />{t('قبول تلقائي بعد التحقق من الهاتف', 'Confirmation automatique')}</label>
    {mutation.error && <p className="form-error">{errorText(mutation.error, fr)}</p>}
    {mutation.isSuccess && <p className="success-box">{t('تم الحفظ.', 'Enregistré.')}</p>}
    <button className="btn btn-green" disabled={mutation.isPending}><Save />{t('حفظ الملف', 'Enregistrer')}</button>
  </form>;
}

function HoursForm({ hours }: { hours: MyProfile['hours'] }) {
  const { t, fr } = useLanguage();
  const qc = useQueryClient();
  const [days, setDays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [mode, setMode] = useState<Mode>('both');
  const [times, setTimes] = useState({ morning: ['09:00', '12:30'], evening: ['15:00', '19:00'], continuous: ['09:00', '17:00'] });
  const fn = useServerFn(setHours);
  const mutation = useMutation({ mutationFn: fn, onSuccess: () => { qc.invalidateQueries({ queryKey: ['my-profile'] }); qc.invalidateQueries({ queryKey: ['catalog'] }); qc.invalidateQueries({ queryKey: ['slots'] }); } });
  useEffect(() => { mutation.reset(); }, [days, mode, times]); // eslint-disable-line react-hooks/exhaustive-deps
  const first = mode === 'both' ? 'morning' : mode === 'closed' ? 'continuous' : mode;
  const range = (key: keyof typeof times, label: string) => <div className="form-grid">{[0, 1].map(i => <div className="form-field" key={i}>
    <label htmlFor={`${key}-${i}`}>{label} — {i ? t('إلى', 'à') : t('من', 'de')}</label>
    <input id={`${key}-${i}`} type="time" required value={times[key][i]} onChange={e => setTimes(v => ({ ...v, [key]: v[key].map((x, j) => j === i ? e.target.value : x) }))} />
  </div>)}</div>;
  const labels: Record<Mode, string> = { morning: t('صباحاً فقط', 'Matin'), evening: t('مساءً فقط', 'Après-midi'), both: t('صباحاً ومساءً', 'Matin et après-midi'), continuous: t('دوام مستمر', 'Journée continue'), closed: t('مغلق', 'Fermé') };
  const periodName = { morning: t('صباحاً', 'Matin'), evening: t('مساءً', 'Après-midi'), continuous: t('مستمر', 'Continu') };

  return <form className="panel" style={{ marginTop: 20 }} onSubmit={e => {
    e.preventDefault();
    const a = times[first]; const b = times.evening;
    mutation.mutate({ data: { days, mode, start1: a[0]!, end1: a[1]!, start2: b[0]!, end2: b[1]! } });
  }}>
    <h2>{t('أوقات العمل (بتوقيت المغرب)', 'Horaires (heure du Maroc)')}</h2>
    <p className="mini-note">{t('1) اختر الأيام', '1) Jours')}</p>
    <div className="day-chips">{dayNames.map((d, i) => <button type="button" key={i} aria-pressed={days.includes(i)} className={`chip ${days.includes(i) ? 'selected' : ''}`} onClick={() => setDays(v => v.includes(i) ? v.filter(x => x !== i) : [...v, i])}>{d[fr ? 1 : 0]}</button>)}</div>
    <p className="mini-note">{t('2) اختر نوع الدوام', '2) Type')}</p>
    <div className="day-chips">{(Object.keys(labels) as Mode[]).map(m => <button type="button" key={m} aria-pressed={mode === m} className={`chip ${mode === m ? 'selected' : ''}`} onClick={() => setMode(m)}>{labels[m]}</button>)}</div>
    {mode !== 'closed' && range(first, mode === 'both' ? t('الفترة الصباحية', 'Matin') : labels[mode])}
    {mode === 'both' && range('evening', t('الفترة المسائية', 'Après-midi'))}
    {mutation.error && <p className="form-error">{errorText(mutation.error, fr)}</p>}
    {mutation.isSuccess && <p className="success-box">{t('تم حفظ الأوقات.', 'Horaires enregistrés.')}</p>}
    <button className="btn btn-green" disabled={mutation.isPending || !days.length}><Save />{t('حفظ الأوقات', 'Enregistrer')}</button>
    <div className="table-wrap" style={{ marginTop: 16 }}><table className="hours-table"><tbody>{dayNames.map((d, i) => {
      const rows = hours.filter(h => h.day === i);
      return <tr key={i}><td>{d[fr ? 1 : 0]}</td><td>{rows.length ? rows.map(h => <span key={h.period} style={{ marginInlineEnd: 18 }}>{periodName[h.period]} <span dir="ltr">{h.start} – {h.end}</span></span>) : <span className="muted">{t('مغلق', 'Fermé')}</span>}</td></tr>;
    })}</tbody></table></div>
  </form>;
}

function TimeOffForm() {
  const { t, fr } = useLanguage();
  const qc = useQueryClient();
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const fn = useServerFn(workspaceAction);
  const mutation = useMutation({ mutationFn: fn, onSuccess: () => { setStart(''); setEnd(''); qc.invalidateQueries({ queryKey: ['slots'] }); qc.invalidateQueries({ queryKey: ['catalog'] }); } });
  const input = (id: string, label: string, value: string, change: (v: string) => void) =>
    <div className="form-field"><label htmlFor={id}>{label}</label><input id={id} type="datetime-local" required value={value} onChange={e => change(e.target.value)} /></div>;
  return <form className="panel" style={{ marginTop: 20 }} onSubmit={e => { e.preventDefault(); mutation.mutate({ data: { action: 'time_off', payload: { start_at: moroccoToUtc(start), end_at: moroccoToUtc(end) } } }); }}>
    <h2>{t('العطل والإجازات (بتوقيت المغرب)', 'Congés (heure du Maroc)')}</h2>
    <div className="form-grid">{input('off-start', t('من', 'Début'), start, setStart)}{input('off-end', t('إلى', 'Fin'), end, setEnd)}</div>
    {mutation.error && <p className="form-error">{errorText(mutation.error, fr)}</p>}
    {mutation.isSuccess && <p className="success-box">{t('تمت إضافة الإجازة.', 'Congé ajouté.')}</p>}
    <button className="btn btn-amber" disabled={mutation.isPending}>{t('إضافة إجازة', 'Ajouter un congé')}</button>
  </form>;
}

import { useQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Navigate } from '@tanstack/react-router';
import { getClinicPage } from '@/lib/eclinic.functions';
import { CardStudio } from './card-studio';
import { useLanguage } from './shared';

export function ClinicExtras({ slug }: { slug: string }) {
  const { t, fr } = useLanguage();
  const fn = useServerFn(getClinicPage);
  const { data: c } = useQuery({ queryKey: ['clinic-page', slug], queryFn: () => fn({ data: { slug } }) });
  if (!c) return null;
  if (c.slug !== slug) return <Navigate to="/dr/$slug" params={{ slug: c.slug }} search={true} replace />;
  const map = c.maps_url || (c.latitude != null && c.longitude != null ? `https://www.google.com/maps?q=${c.latitude},${c.longitude}` : '');
  return <section className="panel" style={{ marginTop: 20 }}>
    {c.photos.length > 0 && <div className="form-grid">{c.photos.map((p, i) => <img key={i} src={p} alt="" style={{ width: '100%', borderRadius: 8 }} />)}</div>}
    {[c.phone_fixed, c.phone_mobile].filter(Boolean).map(p => <p key={p}><a href={`tel:${p.replace(/ /g, '')}`} dir="ltr">{p}</a></p>)}
    {map && <p><a href={map} target="_blank" rel="noreferrer">{t('الموقع على الخريطة', 'Voir sur la carte')}</a></p>}
    {c.certificates.length > 0 && <><h3>{t('الشهادات', 'Diplômes')}</h3><ul>{c.certificates.map((k, i) => <li key={i}>{[k.title, k.issuer, k.year].filter(Boolean).join(' · ')}{k.verified && (fr ? ' ✓ vérifié' : ' ✓ موثقة')}</li>)}</ul></>}
    <CardStudio c={c} />
  </section>;
}

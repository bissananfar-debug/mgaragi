import { Editor, RichText } from '@/components/mawaidok/rich-text';
import { useState } from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { getForum, postForum, type Author } from '@/lib/forum.functions';
import { specialties } from '@/lib/catalog';
import { pageHead } from '@/lib/queries';
import { useLanguage, errorText } from '@/components/mawaidok/shared';

export const Route = createFileRoute('/forum')({ head: () => pageHead('منتدى الأطباء'), component: ForumPage });

function By({ a }: { a: Author }) {
  const { t, fr } = useLanguage();
  if (!a) return <strong>{t('سؤال من مريض', 'Question d’un patient')}</strong>;
  return <Link to="/dr/$slug" params={{ slug: a.slug }} style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
    {a.photo && <img src={a.photo} alt="" style={{ width: 44, height: 44, borderRadius: '50%' }} />}
    <span><strong>{fr ? a.name_fr : a.name_ar}</strong><br /><small>{fr ? a.specialty_fr : a.specialty_ar}</small></span></Link>;
}

function Compose({ specialty, parent, label }: { specialty: string; parent: string | null; label: string }) {
  const { t, fr } = useLanguage();
  const qc = useQueryClient();
  const [body, setBody] = useState('');
  const send = useServerFn(postForum);
  const m = useMutation({ mutationFn: send, onSuccess: () => { setBody(''); qc.invalidateQueries({ queryKey: ['forum'] }); } });
  return <form onSubmit={e => { e.preventDefault(); m.mutate({ data: { specialty, parent, body } }); }}>
    <Editor value={body} onChange={setBody} placeholder={label} />
    {m.error && <p className="form-error">{errorText(m.error, fr)}</p>}
    {m.isSuccess && <p className="success-box">{t('تم الإرسال.', 'Envoyé.')}</p>}
    <button className="btn btn-blue" disabled={m.isPending}>{t('نشر', 'Publier')}</button>
  </form>;
}

function ForumPage() {
  const { t, fr } = useLanguage();
  const [specialty, setSpecialty] = useState('');
  const get = useServerFn(getForum);
  const q = useQuery({ queryKey: ['forum', specialty], queryFn: () => get({ data: { specialty } }) });
  return <main className="container" style={{ paddingBlock: 30 }}>
    <h1>{t('منتدى الأطباء', 'Forum médical')}</h1>
    <select value={specialty} onChange={e => setSpecialty(e.target.value)}>
      <option value="">{t('المنتدى العام', 'Général')}</option>
      {specialties.map(s => <option key={s[0]} value={s[0]}>{fr ? s[2] : s[1]}</option>)}
    </select>
    <p>{t('لا تذكر اسمك أو رقم هاتفك. يظهر سؤال المريض بعد إجابة طبيب. المنتدى لا يعوض الاستشارة ولا يخدم الحالات المستعجلة.', 'N’indiquez ni nom ni téléphone. La question apparaît après la réponse d’un médecin. Pas de remplacement d’une consultation ni d’urgences.')}</p>
    <div className="panel"><Compose key={specialty} specialty={specialty} parent={null} label={q.data?.doctor ? t('شارك زملاءك موضوعاً', 'Partagez un sujet') : t('اكتب سؤالك للأطباء', 'Posez votre question')} /></div>
    {q.error && <p className="form-error">{errorText(q.error, fr)}</p>}
    {q.data?.posts.map(p => <article className="panel" style={{ marginTop: 16 }} key={p.id}>
      <By a={p.author} /><RichText text={p.body} />
      {p.replies.map(r => <div key={r.id} style={{ marginInlineStart: 30, marginBottom: 12 }}><By a={r.author} /><RichText text={r.body} /></div>)}
      {q.data.doctor && <Compose specialty={specialty} parent={p.id} label={t('اكتب ردك', 'Votre réponse')} />}
    </article>)}
  </main>;
}

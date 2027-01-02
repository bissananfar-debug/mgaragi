import { useRef, useState, type ReactNode } from 'react';
import { useLanguage } from './shared';

// تنسيق بسيط آمن: لا يُدرج أي HTML من المستخدم
function inline(s: string): ReactNode[] {
  return s.split(/(\*\*[^*]+\*\*|__[^_]+__|_[^_]+_|https:\/\/\S+)/).map((p, i) =>
    p.startsWith('**') && p.endsWith('**') && p.length > 4 ? <strong key={i}>{p.slice(2, -2)}</strong>
    : p.startsWith('__') && p.endsWith('__') && p.length > 4 ? <u key={i}>{p.slice(2, -2)}</u>
    : p.startsWith('_') && p.endsWith('_') && p.length > 2 ? <em key={i}>{p.slice(1, -1)}</em>
    : p.startsWith('https://') ? <a key={i} href={p} target="_blank" rel="noreferrer nofollow">{p}</a> : p);
}

export function RichText({ text }: { text: string }) {
  return <div dir="auto" style={{ lineHeight: 1.9, overflowWrap: 'anywhere' }}>{text.split('\n').map((l, i) =>
    l.startsWith('## ') ? <h3 key={i}>{inline(l.slice(3))}</h3>
    : l.startsWith('- ') ? <li key={i}>{inline(l.slice(2))}</li>
    : /^\d+\. /.test(l) ? <div key={i} style={{ paddingInlineStart: 20 }}>{inline(l)}</div>
    : l.startsWith('> ') ? <blockquote key={i} style={{ borderInlineStart: '4px solid #1677d2', paddingInlineStart: 12, margin: '6px 0' }}>{inline(l.slice(2))}</blockquote>
    : l ? <p key={i} style={{ margin: '4px 0' }}>{inline(l)}</p> : <br key={i} />)}</div>;
}

export function Editor({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  const { t } = useLanguage();
  const ref = useRef<HTMLTextAreaElement>(null);
  const [preview, setPreview] = useState(false);
  const apply = (before: string, after = '') => {
    const el = ref.current!;
    let a = el.selectionStart; const b = el.selectionEnd;
    if (!after) a = value.lastIndexOf('\n', a - 1) + 1; // تنسيق السطر كله
    const mid = value.slice(a, b);
    onChange(value.slice(0, a) + before + mid + after + value.slice(b));
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(a + before.length, a + before.length + mid.length); });
  };
  const tools: [string, string, string?][] = [['B', '**', '**'], ['I', '_', '_'], ['U', '__', '__'], [t('عنوان', 'Titre'), '## '], ['• ' + t('قائمة', 'Liste'), '- '], ['1.', '1. '], ['❝', '> ']];
  return <div>
    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 6 }}>
      {tools.map(([label, a, b]) => <button type="button" className="btn btn-slate" key={label} disabled={preview} onClick={() => apply(a, b)}>{label}</button>)}
      <button type="button" className="btn btn-blue" onClick={() => setPreview(!preview)}>{preview ? t('تعديل', 'Éditer') : t('معاينة', 'Aperçu')}</button>
    </div>
    {preview ? <div style={{ minHeight: 180 }}><RichText text={value} /></div>
      : <textarea ref={ref} dir="auto" required minLength={10} maxLength={10000} rows={9} style={{ width: '100%', padding: 12 }} placeholder={placeholder} value={value} onChange={e => onChange(e.target.value)} />}
    <small>{value.length} / 10000</small>
  </div>;
}

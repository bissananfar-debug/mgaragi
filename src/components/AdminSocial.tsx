import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Facebook, Instagram, XCircle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { setSocialAuto, shareProduct, socialStatus } from '@/lib/social.functions';
import { Button } from '@/components/ui/button';

type Product = { id: string; name_fr: string; active: boolean };
type Post = { product_id: string; platform: string; status: string; error: string | null };

export function AdminSocial({ ar, products }: { ar: boolean; products: Product[] }) {
  const qc = useQueryClient();
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState('');
  const status = useQuery({ queryKey: ['social-status'], retry: false, staleTime: 60_000, queryFn: () => socialStatus() });
  const posts = useQuery({
    queryKey: ['social-posts'], retry: false, refetchInterval: 20_000,
    queryFn: async () => { const { data, error } = await supabase.from('social_posts').select('product_id, platform, status, error').order('created_at', { ascending: false }).limit(300); if (error) throw error; return (data ?? []) as Post[]; },
  });

  const s = status.data && status.data.ok ? status.data : null;
  const state = (platform: string, id: string) => posts.data?.find(p => p.product_id === id && p.platform === platform);
  const badge = (platform: string, id: string) => {
    const post = state(platform, id);
    if (!post) return <span className="text-muted-foreground">—</span>;
    if (post.status === 'posted') return <CheckCircle2 aria-label={ar ? 'نُشر' : 'Publié'} className="size-5 text-green-600" />;
    if (post.status === 'pending') return <span className="text-xs">…</span>;
    return <span title={post.error ?? ''} className="inline-flex items-center gap-1 text-xs text-destructive"><XCircle className="size-4" />{ar ? 'فشل' : 'Échec'}</span>;
  };

  async function toggleAuto() {
    if (!s) return;
    setBusy('auto');
    await setSocialAuto({ data: { enabled: !s.auto } });
    await qc.invalidateQueries({ queryKey: ['social-status'] });
    setBusy('');
  }
  async function share(id: string) {
    setBusy(id); setMessage('');
    try {
      const r = await shareProduct({ data: { productId: id } });
      setMessage(!r.ok ? (ar ? 'غير مسموح.' : 'Non autorisé.') : r.failed.length ? (ar ? 'فشل النشر على بعض الشبكات، راجع علامة الخطأ.' : 'Échec sur certains réseaux, voir le détail.') : r.shared.length ? (ar ? 'تم النشر ✓' : 'Publié ✓') : (ar ? 'لا شيء جديد للنشر (نُشرت سابقا أو الربط غير مفعّل).' : 'Rien de nouveau à publier (déjà publié ou non configuré).'));
    } catch { setMessage(ar ? 'تعذر النشر.' : 'Publication impossible.'); }
    await qc.invalidateQueries({ queryKey: ['social-posts'] });
    setBusy('');
  }

  const line = (name: string, icon: React.ReactNode, info: { name?: string; error?: string } | null | undefined) => <li className="flex items-center gap-2 text-sm">{icon}<b>{name}</b>
    {info === null ? <span className="text-muted-foreground">{ar ? 'غير مربوط' : 'Non configuré'}</span> : info?.error ? <span className="text-destructive">{ar ? 'خطأ: ' : 'Erreur : '}<bdi dir="ltr" className="break-all">{info.error}</bdi></span> : info ? <span className="text-green-700">{ar ? 'متصل: ' : 'Connecté : '}{info.name}</span> : <span>…</span>}</li>;

  return <div className="space-y-5">
    <section className="rounded-2xl border bg-card p-4">
      <h2 className="font-display text-lg font-bold">{ar ? 'الربط مع فيسبوك وإنستغرام' : 'Facebook et Instagram'}</h2>
      {status.isLoading && <p className="mt-2 text-sm">…</p>}
      {status.data && !status.data.ok && <p role="alert" className="mt-2 text-sm text-destructive">{ar ? 'للمدير فقط.' : 'Réservé aux administrateurs.'}</p>}
      {s && <>
        <ul className="mt-3 space-y-2">{line('Facebook', <Facebook className="size-5 text-blue-600" />, s.facebook)}{line('Instagram', <Instagram className="size-5 text-pink-600" />, s.instagram)}</ul>
        <label className="mt-4 flex items-center gap-3 text-sm font-semibold"><input type="checkbox" className="size-5" checked={s.auto} disabled={busy === 'auto' || (!s.facebook && !s.instagram)} onChange={toggleAuto} />{ar ? 'نشر القطع الجديدة تلقائيا بعد إضافتها' : 'Publier automatiquement les nouvelles pièces'}</label>
        {!s.facebook && !s.instagram && <details className="mt-3 rounded-lg bg-secondary p-3 text-sm"><summary className="cursor-pointer font-semibold">{ar ? 'كيف أفعّل الربط؟' : 'Comment activer ?'}</summary>
          <ol className="mt-2 list-decimal space-y-1 ps-5"><li>{ar ? 'أنشئ تطبيقا في developers.facebook.com وأضف إليه صفحتك.' : "Créez une app sur developers.facebook.com et ajoutez votre Page."}</li><li>{ar ? 'احصل على رمز (Access Token) طويل الأمد بصلاحيات pages_show_list وpages_read_engagement وpages_manage_posts.' : 'Obtenez un Access Token longue durée avec pages_show_list, pages_read_engagement et pages_manage_posts.'}</li><li>{ar ? 'في Cloudflare أضف سرا (Secret) واحدا اسمه META_PAGE_TOKEN. لا تحتاج أي رقم آخر.' : 'Dans Cloudflare, ajoutez un seul Secret : META_PAGE_TOKEN. Aucun identifiant n’est nécessaire.'}</li></ol></details>}
      </>}
    </section>
    {message && <p role="status" className="rounded-lg bg-secondary p-3 text-sm font-semibold">{message}</p>}
    <div className="overflow-x-auto rounded-2xl border bg-card"><table className="w-full text-sm"><thead className="bg-secondary"><tr><th className="p-3 text-start">{ar ? 'القطعة' : 'Pièce'}</th><th className="p-3"><Facebook className="mx-auto size-4 text-blue-600" aria-label="Facebook" /></th><th className="p-3"><Instagram className="mx-auto size-4 text-pink-600" aria-label="Instagram" /></th><th className="p-3" /></tr></thead>
      <tbody>{products.filter(p => p.active).slice(0, 20).map(p => <tr key={p.id} className="border-b"><td className="p-3 font-semibold">{p.name_fr}</td><td className="p-3 text-center">{badge('facebook', p.id)}</td><td className="p-3 text-center">{badge('instagram', p.id)}</td>
        <td className="p-3 text-end"><Button size="sm" variant="outline" disabled={busy === p.id || !s} onClick={() => share(p.id)}>{ar ? 'نشر الآن' : 'Publier'}</Button></td></tr>)}</tbody></table></div>
  </div>;
}

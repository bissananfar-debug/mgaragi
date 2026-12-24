import { createFileRoute } from '@tanstack/react-router';
import { queryOptions, useSuspenseQuery, useQueryClient } from '@tanstack/react-query';
import { Suspense, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useStore } from '@/lib/store';
import { mad } from '@/lib/data';
import { Button } from '@/components/ui/button';
import { SettingsPanel } from '@/components/SettingsPanel';
import { AdminVendors } from '@/components/AdminVendors';
import { AdminFbImporter } from '@/components/AdminFbImporter';
import { AdminProductCreator } from '@/components/AdminProductCreator';
import { AdminSupport } from '@/components/AdminSupport';
import { RequestsInbox } from '@/components/RequestsInbox';
import { ShieldCheck, Eye, EyeOff, Trash2 } from 'lucide-react';

const adminOptions = queryOptions({ queryKey: ['admin-content'], queryFn: async () => {
 const { data: session } = await supabase.auth.getUser(); if (!session.user) throw new Error('Connexion requise');
 const { data: allowed, error } = await supabase.rpc('has_role', { _user_id: session.user.id, _role: 'admin' }); if (error) throw error;
 if (!allowed) return { allowed: false, products: [], vendors: [], orders: [], returns: [] };
 const [p,v,o,r] = await Promise.all([supabase.from('products').select('id,name_fr,oem,price,stock,active').order('created_at',{ascending:false}), supabase.from('vendors').select('id,name,city,verified'), supabase.from('orders').select('id,code,total,status,city,created_at').order('created_at',{ascending:false}),supabase.from('return_requests').select('id,order_id,reason,status,details')]);
 for (const result of [p,v,o,r]) if (result.error) throw result.error;
 return { allowed: true, products: p.data ?? [], vendors: v.data ?? [], orders: o.data ?? [], returns: r.data ?? [] };
} });
export const Route = createFileRoute('/_authenticated/admin')({
 loader: ({context}) => context.queryClient.ensureQueryData(adminOptions),
 head: () => ({meta:[{title:'Administration du contenu — Garagi'},{name:'description',content:'Suivi des pièces, vendeurs, commandes et retours Garagi.'},{property:'og:title',content:'Administration — Garagi'},{property:'og:description',content:'Gestion du contenu de Garagi au Maroc.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary'},{name:'robots',content:'noindex'}]}),
 component: Admin,
 errorComponent: () => <p role="alert" className="p-6">Administration indisponible · تعذر تحميل الإدارة</p>,
});
function Admin() {
 const {data} = useSuspenseQuery(adminOptions); const {lang} = useStore(); const ar = lang === 'ar'; const qc = useQueryClient(); const [tab,setTab] = useState('products'); const [message,setMessage] = useState(''); const [busy,setBusy] = useState(false); const [q,setQ] = useState('');
 async function update(work: PromiseLike<{error: {message:string}|null}>) { setBusy(true); try { const {error} = await work; if (error) throw error; setMessage(ar?'تم الحفظ':'Enregistré'); await qc.invalidateQueries({queryKey:['admin-content']}); await qc.invalidateQueries({queryKey:['market-products']}); } catch {setMessage(ar?'تعذر الحفظ':'Enregistrement impossible');} finally {setBusy(false);} }
 if (!data.allowed) return <div className="mx-auto max-w-4xl px-4 py-12"><ShieldCheck className="size-10 text-primary"/><h1 className="mt-4 text-2xl font-bold">{ar?'الإدارة':'Administration'}</h1><p className="mt-3">{ar?'هاد الصفحة مخصصة لحسابات الإدارة فقط.':'Cette page est réservée aux comptes administrateurs.'}</p></div>;
 return <div className="mx-auto max-w-6xl px-4 py-8"><h1 className="font-display text-2xl font-bold">{ar?'إدارة كراجي':'Administration Garagi'}</h1>
 <div className="my-6 grid grid-cols-2 gap-3 sm:grid-cols-4">{[[data.products.length,ar?'القطع':'Pièces'],[data.vendors.length,ar?'التجار':'Vendeurs'],[data.orders.length,ar?'الطلبات':'Commandes'],[data.returns.length,ar?'المرجعات':'Retours']].map(([value,label])=><div key={label} className="rounded-xl border-s-4 border-primary bg-card p-4 shadow-sm"><strong className="block text-3xl">{value}</strong><span className="text-sm text-muted-foreground">{label}</span></div>)}</div>
 <div className="flex flex-wrap gap-2">{[['add',ar?'➕ إضافة قطعة':'➕ Ajouter'],['products',ar?'القطع':'Pièces'],['vendors',ar?'التجار':'Vendeurs'],['orders',ar?'الطلبات':'Commandes'],['returns',ar?'المرجعات':'Retours'],['requests',ar?'طلبات القطع 📣':'Demandes 📣'],['support',ar?'الدعم 💬':'Support 💬'],['fb',ar?'مستورد فيسبوك ⚡':'Import FB ⚡'],['settings',ar?'الإعدادات':'Réglages']].map(([value,label])=><Button key={value} variant={tab===value?'default':'outline'} onClick={()=>setTab(value ?? 'products')}>{label}</Button>)}</div>
 {message && <p role="status" className="my-3">{message}</p>}
 <div className="mt-5 divide-y">
 {tab==='add' && <AdminProductCreator ar={ar} vendors={data.vendors}/>}
 {tab==='products' && <input aria-label={ar?'بحث في القطع':'Rechercher une pièce'} placeholder={ar?'بحث بالاسم أو OEM…':'Rechercher nom ou OEM…'} value={q} onChange={e=>setQ(e.target.value)} className="mb-2 w-full rounded-md border bg-background p-2.5 text-sm"/>}
 {tab==='products' && data.products.filter(p=>`${p.name_fr} ${p.oem}`.toLowerCase().includes(q.toLowerCase())).map(p=><div key={p.id} className="flex flex-wrap items-center gap-4 py-4"><div className="min-w-0 flex-1"><strong>{p.name_fr}</strong><p className="text-sm text-muted-foreground">OEM {p.oem} · {mad(p.price)} · {p.stock}</p></div><Button disabled={busy} variant="outline" onClick={()=>update(supabase.from('products').update({active:!p.active}).eq('id',p.id))}>{p.active?<EyeOff/>:<Eye/>}{p.active?(ar?'إخفاء':'Masquer'):(ar?'إظهار':'Afficher')}</Button><Button disabled={busy} variant="destructive" size="icon" aria-label={`Supprimer ${p.name_fr}`} onClick={()=>{ if (confirm(ar?'حذف القطعة؟':'Supprimer cette pièce ?')) void update(supabase.from('products').delete().eq('id',p.id)); }}><Trash2/></Button></div>)}
 {tab==='vendors' && <Suspense fallback={<p className="py-4">…</p>}><AdminVendors ar={ar}/></Suspense>}
 {tab==='orders' && data.orders.map(o=><div key={o.id} className="flex flex-wrap justify-between gap-3 py-4"><strong>{o.code}</strong><span>{o.city}</span><span>{mad(o.total)}</span><span>{o.status}</span></div>)}
 {tab==='settings' && <SettingsPanel ar={ar}/>}
 {tab==='support' && <AdminSupport ar={ar}/>}
 {tab==='requests' && <RequestsInbox ar={ar} admin/>}
  {tab==='fb' && <AdminFbImporter ar={ar}/>}
 {tab==='returns' && data.returns.map(r=><div key={r.id} className="flex flex-wrap items-center gap-4 py-4"><div className="flex-1"><strong>{r.reason}</strong><p className="text-sm">{r.details}</p></div><select aria-label={ar?'حالة المرجع':'Statut du retour'} className="rounded-md border bg-background p-2" value={r.status} disabled={busy} onChange={e=>update(supabase.from('return_requests').update({status:e.target.value}).eq('id',r.id))}>{['pending','approved','rejected','completed'].map(s=><option key={s}>{s}</option>)}</select></div>)}
 </div></div>;
}
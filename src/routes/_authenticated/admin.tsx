import { PushToggle } from '@/components/PushToggle';
import { AdminOrders } from '@/components/AdminOrders';
import { createFileRoute } from '@tanstack/react-router';
import { queryOptions, useSuspenseQuery, useQueryClient } from '@tanstack/react-query';
import { Suspense, useRef, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useStore } from '@/lib/store';
import { mad } from '@/lib/data';
import { isAcceptableOem } from '@/lib/oem';
import { Button } from '@/components/ui/button';
import { SettingsPanel } from '@/components/SettingsPanel';
import { AdminVendors } from '@/components/AdminVendors';
import { AdminFbImporter } from '@/components/AdminFbImporter';
import { AdminProductCreator } from '@/components/AdminProductCreator';
import { AdminStats } from '@/components/AdminStats';
import { AdminSupport } from '@/components/AdminSupport';
import { AdminBackup } from '@/components/AdminBackup';
import { AdminOverview } from '@/components/AdminOverview';
import { AdminVisits } from '@/components/AdminVisits';
import { AdminSocial } from '@/components/AdminSocial';
import { RequestsInbox } from '@/components/RequestsInbox';
import { ShieldCheck, Eye, EyeOff, Trash2, Plus, Package, Store, ShoppingBag, RotateCcw, MessageCircle, Share2, Download, Settings, Megaphone } from 'lucide-react';

const adminOptions = queryOptions({ queryKey: ['admin-content'], queryFn: async () => {
 const { data: session } = await supabase.auth.getUser(); if (!session.user) throw new Error('Connexion requise');
 const { data: allowed, error } = await supabase.rpc('has_role', { _user_id: session.user.id, _role: 'admin' }); if (error) throw error;
 if (!allowed) return { allowed: false, products: [], vendors: [], orders: [], returns: [] };
 const [p,v,o,r] = await Promise.all([supabase.from('products').select('id,name_fr,oem,price,stock,active').order('created_at',{ascending:false}), supabase.from('vendors').select('id,name,city,verified,phone,whatsapp'), supabase.from('orders').select('id,code,total,status,city,created_at').order('created_at',{ascending:false}),supabase.from('return_requests').select('id,order_id,reason,status,details')]);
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
 const {data} = useSuspenseQuery(adminOptions); const {lang} = useStore(); const ar = lang === 'ar'; const qc = useQueryClient(); const [tab,setTab] = useState('products'); const tabsRef = useRef<HTMLDivElement>(null);
 // The content opens under the tabs, so bring them to the top of the screen.
 const openTab = (value: string) => { setTab(value); requestAnimationFrame(() => tabsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })); }; const [badOnly,setBadOnly] = useState(false); const [message,setMessage] = useState(''); const [busy,setBusy] = useState(false); const [q,setQ] = useState('');
 async function update(work: PromiseLike<{error: {message:string}|null}>) { setBusy(true); try { const {error} = await work; if (error) throw error; setMessage(ar?'تم الحفظ':'Enregistré'); await qc.invalidateQueries({queryKey:['admin-content']}); await qc.invalidateQueries({queryKey:['market-products']}); } catch {setMessage(ar?'تعذر الحفظ':'Enregistrement impossible');} finally {setBusy(false);} }
 if (!data.allowed) return <div className="mx-auto max-w-4xl px-4 py-12"><ShieldCheck className="size-10 text-primary"/><h1 className="mt-4 text-2xl font-bold">{ar?'الإدارة':'Administration'}</h1><p className="mt-3">{ar?'هاد الصفحة مخصصة لحسابات الإدارة فقط.':'Cette page est réservée aux comptes administrateurs.'}</p></div>;
 return <div className="mx-auto max-w-6xl px-4 py-8"><h1 className="font-display text-2xl font-bold">{ar?'إدارة كراجي':'Administration Garagi'}</h1>
  <PushToggle ar={ar}/>
  <AdminOverview data={data} ar={ar}/>
  <AdminVisits ar={ar}/>
  <AdminBackup ar={ar}/>
  <div ref={tabsRef} className="flex scroll-mt-32 gap-2 overflow-x-auto pb-2 md:scroll-mt-52 md:flex-wrap" role="tablist">{([
    ['add',ar?'➕ إضافة قطعة':'➕ Ajouter',Plus,'bg-emerald-600','text-emerald-600'],
    ['products',ar?'القطع':'Pièces',Package,'bg-blue-600','text-blue-600'],
    ['vendors',ar?'البائعون':'Vendeurs',Store,'bg-violet-600','text-violet-600'],
    ['orders',ar?'الطلبات':'Commandes',ShoppingBag,'bg-amber-500','text-amber-600'],
    ['returns',ar?'المرتجعات':'Retours',RotateCcw,'bg-rose-600','text-rose-600'],
    ['requests',ar?'طلبات القطع':'Demandes',Megaphone,'bg-orange-600','text-orange-600'],
    ['support',ar?'الدعم':'Support',MessageCircle,'bg-cyan-600','text-cyan-600'],
    ['social',ar?'فيسبوك وإنستغرام':'Réseaux sociaux',Share2,'bg-pink-600','text-pink-600'],
    ['fb',ar?'مستورد فيسبوك':'Import FB',Download,'bg-indigo-600','text-indigo-600'],
    ['stats',ar?'الإحصائيات':'Statistiques',Eye,'bg-teal-600','text-teal-600'],
    ['settings',ar?'الإعدادات':'Réglages',Settings,'bg-slate-700','text-slate-600'],
  ] as const).map(([value,label,Icon,on,tone])=><button key={value} role="tab" aria-selected={tab===value} onClick={()=>openTab(value)} className={`inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-bold transition hover:-translate-y-0.5 ${tab===value?`${on} text-white shadow-md`:'border bg-card shadow-sm hover:bg-secondary'}`}><Icon aria-hidden className={`size-4 ${tab===value?'':tone}`}/>{label}</button>)}</div>
 {message && <p role="status" className="my-3">{message}</p>}
 <div className="mt-5 min-h-[70vh] divide-y">
 {tab==='add' && <AdminProductCreator ar={ar} vendors={data.vendors}/>}
 {tab==='products' && <input aria-label={ar?'بحث في القطع':'Rechercher une pièce'} placeholder={ar?'بحث بالاسم أو OEM…':'Rechercher nom ou OEM…'} value={q} onChange={e=>setQ(e.target.value)} className="mb-2 w-full rounded-md border bg-background p-2.5 text-sm"/>}
 {tab==='products' && data.products.some(p=>!isAcceptableOem(p.oem)) && <div className="py-3"><Button variant={badOnly?'default':'outline'} aria-pressed={badOnly} onClick={()=>setBadOnly(!badOnly)}>{ar?'أرقام OEM غير صحيحة':'Références douteuses'} ({data.products.filter(p=>!isAcceptableOem(p.oem)).length})</Button></div>}
 {tab==='products' && data.products.filter(p=>(!badOnly||!isAcceptableOem(p.oem))&&`${p.name_fr} ${p.oem}`.toLowerCase().includes(q.toLowerCase())).map(p=><div key={p.id} className="flex flex-wrap items-center gap-4 py-4"><div className="min-w-0 flex-1"><strong>{p.name_fr}</strong><p className="text-sm text-muted-foreground">OEM {p.oem||'—'} · {mad(p.price)} · {p.stock}{!isAcceptableOem(p.oem)&&<span className="ms-2 rounded bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-900">{ar?'رقم غير صحيح':'Référence douteuse'}</span>}</p></div>{!isAcceptableOem(p.oem)&&<Button disabled={busy} variant="outline" onClick={()=>update(supabase.from('products').update({oem:''}).eq('id',p.id))}>{ar?'مسح الرقم':'Effacer la réf.'}</Button>}<Button disabled={busy} variant="outline" onClick={()=>update(supabase.from('products').update({active:!p.active}).eq('id',p.id))}>{p.active?<EyeOff/>:<Eye/>}{p.active?(ar?'إخفاء':'Masquer'):(ar?'إظهار':'Afficher')}</Button><Button disabled={busy} variant="destructive" size="icon" aria-label={`Supprimer ${p.name_fr}`} onClick={()=>{ if (confirm(ar?'حذف القطعة؟':'Supprimer cette pièce ?')) void update(supabase.from('products').delete().eq('id',p.id)); }}><Trash2/></Button></div>)}
 {tab==='vendors' && <Suspense fallback={<p className="py-4">…</p>}><AdminVendors ar={ar}/></Suspense>}
 {tab==='orders' && <AdminOrders ar={ar}/>}
 {tab==='stats' && <AdminStats ar={ar}/>}
 {tab==='settings' && <SettingsPanel ar={ar}/>}
 {tab==='support' && <AdminSupport ar={ar}/>}
  {tab==='social' && <AdminSocial ar={ar} products={data.products}/>}
 {tab==='requests' && <RequestsInbox ar={ar} admin/>}
  {tab==='fb' && <AdminFbImporter ar={ar}/>}
 {tab==='returns' && data.returns.map(r=><div key={r.id} className="flex flex-wrap items-center gap-4 py-4"><div className="flex-1"><strong>{r.reason}</strong><p className="text-sm">{r.details}</p></div><select aria-label={ar?'حالة المرجع':'Statut du retour'} className="rounded-md border bg-background p-2" value={r.status} disabled={busy} onChange={e=>update(supabase.from('return_requests').update({status:e.target.value}).eq('id',r.id))}>{['pending','approved','rejected','completed'].map(s=><option key={s}>{s}</option>)}</select></div>)}
 </div></div>;
}
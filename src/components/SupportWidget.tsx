import { useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { MessageCircle, Send, X } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useStore } from '@/lib/store';
import { Button } from '@/components/ui/button';

const THREAD_KEY = 'garagi-support-thread';
const CONTACT_KEY = 'garagi-support-contact';

const FAQ = [
  { q: { ar: 'كيف أعرف أن القطعة تناسب سيارتي؟', fr: 'Comment savoir si la pièce convient à ma voiture ?' }, a: { ar: 'اختر سيارتك أو أدخل رقم الهيكل (VIN) في أعلى الصفحة، فتظهر علامة التوافق على كل قطعة. وتأكد دائما من رقم OEM.', fr: "Choisissez votre véhicule ou saisissez le VIN en haut de la page : un badge de compatibilité s'affiche sur chaque pièce. Vérifiez toujours le numéro OEM." } },
  { q: { ar: 'كيف يتم التوصيل والدفع؟', fr: 'Comment se font la livraison et le paiement ?' }, a: { ar: 'يتواصل معك التاجر لتأكيد الطلب. الدفع عند الاستلام متاح حسب المتجر.', fr: 'Le vendeur vous contacte pour confirmer la commande. Le paiement à la livraison est disponible selon le vendeur.' } },
  { q: { ar: 'كيف أطلب إرجاع قطعة؟', fr: 'Comment demander un retour ?' }, a: { ar: 'من صفحة حسابك افتح طلبك واختر «طلب إرجاع» مع ذكر السبب.', fr: "Depuis votre compte, ouvrez votre commande et choisissez « Demande de retour » en indiquant le motif." } },
  { q: { ar: 'كيف أسجل متجري كبائع؟', fr: 'Comment inscrire ma boutique ?' }, a: { ar: 'أنشئ حسابا ثم افتح «متجري» وأكمل بياناتك وطلب التوثيق. أو اكتب لنا هنا.', fr: 'Créez un compte, ouvrez « Ma boutique », complétez vos informations et la demande de vérification. Ou écrivez-nous ici.' } },
];

const read = (key: string) => { try { return localStorage.getItem(key); } catch { return null; } };
const write = (key: string, value: string) => { try { localStorage.setItem(key, value); } catch { /* storage unavailable */ } };

export function SupportWidget() {
  const { lang } = useStore();
  const ar = lang === 'ar';
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<'faq' | 'chat'>('faq');
  const [thread, setThread] = useState('');
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setThread(read(THREAD_KEY) || '');
    try { const saved = JSON.parse(read(CONTACT_KEY) || '{}') as { name?: string; contact?: string }; setName(saved.name ?? ''); setContact(saved.contact ?? ''); } catch { /* ignore */ }
  }, []);

  const messages = useQuery({
    queryKey: ['support-thread', thread], enabled: open && view === 'chat' && Boolean(thread), refetchInterval: 15_000, retry: false,
    queryFn: async () => { const { data, error: rpcError } = await supabase.rpc('support_thread', { _thread: thread }); if (rpcError) throw rpcError; return data ?? []; },
  });
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }); }, [messages.data?.length, open, view]);

  async function send(event: React.FormEvent) {
    event.preventDefault();
    const text = body.trim();
    if (!text || busy) return;
    const id = thread || crypto.randomUUID();
    setBusy(true); setError('');
    const { error: rpcError } = await supabase.rpc('support_send', { _thread: id, _name: name, _contact: contact, _body: text });
    setBusy(false);
    if (rpcError) {
      setError(/Contact required/.test(rpcError.message) ? (ar ? 'اكتب رقم هاتفك أو بريدك لنتمكن من الرد.' : 'Indiquez un téléphone ou un e-mail pour que nous puissions répondre.')
        : /Too many/.test(rpcError.message) ? (ar ? 'رسائل كثيرة، حاول لاحقا.' : 'Trop de messages, réessayez plus tard.') : (ar ? 'تعذر الإرسال.' : "Envoi impossible."));
      return;
    }
    write(THREAD_KEY, id); write(CONTACT_KEY, JSON.stringify({ name, contact }));
    setThread(id); setBody('');
    await qc.invalidateQueries({ queryKey: ['support-thread', id] });
  }

  const field = 'w-full rounded-md border bg-background p-2 text-sm';
  return <>
    <button type="button" onClick={() => setOpen(o => !o)} aria-expanded={open} aria-label={ar ? 'المساعدة والدعم' : 'Aide et support'}
      className="fixed bottom-20 end-3 z-50 grid print:hidden size-12 md:bottom-4 md:end-4 md:size-14 place-items-center rounded-full bg-primary text-primary-foreground shadow-lg">
      {open ? <X /> : <MessageCircle />}
    </button>
    {open && <section data-no-print role="dialog" aria-label={ar ? 'المساعدة والدعم' : 'Aide et support'} className="fixed bottom-36 end-4 z-50 flex h-[min(34rem,calc(100dvh-10rem))] md:bottom-20 md:h-[min(34rem,calc(100dvh-7rem))] w-[min(22rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border bg-card shadow-2xl">
      <header className="bg-primary p-4 text-primary-foreground"><h2 className="font-display text-lg font-bold">{ar ? 'المساعدة والدعم' : 'Aide et support'}</h2><p className="text-xs opacity-90">{ar ? 'فريق كراجي يرد عليك في أقرب وقت' : "L'équipe Garagi vous répond au plus vite"}</p></header>
      <div className="flex border-b text-sm font-semibold" role="tablist">
        {(['faq', 'chat'] as const).map(v => <button key={v} role="tab" aria-selected={view === v} onClick={() => setView(v)} className={`flex-1 p-3 ${view === v ? 'border-b-2 border-primary text-primary' : 'text-muted-foreground'}`}>{v === 'faq' ? (ar ? 'أسئلة شائعة' : 'Questions fréquentes') : (ar ? 'راسل الإدارة' : 'Écrire à Garagi')}</button>)}
      </div>
      {view === 'faq' ? <div className="flex-1 space-y-2 overflow-y-auto p-4">
        {FAQ.map(item => <details key={item.q.fr} className="rounded-lg border p-3"><summary className="cursor-pointer text-sm font-semibold">{item.q[ar ? 'ar' : 'fr']}</summary><p className="mt-2 text-sm text-muted-foreground">{item.a[ar ? 'ar' : 'fr']}</p></details>)}
        <Button className="mt-2 w-full" onClick={() => setView('chat')}>{ar ? 'لم تجد جوابك؟ راسلنا' : 'Pas de réponse ? Écrivez-nous'}</Button>
      </div> : <>
        <div className="flex-1 space-y-2 overflow-y-auto p-4" aria-live="polite">
          {!messages.data?.length && <p className="text-sm text-muted-foreground">{ar ? 'اكتب رسالتك وسنرد عليك هنا أو على رقمك.' : 'Écrivez votre message : nous répondons ici ou sur le contact indiqué.'}</p>}
          {messages.data?.map(m => <div key={m.id} className={`max-w-[85%] whitespace-pre-wrap break-words rounded-xl p-3 text-sm ${m.from_admin ? 'bg-secondary' : 'ms-auto bg-primary text-primary-foreground'}`}>{m.body}</div>)}
          <div ref={end} />
        </div>
        <form onSubmit={send} className="space-y-2 border-t p-3">
          {!thread && <div className="grid grid-cols-2 gap-2">
            <input className={field} value={name} onChange={e => setName(e.target.value)} maxLength={80} placeholder={ar ? 'الاسم' : 'Nom'} aria-label={ar ? 'الاسم' : 'Nom'} />
            <input className={field} value={contact} onChange={e => setContact(e.target.value)} maxLength={120} placeholder={ar ? 'الهاتف أو البريد' : 'Téléphone ou e-mail'} aria-label={ar ? 'الهاتف أو البريد' : 'Téléphone ou e-mail'} />
          </div>}
          {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
          <div className="flex gap-2"><textarea className={`${field} resize-none`} rows={2} maxLength={1000} required value={body} onChange={e => setBody(e.target.value)} placeholder={ar ? 'رسالتك…' : 'Votre message…'} aria-label={ar ? 'رسالتك' : 'Votre message'} />
            <Button type="submit" size="icon" disabled={busy} aria-label={ar ? 'إرسال' : 'Envoyer'}><Send className="rtl:-scale-x-100" /></Button></div>
        </form>
      </>}
    </section>}
  </>;
}

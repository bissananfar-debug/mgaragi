import { useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { Copy, KeyRound, MessageCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { handoverStore, resetStorePassword } from '@/lib/store-handover.functions';
import { generatePassword, loginToEmail } from '@/lib/store-login';

type Store = { id: string; name: string; phone: string | null; whatsapp: string | null };

const ERRORS: Record<string, [string, string]> = {
  no_service_key: ['مفتاح SUPABASE_SERVICE_ROLE_KEY غير مضاف في إعدادات الاستضافة.', 'La clé SUPABASE_SERVICE_ROLE_KEY manque dans l’hébergement.'],
  bad_login: ['اكتب بريداً صحيحاً، أو اسم دخول من 3 إلى 30 حرفاً لاتينياً أو رقماً (بدون فراغ).', 'Email valide, ou identifiant de 3 à 30 lettres/chiffres sans espace.'],
  exists: ['هذا البريد أو الاسم مستعمل في حساب آخر. اختر غيره.', 'Cet email ou identifiant est déjà utilisé.'],
  not_managed: ['هذا المتجر سُلّم من قبل.', 'Cette boutique a déjà été remise.'],
  failed: ['تعذر الحفظ، حاول من جديد.', 'Échec, réessayez.'],
};

/** `resetLogin` set: change the password of a handed-over store; otherwise hand the store over. */
export function StoreHandover({ ar, store, resetLogin, onDone }: { ar: boolean; store: Store; resetLogin?: string | undefined; onDone: () => void }) {
  const handover = useServerFn(handoverStore);
  const reset = useServerFn(resetStorePassword);
  const [login, setLogin] = useState(() => (store.phone || store.whatsapp || '').replace(/\D/g, ''));
  const [password, setPassword] = useState(generatePassword);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState<{ login: string; password: string } | null>(null);
  const input = 'w-full rounded-md border bg-background px-3 py-2 text-sm';

  async function submit() {
    if (!resetLogin && !loginToEmail(login)) return setError('bad_login');
    if (password.length < 8) return setError('short');
    if (!resetLogin && !confirm(ar ? `تسليم متجر «${store.name}» إلى هذا الحساب؟ لا يمكن التراجع من هنا.` : `Remettre « ${store.name} » à ce compte ? Action définitive.`)) return;
    setBusy(true); setError('');
    try {
      const result = resetLogin ? await reset({ data: { vendorId: store.id, password } }) : await handover({ data: { vendorId: store.id, login, password } });
      if (!result.ok) return setError(result.code);
      setDone({ login: result.login, password });
      onDone();
    } catch {
      setError('failed');
    } finally { setBusy(false); }
  }

  if (done) {
    const text = `متجرك «${store.name}» في كراجي جاهز.\nالرابط: ${window.location.origin}/auth\nالدخول: ${done.login}\nكلمة السر: ${done.password}\nغيّر كلمة السر من صفحة «حسابي» بعد أول دخول.`;
    const phone = (store.whatsapp || store.phone || '').replace(/\D/g, '').replace(/^0/, '212');
    return (
      <div className="w-full space-y-2 rounded-md border border-primary bg-card p-3 text-sm">
        <p className="font-bold">{ar ? 'تم. احفظ هذه البيانات الآن، لن تظهر كلمة السر مرة أخرى.' : 'Fait. Notez ces accès : le mot de passe ne sera plus affiché.'}</p>
        <p dir="ltr" className="font-mono">{done.login}<br />{done.password}</p>
        <div className="flex flex-wrap gap-2">
          {phone && <Button asChild><a href={`https://wa.me/${phone}?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer"><MessageCircle />{ar ? 'إرسال عبر واتساب' : 'Envoyer par WhatsApp'}</a></Button>}
          <Button variant="outline" onClick={() => void navigator.clipboard.writeText(text)}><Copy />{ar ? 'نسخ' : 'Copier'}</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid w-full gap-2 rounded-md border bg-card p-3 text-sm">
      {resetLogin ? <p>{ar ? 'اسم الدخول:' : 'Identifiant :'} <b dir="ltr">{resetLogin}</b></p> : (
        <label>{ar ? 'بريد صاحب المتجر، أو اسم دخول (مثلاً رقم هاتفه)' : 'Email du propriétaire, ou identifiant (ex. son téléphone)'}
          <input dir="ltr" className={input} value={login} onChange={(e) => setLogin(e.target.value)} autoComplete="off" />
        </label>
      )}
      <label>{ar ? 'كلمة السر (8 على الأقل)' : 'Mot de passe (8 minimum)'}
        <input dir="ltr" className={input} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="off" />
      </label>
      {error && <p role="alert" className="text-destructive">{error === 'short' ? (ar ? 'كلمة السر قصيرة.' : 'Mot de passe trop court.') : ERRORS[error]?.[ar ? 0 : 1] ?? ERRORS['failed']![ar ? 0 : 1]}</p>}
      <Button disabled={busy} onClick={() => void submit()}><KeyRound />{busy ? '…' : resetLogin ? (ar ? 'حفظ كلمة السر الجديدة' : 'Changer le mot de passe') : (ar ? 'تسليم المتجر' : 'Remettre la boutique')}</Button>
    </div>
  );
}

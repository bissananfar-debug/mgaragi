import { useEffect, useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { Bell, BellOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getPushKey, removePushSubscription, savePushSubscription } from '@/lib/push.functions';
import { fromBase64Url } from '@/lib/web-push';

type State = 'loading' | 'unsupported' | 'ios' | 'off' | 'on';

function keysOf(sub: PushSubscription) {
  const json = sub.toJSON();
  return { endpoint: sub.endpoint, p256dh: json.keys?.['p256dh'] ?? '', auth: json.keys?.['auth'] ?? '' };
}

export function PushToggle({ ar }: { ar: boolean }) {
  const getKey = useServerFn(getPushKey);
  const save = useServerFn(savePushSubscription);
  const remove = useServerFn(removePushSubscription);
  const [state, setState] = useState<State>('loading');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    void (async () => {
      if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
        // iPhone only allows notifications once the site is added to the home screen.
        return setState(/iphone|ipad|ipod/i.test(navigator.userAgent) ? 'ios' : 'unsupported');
      }
      const sub = await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription();
      if (!sub || Notification.permission !== 'granted') return setState('off');
      setState('on');
      await save({ data: { ...keysOf(sub), test: false } });
    })().catch(() => setState('off'));
  }, [save]);

  async function enable() {
    setBusy(true); setMessage('');
    try {
      if ((await Notification.requestPermission()) !== 'granted') {
        return setMessage(ar ? 'التنبيهات مرفوضة. فعّلها من إعدادات المتصفح لهذا الموقع.' : 'Notifications refusées : autorisez-les dans les réglages du navigateur.');
      }
      const { publicKey } = await getKey();
      if (!publicKey) return setMessage(ar ? 'التنبيهات لم تُجهّز بعد على الموقع.' : 'Notifications pas encore configurées sur le site.');
      await navigator.serviceWorker.register('/sw.js');
      const { pushManager } = await navigator.serviceWorker.ready;
      await (await pushManager.getSubscription())?.unsubscribe();
      const sub = await pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: fromBase64Url(publicKey) });
      const { ok } = await save({ data: { ...keysOf(sub), test: true } });
      if (!ok) return setMessage(ar ? 'تعذر الحفظ.' : 'Enregistrement impossible.');
      setState('on');
    } catch {
      setMessage(ar ? 'تعذر تفعيل التنبيهات على هذا المتصفح.' : 'Activation impossible sur ce navigateur.');
    } finally { setBusy(false); }
  }

  async function disable() {
    setBusy(true); setMessage('');
    try {
      const sub = await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription();
      if (sub) { await remove({ data: { endpoint: sub.endpoint } }); await sub.unsubscribe(); }
      setState('off');
    } finally { setBusy(false); }
  }

  if (state === 'loading' || state === 'unsupported') return null;
  return (
    <div className="my-4 flex flex-wrap items-center gap-3 rounded-xl border bg-card p-3 text-sm">
      {state === 'ios' ? <p>{ar ? 'لتصلك تنبيهات الطلبات على الآيفون: افتح الموقع في Safari ← زر المشاركة ← «إضافة إلى الشاشة الرئيسية»، ثم افتح كراجي من الأيقونة.' : 'iPhone : dans Safari, Partager → « Sur l’écran d’accueil », puis ouvrez Garagi depuis l’icône.'}</p>
        : state === 'on' ? <><p className="flex-1 font-semibold">{ar ? 'تنبيهات الطلبات مفعّلة على هذا الجهاز.' : 'Notifications activées sur cet appareil.'}</p><Button variant="outline" disabled={busy} onClick={() => void disable()}><BellOff />{ar ? 'إيقاف' : 'Désactiver'}</Button></>
        : <><p className="flex-1 font-semibold">{ar ? 'توصّل بتنبيه على هاتفك عند كل طلب جديد.' : 'Recevez une alerte à chaque nouvelle commande.'}</p><Button disabled={busy} onClick={() => void enable()}><Bell />{ar ? 'تفعيل التنبيهات' : 'Activer'}</Button></>}
      {message && <p role="status" className="w-full">{message}</p>}
    </div>
  );
}

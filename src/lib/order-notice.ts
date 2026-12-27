import { whatsappHref } from '@/lib/contact';

type Line = { vendor_id: string; name: string; qty: number; vendor_status: string };
type Store = { id: string; name: string; phone?: string | null; whatsapp?: string | null };

/** One WhatsApp message per store, listing only its own open lines. No buyer details are shared. */
export function orderNotices(code: string, lines: Line[], stores: Store[]) {
  const open = lines.filter((l) => l.vendor_status === 'pending' || l.vendor_status === 'accepted');
  return [...new Set(open.map((l) => l.vendor_id))].flatMap((id) => {
    const store = stores.find((s) => s.id === id);
    if (!store) return [];
    const items = open.filter((l) => l.vendor_id === id).map((l) => `- ${l.qty} × ${l.name}`).join('\n');
    const message = `السلام عليكم ${store.name}\nعندكم طلب على Garagi رقم ${code}:\n${items}\nالمرجو تأكيد توفر القطعة.`;
    const href = whatsappHref(store.whatsapp ?? '', message) || whatsappHref(store.phone ?? '', message);
    return [{ id, name: store.name, href }];
  });
}

type BuyerLine = { code: string; buyer: string; phone: string; part: string; qty: number; status: string; carrier?: string | null; store: string; origin: string };

const BUYER_TEXT: Record<string, string> = {
  pending: 'وصلنا طلبك. المرجو تأكيده بالرد على هذه الرسالة قبل أن نرسله.',
  accepted: 'تم قبول طلبك، ونحن نجهزه.',
  shipped: 'تم إرسال طلبك.',
  delivered: 'تم تسليم طلبك. يمكنك تقييم المتجر من صفحة التتبع.',
  rejected: 'نعتذر، القطعة غير متوفرة ولن يتم إرسالها.',
};

/** WhatsApp link with the message about one order line, ready for the seller to send. Empty when there is nothing to send. */
export function buyerNotice(o: BuyerLine): string {
  const text = BUYER_TEXT[o.status];
  if (!text) return '';
  const lines = [
    `السلام عليكم ${o.buyer}`,
    `من متجر ${o.store} على Garagima، بخصوص طلبك ${o.code}:`,
    `- ${o.qty} × ${o.part}`,
    text,
    ...(o.status === 'shipped' && o.carrier ? [`شركة التوصيل: ${o.carrier}`] : []),
    `تتبع طلبك: ${o.origin}/track?code=${encodeURIComponent(o.code)}`,
  ];
  return whatsappHref(o.phone, lines.join('\n'));
}

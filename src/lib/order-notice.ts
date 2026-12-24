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

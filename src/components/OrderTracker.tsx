import { useState } from 'react';
import { Check, ClipboardCheck, PackageCheck, Truck, ShoppingBag, XCircle } from 'lucide-react';
import { STATUS_LABEL, type VendorStatus } from '@/lib/vendor-orders';

export type TrackedItem = { id: string; name: string; qty: number; vendor_status?: string | null; updated_at?: string | null };

const STEPS = [
  { ar: 'تم الطلب', fr: 'Commandé', I: ShoppingBag },
  { ar: 'قبله البائع', fr: 'Accepté', I: ClipboardCheck },
  { ar: 'تم الشحن', fr: 'Expédié', I: Truck },
  { ar: 'تم التسليم', fr: 'Livré', I: PackageCheck },
];
export const stepOf = (status: string) => ({ pending: 0, accepted: 1, shipped: 2, delivered: 3 } as Record<string, number>)[status] ?? -1;

export function OrderTracker({ items, ar, onRate }: { items: TrackedItem[]; ar: boolean; onRate?: (itemId: string, rating: number) => Promise<boolean> }) {
  return <div className="mt-3 space-y-4">{items.map(item => {
    const status = (item.vendor_status ?? 'pending') as VendorStatus;
    const step = stepOf(status);
    return <div key={item.id} className="border-t pt-3">
      <p className="text-sm font-semibold">{item.qty} × {item.name}</p>
      {step < 0
        ? <p className="mt-2 inline-flex items-center gap-2 rounded-full bg-destructive/10 px-3 py-1 text-sm font-bold text-destructive"><XCircle className="size-4" />{STATUS_LABEL[status]?.[ar ? 'ar' : 'fr'] ?? status}</p>
        : <ol className="mt-2 grid grid-cols-4 gap-1">{STEPS.map(({ I, ...label }, i) => <li key={label.fr} aria-current={i === step ? 'step' : undefined} className="flex flex-col items-center gap-1 text-center">
          <span className={`grid size-9 place-items-center rounded-full ${i <= step ? 'bg-green-600 text-white' : 'bg-muted text-muted-foreground'}`}>{i < step ? <Check className="size-5" /> : <I className="size-5" />}</span>
          <span className={`text-[11px] leading-tight ${i <= step ? 'font-bold' : 'text-muted-foreground'}`}>{ar ? label.ar : label.fr}</span>
        </li>)}</ol>}
      {onRate && status === 'delivered' && <RateStore ar={ar} rate={rating => onRate(item.id, rating)} />}
    </div>;
  })}</div>;
}

function RateStore({ ar, rate }: { ar: boolean; rate: (rating: number) => Promise<boolean> }) {
  const [value, setValue] = useState(0);
  const [message, setMessage] = useState('');
  return <div className="mt-3 flex flex-wrap items-center gap-1 text-sm">
    <span className="me-2 font-semibold">{ar ? 'قيّم المتجر:' : 'Notez la boutique :'}</span>
    {[1, 2, 3, 4, 5].map(n => <button key={n} type="button" aria-label={`${n}/5`} className={`text-2xl ${n <= value ? 'text-amber-500' : 'text-muted-foreground'}`} onClick={async () => {
      setMessage('');
      if (await rate(n)) { setValue(n); setMessage(ar ? 'شكراً على تقييمك' : 'Merci pour votre note'); }
      else setMessage(ar ? 'تعذر حفظ التقييم' : 'Note non enregistrée');
    }}>★</button>)}
    {message && <span role="status" className="ms-2 text-xs text-muted-foreground">{message}</span>}
  </div>;
}

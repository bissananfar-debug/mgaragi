import { createFileRoute, Link } from '@tanstack/react-router';
import { useState } from 'react';
import { ChevronDown, ShoppingCart, Store } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FAQ } from '@/lib/faq';
import { SITE_URL } from '@/lib/site';
import { useStore } from '@/lib/store';

export const Route = createFileRoute('/faq')({
  head: () => ({
    meta: [
      { title: 'الأسئلة الشائعة · Questions fréquentes — Garagima' },
      { name: 'description', content: 'أجوبة للزبائن والبائعين في كراجي المغرب: الطلب، الأداء، الإرجاع، فتح متجر وإضافة القطع.' },
    ],
    links: [{ rel: 'canonical', href: `${SITE_URL}/faq` }],
  }),
  component: FaqPage,
});

function FaqPage() {
  const ar = useStore().lang === 'ar';
  const [who, setWho] = useState<'buyers' | 'sellers'>('buyers');
  return <div className="mx-auto max-w-2xl px-4 py-8">
    <h1 className="font-display text-3xl font-extrabold">{ar ? 'الأسئلة الشائعة' : 'Questions fréquentes'}</h1>
    <div className="mt-4 grid grid-cols-2 gap-2" role="group">
      <Button size="lg" variant={who === 'buyers' ? 'default' : 'outline'} aria-pressed={who === 'buyers'} onClick={() => setWho('buyers')}><ShoppingCart />{ar ? 'للزبائن' : 'Clients'}</Button>
      <Button size="lg" variant={who === 'sellers' ? 'default' : 'outline'} aria-pressed={who === 'sellers'} onClick={() => setWho('sellers')}><Store />{ar ? 'للبائعين' : 'Vendeurs'}</Button>
    </div>
    <div className="mt-5 grid gap-3">
      {FAQ[ar ? 'ar' : 'fr'][who].map(({ q, a }) => <details key={q} className="group rounded-xl border bg-card">
        <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-4 py-2 font-bold">{q}<ChevronDown aria-hidden className="ms-auto size-5 shrink-0 transition group-open:rotate-180" /></summary>
        <p className="border-t px-4 py-3 leading-8">{a}</p>
      </details>)}
    </div>
    <p className="mt-6 text-sm">{ar ? 'تريد فتح متجر؟ ' : 'Vous voulez vendre ? '}<Link to="/guide" className="font-bold text-primary underline">{ar ? 'دليل البائع خطوة بخطوة' : 'Guide vendeur pas à pas'}</Link></p>
  </div>;
}

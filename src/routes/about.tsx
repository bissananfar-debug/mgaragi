import { createFileRoute } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { Facebook, Globe, Mail, MessageCircle, Phone } from 'lucide-react';
import { ABOUT, CONTACT } from '@/lib/about';
import { settingsOptions } from '@/lib/platform-settings';
import { SITE_URL } from '@/lib/site';
import { useStore } from '@/lib/store';

export const Route = createFileRoute('/about')({
  head: () => ({
    meta: [
      { title: 'من نحن · À propos — Garagi كراجي' },
      { name: 'description', content: ABOUT.ar.intro.slice(0, 160) },
      { property: 'og:title', content: 'من نحن — كراجي Garagi' },
    ],
    links: [{ rel: 'canonical', href: `${SITE_URL}/about` }],
  }),
  component: About,
});

function About() {
  const ar = useStore().lang === 'ar';
  const text = ABOUT[ar ? 'ar' : 'fr'];
  const { data: settings } = useQuery(settingsOptions);
  const facebook = settings?.social.facebook;
  const links = [
    { I: MessageCircle, label: ar ? 'واتساب' : 'WhatsApp', value: CONTACT.phone, href: `https://wa.me/${CONTACT.phone.replace('+', '')}` },
    { I: Phone, label: ar ? 'الهاتف' : 'Téléphone', value: CONTACT.phone, href: `tel:${CONTACT.phone}` },
    { I: Mail, label: ar ? 'البريد الإلكتروني' : 'E-mail', value: CONTACT.email, href: `mailto:${CONTACT.email}` },
    { I: Globe, label: ar ? 'الموقع' : 'Site web', value: 'www.garagima.com', href: SITE_URL },
    ...(facebook?.startsWith('https://') ? [{ I: Facebook, label: 'Facebook', value: ar ? 'صفحة كراجي - Garagi' : 'Page Garagi', href: facebook }] : []),
  ];
  return <div className="mx-auto max-w-3xl px-4 py-8 leading-8">
    <h1 className="font-display text-3xl font-extrabold">{ar ? 'من نحن' : 'À propos'}</h1>
    <p className="mt-3">{text.intro}</p>
    <h2 className="font-display mt-6 text-xl font-bold text-primary">{ar ? 'رسالتنا' : 'Notre mission'}</h2>
    <p className="mt-1">{text.mission}</p>
    <h2 className="font-display mt-6 text-xl font-bold text-primary">{ar ? 'لماذا تختار كراجي؟' : 'Pourquoi Garagi ?'}</h2>
    <ul className="mt-2 grid gap-3 sm:grid-cols-2">{text.reasons.map(([title, body]) => <li key={title} className="rounded-xl border bg-card p-4"><strong>{title}</strong><p className="text-sm text-muted-foreground">{body}</p></li>)}</ul>
    <h2 className="font-display mt-6 text-xl font-bold text-primary">{ar ? 'رؤيتنا' : 'Notre vision'}</h2>
    <p className="mt-1">{text.vision}</p>
    <h2 className="font-display mt-6 text-xl font-bold text-primary">{ar ? 'تواصل معنا' : 'Contactez-nous'}</h2>
    <p className="mt-1">{text.contact}</p>
    <ul className="mt-3 grid gap-2">{links.map(({ I, label, value, href }) => <li key={label}>
      <a href={href} target={href.startsWith('https://') ? '_blank' : undefined} rel="noopener noreferrer" className="flex min-h-12 items-center gap-3 rounded-xl border bg-card px-4 py-2 hover:border-primary">
        <I aria-hidden className="size-5 shrink-0 text-primary" /><span className="font-bold">{label}</span><bdi dir="ltr" className="ms-auto min-w-0 break-all text-sm text-muted-foreground">{value}</bdi>
      </a>
    </li>)}</ul>
  </div>;
}

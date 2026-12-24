import { createFileRoute, notFound, Link } from '@tanstack/react-router';
import { LEGAL_LINKS, LEGAL_TEXT, type LegalPage } from '@/lib/legal';
import { useStore } from '@/lib/store';
import { SITE_URL } from '@/lib/site';

export const Route = createFileRoute('/legal/$page')({
  loader: ({ params }) => {
    const link = LEGAL_LINKS.find(l => l.page === params.page);
    if (!link) throw notFound();
    return link;
  },
  head: ({ loaderData }) => ({
    meta: [{ title: `${loaderData?.fr ?? 'Informations'} — Garagi` }, { name: 'description', content: `${loaderData?.fr ?? 'Informations'} de la place de marché Garagi au Maroc.` }],
    links: loaderData ? [{ rel: 'canonical', href: `${SITE_URL}/legal/${loaderData.page}` }] : [],
  }),
  notFoundComponent: () => <p className="p-6">Page introuvable.</p>,
  component: Legal,
});

function Legal() {
  const { page } = Route.useParams();
  const { lang } = useStore();
  const link = LEGAL_LINKS.find(l => l.page === page)!;
  return <article className="mx-auto max-w-2xl px-4 py-10">
    <h1 className="font-display text-2xl font-bold">{link[lang]}</h1>
    {LEGAL_TEXT[page as LegalPage][lang].map(s => <section key={s.title} className="mt-6"><h2 className="font-display text-lg font-bold">{s.title}</h2><p className="mt-2 leading-relaxed">{s.text}</p></section>)}
    <nav className="mt-10 flex flex-wrap gap-4 border-t pt-4 text-sm font-semibold">{LEGAL_LINKS.filter(l => l.page !== page).map(l => <Link key={l.page} to="/legal/$page" params={{ page: l.page }} className="underline">{l[lang]}</Link>)}</nav>
  </article>;
}

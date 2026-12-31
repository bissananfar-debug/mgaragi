import { createFileRoute, notFound } from '@tanstack/react-router';
import { loadStore, storeHead, StorePageView } from '@/components/StorePageView';
import { fetchStoreId } from '@/lib/market.functions';
import { SITE_URL } from '@/lib/site';

// The seller's own address, printed on store cards and QR codes. It stays in the address bar.
export const Route = createFileRoute('/s/$slug')({
  loader: async ({ params, context }) => {
    const slug = params.slug.toLowerCase();
    const id = await fetchStoreId({ data: { slug } });
    if (!id) throw notFound();
    return { ...(await loadStore(id, context.queryClient)), slug };
  },
  head: ({ loaderData }) => ({
    ...storeHead(loaderData),
    links: loaderData ? [{ rel: 'canonical', href: `${SITE_URL}/s/${loaderData.slug}` }] : [],
  }),
  notFoundComponent: () => <p className="p-6">Boutique introuvable · المتجر غير موجود</p>,
  errorComponent: () => <p role="alert" className="p-6">Boutique indisponible · تعذر فتح المتجر</p>,
  component: ShortStorePage,
});

function ShortStorePage() {
  const { id, store, slug } = Route.useLoaderData();
  return <StorePageView id={id} store={store} slug={slug} />;
}

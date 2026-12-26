import { createFileRoute, notFound, redirect } from '@tanstack/react-router';
import { fetchStoreId } from '@/lib/market.functions';

// The short permanent address printed on store cards and QR codes.
export const Route = createFileRoute('/s/$slug')({
  loader: async ({ params }) => {
    const id = await fetchStoreId({ data: { slug: params.slug.toLowerCase() } });
    if (!id) throw notFound();
    throw redirect({ href: `/store/${encodeURIComponent(id)}?src=card`, replace: true });
  },
  notFoundComponent: () => <p className="p-6">Boutique introuvable · المتجر غير موجود</p>,
  errorComponent: () => <p role="alert" className="p-6">Boutique indisponible · تعذر فتح المتجر</p>,
});

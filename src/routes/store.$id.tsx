import { createFileRoute, redirect } from "@tanstack/react-router";
import { loadStore, storeHead, StorePageView } from "@/components/StorePageView";

export const Route = createFileRoute("/store/$id")({
  // A store that chose its own link is always shown under it.
  loader: async ({ params, context, location }) => {
    const data = await loadStore(params.id, context.queryClient);
    if (data.slug) throw redirect({ href: `/s/${data.slug}${location.searchStr}`, replace: true });
    return data;
  },
  head: ({ loaderData }) => storeHead(loaderData),
  notFoundComponent: () => <p className="p-6">Boutique introuvable.</p>,
  errorComponent: () => <p role="alert" className="p-6">Boutique indisponible.</p>,
  component: StorePage,
});

function StorePage() {
  const { id, store } = Route.useLoaderData();
  return <StorePageView id={id} store={store} />;
}

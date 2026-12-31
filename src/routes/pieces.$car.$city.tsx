import { createFileRoute, notFound } from "@tanstack/react-router";
import { CarParts, carHead } from "@/components/CarParts";
import { carBySlug, cityBySlug } from "@/lib/car-pages";
import { marketOptions } from "@/lib/market";

export const Route = createFileRoute("/pieces/$car/$city")({
  head: ({ params }) => carHead(cityBySlug(params.city) ? carBySlug(params.car) : null, cityBySlug(params.city)),
  loader: async ({ context, params }) => {
    if (!carBySlug(params.car) || !cityBySlug(params.city)) throw notFound();
    await context.queryClient.ensureQueryData(marketOptions);
  },
  component: Page,
});

function Page() {
  const params = Route.useParams();
  const car = carBySlug(params.car);
  const city = cityBySlug(params.city);
  return car && city ? <CarParts car={car} city={city} /> : null;
}

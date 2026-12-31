import { createFileRoute, notFound } from "@tanstack/react-router";
import { CarParts, carHead } from "@/components/CarParts";
import { carBySlug } from "@/lib/car-pages";
import { marketOptions } from "@/lib/market";

export const Route = createFileRoute("/pieces/$car/")({
  head: ({ params }) => carHead(carBySlug(params.car), null),
  loader: async ({ context, params }) => {
    if (!carBySlug(params.car)) throw notFound();
    await context.queryClient.ensureQueryData(marketOptions);
  },
  component: Page,
});

function Page() {
  const car = carBySlug(Route.useParams().car);
  return car ? <CarParts car={car} city={null} /> : null;
}

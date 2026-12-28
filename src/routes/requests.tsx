import { createFileRoute } from "@tanstack/react-router";
import { Share2 } from "lucide-react";
import { whatsappShare } from "@/lib/share";
import { useQuery } from "@tanstack/react-query";
import { RequestForm } from "@/components/RequestForm";
import { publicRequestsOptions } from "@/lib/part-requests";
import { useStore } from "@/lib/store";

type S = { part?: string | undefined; vehicle?: string | undefined };
const text = (value: unknown) => (typeof value === "string" && value ? value.slice(0, 120) : undefined);

export const Route = createFileRoute("/requests")({
  validateSearch: (s: Record<string, unknown>): S => ({ part: text(s["part"]), vehicle: text(s["vehicle"]) }),
  head: () => ({
    meta: [
      { title: "Demander une pièce — Garagi · طلبات القطع" },
      { name: "description", content: "Écrivez la pièce auto ou moto que vous cherchez, les vendeurs Garagi vous contactent." },
    ],
  }),
  component: Requests,
});

function Requests() {
  const { part, vehicle } = Route.useSearch();
  const { lang } = useStore();
  const ar = lang === "ar";
  const { data = [] } = useQuery(publicRequestsOptions);
  return (
    <div className="mx-auto grid max-w-6xl items-start gap-6 px-4 py-8 md:grid-cols-2">
      <section>
        <h1 className="font-display mb-3 text-2xl font-bold">{ar ? "اكتب طلبك" : "Votre demande"}</h1>
        <RequestForm key={`${part}|${vehicle}`} part={part ?? ""} vehicle={vehicle ?? ""} />
      </section>
      <section>
        <h2 className="font-display mb-3 text-2xl font-bold">{ar ? "آخر الطلبات" : "Dernières demandes"}</h2>
        {!data.length && <p className="text-muted-foreground">{ar ? "لا توجد طلبات منشورة بعد." : "Aucune demande publiée."}</p>}
        <ul className="space-y-2">
          {data.map((r) => (
            <li key={r.id} className="rounded-xl border bg-card p-3">
              <p className="font-bold" dir="auto">{r.part}</p>
              <p className="text-sm text-muted-foreground" dir="auto">{[r.vehicle, r.city, new Date(r.created_at).toLocaleDateString(ar ? "ar-MA" : "fr-MA")].filter(Boolean).join(" · ")}</p>
              <a href={whatsappShare(ar ? `مطلوب: ${r.part}${r.vehicle ? ` · ${r.vehicle}` : ""} — ${r.city}. عندك القطعة أو تعرف من يبيعها؟` : `Recherché : ${r.part}${r.vehicle ? ` · ${r.vehicle}` : ""} — ${r.city}. Vous l’avez ?`, "/requests")} target="_blank" rel="noreferrer" className="mt-2 inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-green-700 md:min-h-0"><Share2 className="size-4" />{ar ? "تعرف من عنده؟ أرسل الطلب" : "Transférer la demande"}</a>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

import { createFileRoute } from "@tanstack/react-router";
import { RequestForm } from "@/components/RequestForm";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/import")({
  head: () => ({
    meta: [
      { title: "Commander de l’étranger — Garagi · اطلب من الخارج" },
      { name: "description", content: "Pièce introuvable au Maroc ? Envoyez la référence ou le lien et recevez un devis d’importation." },
    ],
  }),
  component: Import,
});

const STEPS = [
  { ar: "أرسل رابط القطعة أو رقمها", fr: "Envoyez le lien ou la référence" },
  { ar: "نتصل بك بالثمن شامل الشحن والجمارك", fr: "Nous vous donnons le prix, transport et douane compris" },
  { ar: "بعد موافقتك نطلبها وتصلك", fr: "Après votre accord, nous la commandons" },
];

function Import() {
  const { lang } = useStore();
  const ar = lang === "ar";
  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="font-display text-2xl font-bold">{ar ? "اطلب قطعة من الخارج" : "Commander une pièce de l’étranger"}</h1>
      <ol className="my-4 grid gap-2">{STEPS.map((s, i) => <li key={s.fr} className="flex items-center gap-3 rounded-lg bg-secondary p-3 text-sm font-semibold"><span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">{i + 1}</span>{ar ? s.ar : s.fr}</li>)}</ol>
      <p className="mb-4 text-sm text-muted-foreground">{ar ? "المدة والثمن يحددان في العرض. لا تدفع شيئاً قبل أن توافق عليه." : "Le délai et le prix figurent dans le devis. Vous ne payez rien avant de l’accepter."}</p>
      <RequestForm abroad />
    </div>
  );
}

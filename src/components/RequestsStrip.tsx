import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Megaphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RequestForm } from "@/components/RequestForm";
import { publicRequestsOptions } from "@/lib/part-requests";
import { useStore } from "@/lib/store";

/** Moving strip of approved customer requests, with the form one tap away. */
export function RequestsStrip() {
  const { lang } = useStore();
  const ar = lang === "ar";
  const { data = [] } = useQuery(publicRequestsOptions);
  const [open, setOpen] = useState(false);
  // Without real requests the strip only invites; it never invents customers.
  const items = data.length
    ? data.map((r) => `${r.part}${r.vehicle ? ` · ${r.vehicle}` : ""} — ${r.city}`)
    : ar
      ? ["تبحث عن قطعة؟ اكتب طلبك", "لم تجد القطعة؟ دع الباعة يبحثون عنها", "اذكر السيارة والسنة والقطعة"]
      : ["Vous cherchez une pièce ? Écrivez votre demande", "Introuvable ? Laissez les vendeurs chercher", "Indiquez véhicule, année et pièce"];
  // Repeated so the loop stays seamless on wide screens.
  const run = Array.from({ length: Math.max(1, Math.ceil(6 / items.length)) }, () => items).flat();

  return (
    <section className="mt-6 overflow-hidden rounded-2xl border-2 border-accent bg-card" aria-label={ar ? "طلبات الزبائن" : "Demandes des clients"}>
      <div className="flex flex-wrap items-center gap-3 px-4 py-3">
        <Megaphone className="size-6 text-accent" />
        <h2 className="font-display text-lg font-extrabold">{ar ? "طلبات القطع" : "Pièces recherchées"}</h2>
        <div className="ms-auto flex gap-2">
          <Button asChild variant="outline" size="sm"><Link to="/requests" search={{}}>{ar ? "كل الطلبات" : "Toutes"}</Link></Button>
          <Button size="sm" className="bg-accent text-accent-foreground" aria-expanded={open} onClick={() => setOpen(!open)}>{ar ? "اكتب طلبك" : "Écrire ma demande"}</Button>
        </div>
      </div>
      <div className="garagi-ticker border-t bg-foreground py-2.5 text-background" dir="ltr">
        <div className="garagi-ticker-track" style={{ animationDuration: `${run.length * 7}s` }}>
          {[0, 1].map((copy) => (
            <ul key={copy} aria-hidden={copy === 1} className="flex shrink-0">
              {run.map((text, i) => (
                <li key={i} dir="auto" className="mx-3 whitespace-nowrap rounded-full border border-background/30 px-4 py-1 text-sm">🔧 {text}</li>
              ))}
            </ul>
          ))}
        </div>
      </div>
      {open && <div className="p-3"><RequestForm /></div>}
    </section>
  );
}

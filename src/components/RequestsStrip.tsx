import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { List, Megaphone, Pause, PenLine, Play } from "lucide-react";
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
  const [paused, setPaused] = useState(false);
  // Without real requests the strip only invites; it never invents customers.
  const items = data.length
    ? data.map((r) => `${r.part}${r.vehicle ? ` · ${r.vehicle}` : ""} — ${r.city}`)
    : ar
      ? ["تبحث عن قطعة؟ اكتب طلبك", "لم تجد القطعة؟ دع الباعة يبحثون عنها", "اذكر السيارة والسنة والقطعة"]
      : ["Vous cherchez une pièce ? Écrivez votre demande", "Introuvable ? Laissez les vendeurs chercher", "Indiquez véhicule, année et pièce"];
  // Repeated so the loop stays seamless on wide screens.
  const run = Array.from({ length: Math.max(1, Math.ceil(6 / items.length)) }, () => items).flat();

  const colors = ["from-rose-500 to-orange-400", "from-sky-500 to-indigo-500", "from-emerald-500 to-teal-400", "from-fuchsia-500 to-violet-500", "from-amber-500 to-red-500"];
  const lane = (list: string[], reverse: boolean) => (
    <div className="garagi-ticker py-1" dir="ltr">
      <div className="garagi-ticker-track" style={{ animationDuration: `${list.length * (reverse ? 9 : 7)}s`, animationDirection: reverse ? "reverse" : "normal" }}>
        {[0, 1].map((copy) => (
          <ul key={copy} aria-hidden={copy === 1 || reverse} className="flex shrink-0">
            {list.map((text, i) => (
              <li key={i} dir="auto" className={`mx-2 flex items-center gap-2 whitespace-nowrap rounded-full bg-gradient-to-r ${colors[(i + (reverse ? 2 : 0)) % colors.length]} px-3 py-1 text-xs font-bold text-white`}>
                <span aria-hidden="true">{reverse ? "🚗" : "🔧"}</span>{text}
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  );

  return (
    <section className={`mt-4 overflow-hidden rounded-2xl bg-gradient-to-br from-rose-600 via-orange-500 to-amber-400 p-[2px] ${paused ? "garagi-paused" : ""}`} aria-label={ar ? "طلبات الزبائن" : "Demandes des clients"}>
      <div className="overflow-hidden rounded-[0.9rem] bg-foreground text-background">
        <div className="flex items-center gap-2 bg-gradient-to-r from-rose-600/90 via-orange-500/80 to-amber-400/70 px-3 py-2 text-white">
          <span className="garagi-wiggle grid size-7 shrink-0 place-items-center rounded-full bg-white text-rose-600"><Megaphone className="size-4" /></span>
          <h2 className="font-display min-w-0 truncate text-base font-extrabold">{ar ? "طلبات القطع" : "Pièces recherchées"}</h2>
          <div className="ms-auto flex shrink-0 gap-1.5">
            <Button size="icon" variant="secondary" className="size-8" aria-pressed={paused} aria-label={paused ? (ar ? "تشغيل الحركة" : "Animer") : (ar ? "إيقاف الحركة" : "Mettre en pause")} onClick={() => setPaused(!paused)}>{paused ? <Play /> : <Pause />}</Button>
            <Button asChild variant="secondary" size="icon" className="size-8"><Link to="/requests" search={{}} aria-label={ar ? "كل الطلبات" : "Toutes les demandes"} title={ar ? "كل الطلبات" : "Toutes les demandes"}><List /></Link></Button>
            <Button size="sm" className="h-8 bg-white font-extrabold text-rose-600 hover:bg-white/90" aria-expanded={open} onClick={() => setOpen(!open)}><PenLine /><span className="sm:hidden">{ar ? "اطلب" : "Demander"}</span><span className="hidden sm:inline">{ar ? "اكتب طلبك" : "Écrire ma demande"}</span></Button>
          </div>
        </div>
        <div className="py-1">{lane(run, false)}</div>
        {open && <div className="p-3 text-foreground"><RequestForm /></div>}
      </div>
    </section>
  );
}

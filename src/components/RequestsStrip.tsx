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
    <div className="garagi-ticker py-1.5" dir="ltr">
      <div className="garagi-ticker-track" style={{ animationDuration: `${list.length * (reverse ? 9 : 7)}s`, animationDirection: reverse ? "reverse" : "normal" }}>
        {[0, 1].map((copy) => (
          <ul key={copy} aria-hidden={copy === 1 || reverse} className="flex shrink-0">
            {list.map((text, i) => (
              <li key={i} dir="auto" className={`mx-2 flex items-center gap-2 whitespace-nowrap rounded-full bg-gradient-to-r ${colors[(i + (reverse ? 2 : 0)) % colors.length]} px-5 py-2 text-sm font-bold text-white shadow-lg`}>
                <span aria-hidden="true">{reverse ? "🚗" : "🔧"}</span>{text}
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  );

  return (
    <section className={`garagi-glow mt-6 overflow-hidden rounded-3xl bg-gradient-to-br from-rose-600 via-orange-500 to-amber-400 p-[3px] ${paused ? "garagi-paused" : ""}`} aria-label={ar ? "طلبات الزبائن" : "Demandes des clients"}>
      <div className="overflow-hidden rounded-[1.35rem] bg-foreground text-background">
        <div className="flex flex-wrap items-center gap-3 bg-gradient-to-r from-rose-600/90 via-orange-500/80 to-amber-400/70 px-4 py-4 text-white">
          <span className="garagi-wiggle grid size-11 place-items-center rounded-full bg-white text-rose-600 shadow-lg"><Megaphone className="size-6" /></span>
          <div className="min-w-0">
            <h2 className="font-display flex items-center gap-2 text-xl font-extrabold sm:text-2xl">
              {ar ? "طلبات القطع" : "Pièces recherchées"}
              <span className="relative flex size-3"><span className="garagi-ping absolute inline-flex size-full rounded-full bg-white" /><span className="relative inline-flex size-3 rounded-full bg-white" /></span>
            </h2>
            <p className="text-xs font-semibold opacity-90">{ar ? "اكتب ما تبحث عنه، ودع الباعة يتصلون بك" : "Écrivez ce qu’il vous faut, les vendeurs vous contactent"}</p>
          </div>
          <div className="ms-auto flex flex-wrap gap-2">
            <Button size="icon" variant="secondary" aria-pressed={paused} aria-label={paused ? (ar ? "تشغيل الحركة" : "Animer") : (ar ? "إيقاف الحركة" : "Mettre en pause")} onClick={() => setPaused(!paused)}>{paused ? <Play /> : <Pause />}</Button>
            <Button asChild variant="secondary" size="sm"><Link to="/requests" search={{}}><List />{ar ? "كل الطلبات" : "Toutes"}</Link></Button>
            <Button size="sm" className="bg-white font-extrabold text-rose-600 shadow-lg hover:bg-white/90" aria-expanded={open} onClick={() => setOpen(!open)}><PenLine />{ar ? "اكتب طلبك" : "Écrire ma demande"}</Button>
          </div>
        </div>
        <div className="py-2">
          {lane(run, false)}
          {lane([...run].reverse(), true)}
        </div>
        {open && <div className="p-3 text-foreground"><RequestForm /></div>}
      </div>
    </section>
  );
}

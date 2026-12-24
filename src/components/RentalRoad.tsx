import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Minus, Plus, KeyRound, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { whatsappHref } from "@/lib/contact";
import { mad } from "@/lib/data";
import { settingsOptions } from "@/lib/platform-settings";
import { useStore } from "@/lib/store";

/** Advertising space for car rental companies: a rack of keys beside the road. */
export function RentalRoad() {
  const { lang } = useStore();
  const ar = lang === "ar";
  const { data } = useQuery(settingsOptions);
  const [days, setDays] = useState(3);
  const companies = (data?.rentals ?? []).filter((c) => c.active && c.name);
  const house = data?.whatsapp.number ? whatsappHref(data.whatsapp.number, ar ? "أريد الإشهار لشركة كراء سيارات في Garagi" : "Je souhaite annoncer mon agence de location sur Garagi") : "";
  const unit = ar ? (days === 1 ? "يوم" : days === 2 ? "يومان" : days <= 10 ? "أيام" : "يوماً") : days === 1 ? "jour" : "jours";

  return (
    <section className="mt-12 overflow-hidden rounded-3xl bg-foreground text-background" aria-label={ar ? "إشهار: كراء السيارات" : "Publicité : location de voitures"}>
      <div className="flex flex-wrap items-center gap-4 p-5 sm:p-7">
        <div className="min-w-0 flex-1">
          <span className="rounded border border-background/40 px-2 py-0.5 text-[10px] font-bold uppercase">{ar ? "إشهار" : "Publicité"}</span>
          <h2 className="font-display mt-2 text-2xl font-extrabold sm:text-3xl">{ar ? "سيارتك في الكراج؟ لا تتوقف." : "Voiture au garage ? Continuez à rouler."}</h2>
          <p className="mt-1 text-sm opacity-80">{ar ? "حدد مدة الإصلاح، وخذ مفتاحاً من لوحة المفاتيح." : "Choisissez la durée des réparations, puis prenez une clé."}</p>
        </div>
        <div className="flex items-center gap-3" role="group" aria-label={ar ? "عدد أيام الكراء" : "Nombre de jours"}>
          <Button size="icon" variant="secondary" aria-label={ar ? "يوم أقل" : "Moins"} disabled={days <= 1} onClick={() => setDays(days - 1)}><Minus /></Button>
          <output aria-live="polite" className="min-w-20 text-center"><strong className="font-display block text-4xl">{days}</strong><span className="text-xs">{unit}</span></output>
          <Button size="icon" variant="secondary" aria-label={ar ? "يوم أكثر" : "Plus"} disabled={days >= 30} onClick={() => setDays(days + 1)}><Plus /></Button>
        </div>
      </div>

      <div className="garagi-road" aria-hidden="true">
        <svg className="garagi-car" viewBox="0 0 90 36" width="90" height="36">
          <path d="M6 26 Q6 18 16 17 L28 7 Q31 5 36 5 H55 Q61 5 66 11 L72 17 Q85 18 85 26 V29 H6Z" fill="var(--accent)" />
          <path d="M31 9 H43 V16 H24Z M47 9 H56 L63 16 H47Z" fill="var(--secondary)" />
          {[24, 68].map((x) => <g key={x}><circle cx={x} cy="29" r="6.5" fill="#111" /><circle cx={x} cy="29" r="2.5" fill="#ccc" /></g>)}
        </svg>
      </div>

      <div className="border-t-8 border-amber-900 px-4 pb-6">
        <ul className="flex snap-x gap-4 overflow-x-auto pb-2">
          {companies.map((c, i) => {
            const wa = whatsappHref(c.whatsapp, ar ? `السلام، وجدتكم في Garagi. أحتاج سيارة لمدة ${days} ${unit}.` : `Bonjour, vu sur Garagi : je cherche une voiture pour ${days} ${unit}.`);
            return (
              <li key={c.id} className="garagi-key flex w-56 shrink-0 snap-start flex-col items-center" style={{ animationDelay: `${-i * 0.7}s` }}>
                <span className="size-4 rounded-full border-4 border-amber-400" />
                <span className="h-6 w-0.5 bg-amber-400" />
                <div className="flex w-full flex-1 flex-col rounded-2xl rounded-t-[2.5rem] bg-card p-4 text-center text-foreground shadow-xl">
                  <KeyRound className="mx-auto size-6 text-accent" />
                  <p className="font-display mt-2 font-extrabold" dir="auto">{c.name}</p>
                  <p className="text-xs text-muted-foreground" dir="auto">{c.city}</p>
                  {c.offer && <p className="mt-2 text-sm" dir="auto">{c.offer}</p>}
                  <div className="mt-auto pt-3">
                    {c.pricePerDay > 0 && <><p className="text-2xl font-extrabold">{mad(c.pricePerDay * days)}</p><p className="text-[11px] text-muted-foreground">{ar ? `تقدير ابتداءً من ${mad(c.pricePerDay)} لليوم` : `estimation dès ${mad(c.pricePerDay)}/jour`}</p></>}
                    {wa && <Button asChild size="sm" className="mt-2 w-full"><a href={wa} target="_blank" rel="noreferrer sponsored"><MessageCircle />WhatsApp</a></Button>}
                    {c.url && <a href={c.url} target="_blank" rel="noreferrer sponsored" className="mt-2 block text-xs font-semibold text-primary underline">{ar ? "زيارة الموقع" : "Voir le site"}</a>}
                  </div>
                </div>
              </li>
            );
          })}
          <li className="flex w-56 shrink-0 snap-start flex-col items-center">
            <span className="size-4 rounded-full border-4 border-background/40" />
            <span className="h-6 w-0.5 bg-background/40" />
            <div className="flex w-full flex-1 flex-col items-center justify-center rounded-2xl rounded-t-[2.5rem] border-2 border-dashed border-background/40 p-4 text-center">
              <Plus className="size-6" />
              <p className="font-display mt-2 font-extrabold">{ar ? "مكان مفتاحكم هنا" : "Votre clé ici"}</p>
              <p className="mt-1 text-xs opacity-80">{ar ? "لشركات كراء السيارات" : "Agences de location"}</p>
              {house ? <Button asChild size="sm" variant="secondary" className="mt-3"><a href={house} target="_blank" rel="noreferrer">{ar ? "احجز المكان" : "Réserver"}</a></Button> : <p className="mt-3 text-xs">{ar ? "راسلنا من زر الدعم" : "Écrivez-nous via le support"}</p>}
            </div>
          </li>
        </ul>
      </div>
    </section>
  );
}

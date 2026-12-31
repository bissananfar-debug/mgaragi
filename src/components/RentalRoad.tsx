import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Minus, Plus, KeyRound, MessageCircle, Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import city from "@/assets/rental/city.webp";
import sedan from "@/assets/rental/sedan.webp";
import suv from "@/assets/rental/suv.webp";
import taxi from "@/assets/rental/taxi.webp";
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
  const [paused, setPaused] = useState(false);
  const companies = (data?.rentals ?? []).filter((c) => c.active && c.name);
  const house = data?.whatsapp.number ? whatsappHref(data.whatsapp.number, ar ? "أريد الإشهار لشركة كراء سيارات في Garagi" : "Je souhaite annoncer mon agence de location sur Garagi") : "";
  const unit = ar ? (days === 1 ? "يوم" : days === 2 ? "يومان" : days <= 10 ? "أيام" : "يوماً") : days === 1 ? "jour" : "jours";

  const tones = ["from-rose-500 to-orange-400", "from-sky-500 to-indigo-500", "from-emerald-500 to-teal-400", "from-fuchsia-500 to-violet-500", "from-amber-500 to-red-500"];
  // Two lanes: the far one is smaller and slower, which gives the road its depth.
  const traffic = [
    { src: taxi, width: 140, lane: "far", seconds: 15, delay: -3 },
    { src: sedan, width: 140, lane: "far", seconds: 15, delay: -10.5 },
    { src: sedan, width: 140, lane: "near", seconds: 10, delay: -3.6 },
    { src: suv, width: 104, lane: "near", seconds: 10, delay: -8.6 },
  ];
  const glass = "border border-white/20 bg-white/10 text-white backdrop-blur hover:bg-white/20 hover:text-white";

  return (
    <section className={`mt-8 overflow-hidden rounded-2xl bg-[#111632] text-white shadow-2xl ${paused ? "garagi-paused" : ""}`} aria-label={ar ? "إشهار: كراء السيارات" : "Publicité : location de voitures"}>
      <div className="garagi-night relative flex flex-wrap items-center gap-3 px-4 py-3">
        <div className="relative min-w-0 flex-1 basis-60">
          <span className="rounded-full bg-amber-300 px-2 py-0.5 text-[10px] font-extrabold uppercase text-indigo-950">{ar ? "إشهار" : "Publicité"}</span>
          <h2 className="font-display mt-1 text-lg font-extrabold sm:text-2xl">{ar ? "سيارتك في الكراج؟ اكري سيارة فوراً!" : "Voiture au garage ? Louez-en une tout de suite !"}</h2>
          <p className="text-xs opacity-80 sm:text-sm">{ar ? "اختر مدة الكراء، واحصل على مفتاحك الآن." : "Choisissez la durée et prenez votre clé."}</p>
        </div>
        <div className="relative flex items-center gap-2" role="group" aria-label={ar ? "عدد أيام الكراء" : "Nombre de jours"}>
          <Button size="icon" className={glass} aria-pressed={paused} aria-label={paused ? (ar ? "تشغيل الحركة" : "Animer") : (ar ? "إيقاف الحركة" : "Mettre en pause")} onClick={() => setPaused(!paused)}>{paused ? <Play /> : <Pause />}</Button>
          <Button size="icon" className={glass} aria-label={ar ? "يوم أقل" : "Moins"} disabled={days <= 1} onClick={() => setDays(days - 1)}><Minus /></Button>
          <output aria-live="polite" className="flex min-w-24 items-baseline justify-center gap-1 rounded-xl border border-white/20 bg-white/10 px-3 py-1 text-center shadow-lg backdrop-blur"><strong key={days} className="garagi-pop font-display block text-2xl font-extrabold text-amber-300">{days}</strong><span className="text-xs font-bold text-amber-200">{unit}</span></output>
          <Button size="icon" className={glass} aria-label={ar ? "يوم أكثر" : "Plus"} disabled={days >= 30} onClick={() => setDays(days + 1)}><Plus /></Button>
        </div>
      </div>

      {/* Left to right whatever the language: the pictures of the cars face that way. */}
      <div className="garagi-street" dir="ltr" aria-hidden="true" style={{ backgroundImage: `url(${city})` }}>
        {traffic.map((c, i) => (
          <div key={i} className={`garagi-car garagi-car-${c.lane}`} style={{ animationDuration: `${c.seconds}s`, animationDelay: `${c.delay}s`, ["--car-width" as string]: `${c.width}px` }}>
            <img src={c.src} alt="" width={c.width} />
          </div>
        ))}
      </div>

      <div className="bg-gradient-to-b from-[#161c36] to-[#0f1330] px-3 pb-3">
        <ul className="flex snap-x gap-3 overflow-x-auto px-2 pb-2">
          {companies.map((c, i) => {
            const wa = whatsappHref(c.whatsapp, ar ? `السلام، وجدتكم في Garagi. أحتاج سيارة لمدة ${days} ${unit}.` : `Bonjour, vu sur Garagi : je cherche une voiture pour ${days} ${unit}.`);
            return (
              <li key={c.id} className="garagi-key flex w-48 shrink-0 snap-start flex-col items-center" style={{ animationDelay: `${-i * 0.7}s` }}>
                <span className="size-3 rounded-full border-[3px] border-amber-300 shadow-[0_0_10px_#fcd34d]" />
                <span className="h-3 w-0.5 bg-amber-300" />
                <div className="flex w-full flex-1 flex-col overflow-hidden rounded-xl bg-card pb-2 text-center text-foreground shadow-xl">
                  <div className={`flex items-center justify-center gap-2 bg-gradient-to-br ${tones[i % tones.length]} px-2 py-2 text-white`}>
                    <KeyRound className="garagi-wiggle size-4 shrink-0" />
                    <p className="font-display truncate text-sm font-extrabold" dir="auto">{c.name}</p>
                  </div>
                  <div className="flex flex-1 flex-col px-3 pt-1">
                    <p className="text-[11px] text-muted-foreground" dir="auto">{c.city}</p>
                    {c.offer && <p className="text-xs" dir="auto">{c.offer}</p>}
                    <div className="mt-auto">
                      {c.pricePerDay > 0 && <><p className="text-base font-extrabold">{mad(c.pricePerDay * days)}</p><p className="text-[10px] text-muted-foreground">{ar ? `تقدير ابتداءً من ${mad(c.pricePerDay)} لليوم` : `estimation dès ${mad(c.pricePerDay)}/jour`}</p></>}
                      {wa && <Button asChild size="sm" className="mt-1 h-8 w-full bg-emerald-600 text-white hover:bg-emerald-700"><a href={wa} target="_blank" rel="noreferrer sponsored"><MessageCircle />WhatsApp</a></Button>}
                      {c.url && <a href={c.url} target="_blank" rel="noreferrer sponsored" className="mt-1 block text-[11px] font-semibold text-primary underline">{ar ? "زيارة الموقع" : "Voir le site"}</a>}
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
          <li className="flex w-44 shrink-0 snap-start flex-col items-center">
            <span className="size-3 rounded-full border-[3px] border-white/40" />
            <span className="h-3 w-0.5 bg-white/40" />
            <div className="flex w-full flex-1 flex-col items-center justify-center rounded-xl border-2 border-dashed border-amber-300/70 bg-white/5 p-2 text-center">
              <p className="font-display text-sm font-extrabold">{ar ? "مكان مفتاحكم هنا" : "Votre clé ici"}</p>
              <p className="text-[11px] opacity-80">{ar ? "لشركات كراء السيارات" : "Agences de location"}</p>
              {house ? <Button asChild size="sm" variant="secondary" className="mt-2 h-8"><a href={house} target="_blank" rel="noreferrer">{ar ? "احجز المكان" : "Réserver"}</a></Button> : <p className="mt-2 text-[11px]">{ar ? "راسلنا من زر الدعم" : "Écrivez-nous via le support"}</p>}
            </div>
          </li>
        </ul>
      </div>
    </section>
  );
}

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Minus, Plus, KeyRound, MessageCircle, Pause, Play } from "lucide-react";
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
  const [paused, setPaused] = useState(false);
  const companies = (data?.rentals ?? []).filter((c) => c.active && c.name);
  const house = data?.whatsapp.number ? whatsappHref(data.whatsapp.number, ar ? "أريد الإشهار لشركة كراء سيارات في Garagi" : "Je souhaite annoncer mon agence de location sur Garagi") : "";
  const unit = ar ? (days === 1 ? "يوم" : days === 2 ? "يومان" : days <= 10 ? "أيام" : "يوماً") : days === 1 ? "jour" : "jours";

  const tones = ["from-rose-500 to-orange-400", "from-sky-500 to-indigo-500", "from-emerald-500 to-teal-400", "from-fuchsia-500 to-violet-500", "from-amber-500 to-red-500"];
  const car = (color: string) => (
    <svg viewBox="0 0 90 36" width="90" height="36">
      <path d="M6 26 Q6 18 16 17 L28 7 Q31 5 36 5 H55 Q61 5 66 11 L72 17 Q85 18 85 26 V29 H6Z" fill={color} />
      <path d="M31 9 H43 V16 H24Z M47 9 H56 L63 16 H47Z" fill="#e0f2fe" />
      <rect x="81" y="20" width="5" height="4" rx="1" fill="#fde047" />
      {[24, 68].map((x) => <g key={x} className="garagi-wheel"><circle cx={x} cy="29" r="6.5" fill="#111827" /><path d={`M${x - 3.5} 29 H${x + 3.5} M${x} 25.5 V32.5`} stroke="#e5e7eb" strokeWidth="1.6" /></g>)}
    </svg>
  );

  return (
    <section className={`mt-12 overflow-hidden rounded-3xl bg-gradient-to-b from-indigo-950 via-violet-800 to-fuchsia-700 text-white shadow-2xl ${paused ? "garagi-paused" : ""}`} aria-label={ar ? "إشهار: كراء السيارات" : "Publicité : location de voitures"}>
      <div className="flex flex-wrap items-center gap-4 p-5 sm:p-7">
        <div className="min-w-0 flex-1">
          <span className="rounded-full bg-amber-300 px-3 py-0.5 text-[11px] font-extrabold uppercase text-indigo-950">{ar ? "إشهار" : "Publicité"}</span>
          <h2 className="font-display mt-2 text-2xl font-extrabold sm:text-3xl">{ar ? "سيارتك في الكراج؟ لا تتوقف." : "Voiture au garage ? Continuez à rouler."}</h2>
          <p className="mt-1 text-sm opacity-80">{ar ? "حدد مدة الإصلاح، وخذ مفتاحاً من لوحة المفاتيح." : "Choisissez la durée des réparations, puis prenez une clé."}</p>
        </div>
        <div className="flex items-center gap-3" role="group" aria-label={ar ? "عدد أيام الكراء" : "Nombre de jours"}>
          <Button size="icon" variant="secondary" aria-pressed={paused} aria-label={paused ? (ar ? "تشغيل الحركة" : "Animer") : (ar ? "إيقاف الحركة" : "Mettre en pause")} onClick={() => setPaused(!paused)}>{paused ? <Play /> : <Pause />}</Button>
          <Button size="icon" variant="secondary" aria-label={ar ? "يوم أقل" : "Moins"} disabled={days <= 1} onClick={() => setDays(days - 1)}><Minus /></Button>
          <output aria-live="polite" className="min-w-20 text-center"><strong key={days} className="garagi-pop font-display block text-5xl font-extrabold text-amber-300">{days}</strong><span className="text-xs">{unit}</span></output>
          <Button size="icon" variant="secondary" aria-label={ar ? "يوم أكثر" : "Plus"} disabled={days >= 30} onClick={() => setDays(days + 1)}><Plus /></Button>
        </div>
      </div>

      <div className="garagi-scenery" aria-hidden="true">
        <span className="garagi-sun" />
        <div className="garagi-skyline" />
        <div className="garagi-road">
          <div className="garagi-lane" />
          <div className="garagi-drive garagi-drive-a">{car("#f43f5e")}</div>
          <div className="garagi-drive garagi-drive-b">{car("#22d3ee")}</div>
          <div className="garagi-drive garagi-drive-c"><div className="-scale-x-100">{car("#facc15")}</div></div>
        </div>
      </div>

      <div className="border-t-8 border-amber-700 bg-gradient-to-b from-slate-900 to-indigo-950 px-4 pb-6">
        <ul className="flex snap-x gap-4 overflow-x-auto px-3 pb-3">
          {companies.map((c, i) => {
            const wa = whatsappHref(c.whatsapp, ar ? `السلام، وجدتكم في Garagi. أحتاج سيارة لمدة ${days} ${unit}.` : `Bonjour, vu sur Garagi : je cherche une voiture pour ${days} ${unit}.`);
            return (
              <li key={c.id} className="garagi-key flex w-56 shrink-0 snap-start flex-col items-center" style={{ animationDelay: `${-i * 0.7}s` }}>
                <span className="size-4 rounded-full border-4 border-amber-300 shadow-[0_0_12px_#fcd34d]" />
                <span className="h-6 w-0.5 bg-amber-300" />
                <div className="flex w-full flex-1 flex-col overflow-hidden rounded-2xl rounded-t-[2.5rem] bg-card pb-4 text-center text-foreground shadow-xl transition-transform hover:scale-105">
                  <div className={`bg-gradient-to-br ${tones[i % tones.length]} px-4 py-4 text-white`}>
                    <KeyRound className="garagi-wiggle mx-auto size-7" />
                    <p className="font-display mt-1 text-lg font-extrabold" dir="auto">{c.name}</p>
                  </div>
                  <div className="flex flex-1 flex-col px-4 pt-2">
                  <p className="text-xs text-muted-foreground" dir="auto">{c.city}</p>
                  {c.offer && <p className="mt-2 text-sm" dir="auto">{c.offer}</p>}
                  <div className="mt-auto pt-3">
                    {c.pricePerDay > 0 && <><p className="text-2xl font-extrabold">{mad(c.pricePerDay * days)}</p><p className="text-[11px] text-muted-foreground">{ar ? `تقدير ابتداءً من ${mad(c.pricePerDay)} لليوم` : `estimation dès ${mad(c.pricePerDay)}/jour`}</p></>}
                    {wa && <Button asChild size="sm" className="mt-2 w-full bg-emerald-600 text-white hover:bg-emerald-700"><a href={wa} target="_blank" rel="noreferrer sponsored"><MessageCircle />WhatsApp</a></Button>}
                    {c.url && <a href={c.url} target="_blank" rel="noreferrer sponsored" className="mt-2 block text-xs font-semibold text-primary underline">{ar ? "زيارة الموقع" : "Voir le site"}</a>}
                  </div>
                  </div>
                </div>
              </li>
            );
          })}
          <li className="flex w-56 shrink-0 snap-start flex-col items-center">
            <span className="size-4 rounded-full border-4 border-white/40" />
            <span className="h-6 w-0.5 bg-white/40" />
            <div className="flex w-full flex-1 flex-col items-center justify-center rounded-2xl rounded-t-[2.5rem] border-2 border-dashed border-amber-300/70 bg-white/5 p-4 text-center">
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

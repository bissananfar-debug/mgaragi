import { useEffect, useState } from "react";
import { Smartphone, Apple } from "lucide-react";
import { useStore } from "@/lib/store";

type InstallEvent = Event & { prompt: () => Promise<void> };

/** Installs the site as a phone app (PWA). There is no App Store or Google Play listing. */
export function AppInstall() {
  const { lang } = useStore();
  const ar = lang === "ar";
  const [prompt, setPrompt] = useState<InstallEvent | null>(null);
  const [help, setHelp] = useState<"" | "android" | "ios">("");
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    const save = (e: Event) => { e.preventDefault(); setPrompt(e as InstallEvent); };
    const done = () => setInstalled(true);
    window.addEventListener("beforeinstallprompt", save);
    window.addEventListener("appinstalled", done);
    if (window.matchMedia?.("(display-mode: standalone)").matches) setInstalled(true);
    return () => {
      window.removeEventListener("beforeinstallprompt", save);
      window.removeEventListener("appinstalled", done);
    };
  }, []);

  if (installed) return null;
  const android = async () => {
    if (!prompt) { setHelp("android"); return; }
    await prompt.prompt();
    setPrompt(null);
  };

  const tile = "flex min-h-14 flex-1 items-center justify-center gap-3 rounded-2xl bg-white px-4 text-slate-900 shadow-md transition hover:-translate-y-0.5 hover:shadow-lg";
  return (
    <div className="mx-auto mt-6 max-w-sm rounded-3xl bg-gradient-to-br from-[#244c82] to-[#0e1e3a] p-5 text-white shadow-xl">
      <img src="/icons/icon-192.png" alt="كراجي المغرب · Garagima" width={128} height={128} loading="lazy" className="mx-auto size-32 rounded-3xl shadow-lg ring-2 ring-white/30" />
      <p className="mt-3 font-display text-lg font-extrabold">{ar ? "كراجي على هاتفك" : "Garagi sur votre téléphone"}</p>
      <p className="mt-1 text-xs text-white/80">{ar ? "تثبيت مجاني ومباشر من الموقع" : "Installation gratuite, directement depuis le site"}</p>
      <div className="mt-4 flex gap-3" dir="ltr">
        <button type="button" className={tile} onClick={android}>
          <Smartphone className="size-7 text-emerald-600" />
          <span className="text-start leading-tight"><span className="block text-[11px] text-slate-500">{ar ? "تثبيت على" : "Installer sur"}</span><span className="block text-base font-extrabold">Android</span></span>
        </button>
        <button type="button" className={tile} onClick={() => setHelp("ios")}>
          <Apple className="size-7" />
          <span className="text-start leading-tight"><span className="block text-[11px] text-slate-500">{ar ? "تثبيت على" : "Installer sur"}</span><span className="block text-base font-extrabold">iPhone</span></span>
        </button>
      </div>
      {help && (
        <p role="status" className="mt-3 rounded-xl bg-white/10 p-3 text-sm">
          {help === "ios"
            ? ar ? "في iPhone: افتح الموقع في Safari، اضغط زر المشاركة، ثم «إضافة إلى الشاشة الرئيسية»." : "Sur iPhone : dans Safari, touchez Partager puis « Sur l’écran d’accueil »."
            : ar ? "في Android: افتح الموقع في Chrome، اضغط القائمة ⋮ ثم «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية»." : "Sur Android : dans Chrome, menu ⋮ puis « Installer l’application »."}
        </p>
      )}
    </div>
  );
}

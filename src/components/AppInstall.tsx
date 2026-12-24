import { useEffect, useState } from "react";
import { Smartphone, Apple } from "lucide-react";
import { Button } from "@/components/ui/button";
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

  return (
    <div className="mt-5">
      <p className="mb-2 font-semibold text-foreground">{ar ? "ثبّت تطبيق Garagi على هاتفك" : "Installez l’application Garagi"}</p>
      <div className="flex flex-wrap gap-2">
        <Button type="button" className="bg-foreground text-background" onClick={android}><Smartphone />Android</Button>
        <Button type="button" className="bg-foreground text-background" onClick={() => setHelp("ios")}><Apple />iPhone</Button>
      </div>
      {help && (
        <p role="status" className="mt-2 text-sm text-foreground">
          {help === "ios"
            ? ar ? "في iPhone: افتح الموقع في Safari، اضغط زر المشاركة، ثم «إضافة إلى الشاشة الرئيسية»." : "Sur iPhone : dans Safari, touchez Partager puis « Sur l’écran d’accueil »."
            : ar ? "في Android: افتح الموقع في Chrome، اضغط القائمة ⋮ ثم «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية»." : "Sur Android : dans Chrome, menu ⋮ puis « Installer l’application »."}
        </p>
      )}
    </div>
  );
}

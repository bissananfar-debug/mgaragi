import { createFileRoute } from "@tanstack/react-router";
import { Apple, CheckCircle2, Smartphone } from "lucide-react";
import { useStore } from "@/lib/store";
import { useInstall } from "@/lib/install";
import { Button } from "@/components/ui/button";
import { ShareBar } from "@/components/ShareBar";

export const Route = createFileRoute("/app")({
  head: () => ({ meta: [{ title: "تطبيق كراجي · Application Garagi" }, { name: "description", content: "ثبّت تطبيق كراجي مجاناً على هاتفك. Installez gratuitement l’application Garagi." }] }),
  component: AppPage,
});

function AppPage() {
  const { lang } = useStore();
  const ar = lang === "ar";
  const { canPrompt, installed, install } = useInstall();
  const guides = [
    { icon: Smartphone, title: "Android", steps: ar
      ? ["افتح www.garagima.com في متصفح Chrome", "اضغط القائمة ⋮ أعلى الشاشة", "اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية»"]
      : ["Ouvrez www.garagima.com dans Chrome", "Touchez le menu ⋮", "Choisissez « Installer l’application »"] },
    { icon: Apple, title: "iPhone", steps: ar
      ? ["افتح www.garagima.com في متصفح Safari", "اضغط زر المشاركة (مربع بسهم إلى الأعلى)", "اختر «إضافة إلى الشاشة الرئيسية» ثم «إضافة»"]
      : ["Ouvrez www.garagima.com dans Safari", "Touchez le bouton Partager", "« Sur l’écran d’accueil » puis « Ajouter »"] },
  ];
  return (
    <div className="mx-auto max-w-2xl px-4 py-8 text-center">
      <img src="/icons/icon-192.png" alt="" width={96} height={96} className="mx-auto size-24 rounded-3xl shadow-xl" />
      <h1 className="mt-4 font-display text-2xl font-extrabold">{ar ? "تطبيق كراجي على هاتفك" : "L’application Garagi"}</h1>
      <p className="mt-2 text-muted-foreground">{ar ? "مجاني، لا يأخذ مساحة تُذكر، ويتحدّث تلقائياً مع الموقع." : "Gratuite, très légère, toujours à jour avec le site."}</p>
      {installed
        ? <p className="mt-5 flex items-center justify-center gap-2 font-bold text-success"><CheckCircle2 className="size-5" />{ar ? "التطبيق مثبّت على هذا الجهاز" : "L’application est installée"}</p>
        : canPrompt && <Button onClick={() => void install()} className="mt-5 min-h-14 w-full max-w-xs bg-accent text-lg font-extrabold text-accent-foreground">{ar ? "تثبيت الآن" : "Installer maintenant"}</Button>}

      <div className="mt-8 grid gap-4 text-start sm:grid-cols-2">
        {guides.map(({ icon: Icon, title, steps }) => (
          <section key={title} className="rounded-2xl border bg-card p-4">
            <h2 className="flex items-center gap-2 font-display text-lg font-extrabold"><Icon className="size-6 text-primary" />{title}</h2>
            <ol className="mt-3 space-y-3 text-sm">
              {steps.map((step, i) => <li key={step} className="flex gap-3"><span className="grid size-6 shrink-0 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground">{i + 1}</span><span>{step}</span></li>)}
            </ol>
          </section>
        ))}
      </div>

      <section className="mt-8 rounded-2xl border bg-card p-5">
        <h2 className="font-display text-lg font-extrabold">{ar ? "امسح الرمز بكاميرا الهاتف" : "Scannez avec l’appareil photo"}</h2>
        <img src="/icons/app-qr.svg" alt="www.garagima.com/app" width={200} height={200} className="mx-auto mt-3 size-48 rounded-xl" />
        <ShareBar path="/app" text={ar ? "ثبّت تطبيق كراجي لقطع غيار السيارات والدراجات" : "Installez l’application Garagi"} title={ar ? "شارك التطبيق" : "Partager l’application"} className="mt-4 [&>div]:justify-center" />
      </section>
    </div>
  );
}

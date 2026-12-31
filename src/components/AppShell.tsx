import { useEffect, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { WifiOff, X } from "lucide-react";
import { useStore } from "@/lib/store";
import { isStandalone, useInstall } from "@/lib/install";

const DISMISSED = "garagi-install-dismissed";
const RELOADED = "garagi-reloaded";
const WEEK = 7 * 24 * 60 * 60 * 1000;

/** What makes the site behave like an app: updates, lost connection, and the offer to install. */
export function AppShell() {
  const { lang } = useStore();
  const ar = lang === "ar";
  const { canPrompt, installed, install } = useInstall();
  const [offline, setOffline] = useState(false);
  const [banner, setBanner] = useState(false);
  const onAppPage = useRouterState({ select: (s) => s.location.pathname === "/app" });

  useEffect(() => {
    document.documentElement.classList.toggle("app-mode", isStandalone());
    navigator.serviceWorker?.register("/sw.js").catch(() => {});
    try {
      setBanner(Date.now() - Number(localStorage.getItem(DISMISSED) ?? 0) > WEEK);
    } catch { setBanner(true); }

    const network = () => setOffline(!navigator.onLine);
    network();
    // An app left open across a new release asks for files that no longer exist: load the new version once.
    const stale = (e: Event) => {
      try {
        if (Date.now() - Number(sessionStorage.getItem(RELOADED) ?? 0) < 60_000) return;
        sessionStorage.setItem(RELOADED, String(Date.now()));
      } catch { return; }
      e.preventDefault();
      window.location.reload();
    };
    window.addEventListener("online", network);
    window.addEventListener("offline", network);
    window.addEventListener("vite:preloadError", stale);
    return () => {
      window.removeEventListener("online", network);
      window.removeEventListener("offline", network);
      window.removeEventListener("vite:preloadError", stale);
    };
  }, []);

  const dismiss = () => {
    setBanner(false);
    try { localStorage.setItem(DISMISSED, String(Date.now())); } catch { /* private window */ }
  };

  return (
    <>
      {offline && <p role="status" className="fixed inset-x-0 bottom-16 z-[60] flex items-center justify-center gap-2 bg-slate-900 px-3 py-2 text-sm font-bold text-white md:bottom-0"><WifiOff className="size-4" />{ar ? "لا يوجد اتصال بالإنترنت" : "Pas de connexion Internet"}</p>}
      {banner && !installed && !onAppPage && (
        <div className="fixed inset-x-2 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-[55] flex items-center gap-3 rounded-2xl border bg-card p-3 text-card-foreground shadow-2xl print:hidden md:hidden">
          <img src="/icons/icon-192.png" alt="" width={44} height={44} className="size-11 rounded-xl" />
          <p className="min-w-0 flex-1 text-sm font-bold leading-tight">{ar ? "تطبيق كراجي" : "Application Garagi"}<span className="block text-xs font-medium text-muted-foreground">{ar ? "مجاني وخفيف" : "Gratuite et légère"}</span></p>
          {canPrompt
            ? <button type="button" onClick={() => void install()} className="min-h-11 rounded-xl bg-accent px-4 text-sm font-extrabold text-accent-foreground">{ar ? "تثبيت" : "Installer"}</button>
            : <Link to="/app" onClick={dismiss} className="grid min-h-11 place-items-center rounded-xl bg-accent px-4 text-sm font-extrabold text-accent-foreground">{ar ? "تثبيت" : "Installer"}</Link>}
          <button type="button" onClick={dismiss} aria-label={ar ? "إغلاق" : "Fermer"} className="grid size-9 place-items-center text-muted-foreground"><X className="size-5" /></button>
        </div>
      )}
    </>
  );
}

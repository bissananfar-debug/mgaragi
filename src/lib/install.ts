import { useSyncExternalStore } from "react";

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice?: Promise<{ outcome: string }> };

// The browser offers installation once, often before the button is on screen: keep the offer here.
let offer: InstallEvent | null = null;
let installed = false;
const listeners = new Set<() => void>();
const changed = () => listeners.forEach((l) => l());

export const isStandalone = () =>
  typeof window !== "undefined" &&
  (window.matchMedia?.("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true);

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); offer = e as InstallEvent; changed(); });
  window.addEventListener("appinstalled", () => { installed = true; offer = null; changed(); });
}

const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

export function useInstall() {
  const canPrompt = useSyncExternalStore(subscribe, () => offer !== null, () => false);
  const done = useSyncExternalStore(subscribe, () => installed || isStandalone(), () => false);
  /** False when the browser gave no offer, so the caller shows the manual steps. */
  const install = async () => {
    const current = offer;
    if (!current) return false;
    offer = null;
    changed();
    await current.prompt();
    return true;
  };
  return { canPrompt, installed: done, install };
}

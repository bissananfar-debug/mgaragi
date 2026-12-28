import { useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { useStore } from "@/lib/store";
import { acceptedCharter } from "@/lib/account";
import { CHARTER } from "@/lib/charter";

export function CharterList({ lang }: { lang: "ar" | "fr" }) {
  return (
    <ul className="space-y-2 text-sm">
      {CHARTER[lang].map((rule) => <li key={rule.title}><strong>{rule.title}:</strong> {rule.text}</li>)}
    </ul>
  );
}

/** Asks a signed-in person who has not agreed yet (Google sign-in, older accounts) to accept the charter. */
export function CharterGate() {
  const { user } = useAuth();
  const { lang } = useStore();
  const ar = lang === "ar";
  const path = useRouterState({ select: (state) => state.location.pathname });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  if (!user || done || acceptedCharter(user) || path.startsWith("/legal") || path === "/reset-password") return null;

  async function accept() {
    setBusy(true); setError("");
    const { error: failed } = await supabase.auth.updateUser({ data: { charter_accepted_at: new Date().toISOString() } });
    setBusy(false);
    if (failed) setError(ar ? "تعذر الحفظ، حاول من جديد." : "Enregistrement impossible, réessayez.");
    else setDone(true);
  }

  return (
    <div className="fixed inset-0 z-[60] grid place-items-center overflow-y-auto bg-black/70 p-4">
      <div role="dialog" aria-modal="true" aria-labelledby="charter-title" className="w-full max-w-md rounded-2xl border bg-card p-5 text-card-foreground shadow-2xl">
        <h2 id="charter-title" className="mb-3 flex items-center gap-2 font-display text-lg font-extrabold"><ShieldCheck className="size-6 text-primary" />{ar ? "ميثاق استعمال كراجي" : "Charte d’utilisation de Garagi"}</h2>
        <CharterList lang={lang} />
        {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
        <div className="mt-4 flex flex-wrap gap-2">
          <Button disabled={busy} onClick={() => void accept()}>{ar ? "أوافق وألتزم" : "J’accepte"}</Button>
          <Button variant="ghost" disabled={busy} onClick={() => void supabase.auth.signOut()}>{ar ? "لا أوافق (خروج)" : "Refuser (se déconnecter)"}</Button>
        </div>
      </div>
    </div>
  );
}

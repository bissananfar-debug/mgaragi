import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { isNetworkError, networkMessage } from "@/lib/auth-errors";
export const Route = createFileRoute("/reset-password")({
  head: () => ({ meta: [{ title: "Nouveau mot de passe — Garagi" }, { name: "description", content: "Réinitialisez votre mot de passe Garagi." }, { property: "og:title", content: "Nouveau mot de passe — Garagi" }, { property: "og:description", content: "Récupérez l'accès à votre compte Garagi." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }), component: Reset,
});
function Reset() {
  const [valid, setValid] = useState<boolean | null>(null); const [message, setMessage] = useState(""); const [busy, setBusy] = useState(false); const nav = useNavigate();
  useEffect(() => {
    // The auth client may consume the recovery hash before this effect runs, so also accept the recovery event or the session it created.
    const fromLink = new URLSearchParams(window.location.hash.slice(1)).get("type") === "recovery" || new URLSearchParams(window.location.search).has("code");
    if (fromLink) setValid(true);
    const { data } = supabase.auth.onAuthStateChange((event, session) => { if (event === "PASSWORD_RECOVERY" || (session && fromLink)) setValid(true); });
    const t = setTimeout(() => { void supabase.auth.getSession().then(({ data: d }) => setValid(v => v === true || !!d.session)); }, 1200);
    return () => { clearTimeout(t); data.subscription.unsubscribe(); };
  }, []);
  return <form className="mx-auto max-w-md space-y-4 px-4 py-10" onSubmit={async e => { e.preventDefault(); setBusy(true); const f = new FormData(e.currentTarget); const password = String(f.get("password")); if (password !== f.get("confirm")) { setMessage("Les mots de passe ne correspondent pas · كلمتا المرور غير متطابقتين"); setBusy(false); return; } const { error } = await supabase.auth.updateUser({ password }); setBusy(false); if (error && isNetworkError(error)) setMessage(`${networkMessage(false)} · ${networkMessage(true)}`); else if (error) setMessage("Lien expiré ou mot de passe refusé. Demandez un nouveau lien · الرابط منتهي، اطلب رابطا جديدا"); else { setMessage("Mot de passe enregistré · تم الحفظ"); await nav({ to: "/account" }); } }}>
    <h1 className="text-2xl font-bold">Nouveau mot de passe · كلمة مرور جديدة</h1>
    {valid === null ? <p>…</p> : !valid ? <p role="alert">Lien de récupération requis ou expiré · رابط الاسترجاع مطلوب. <Button asChild variant="link"><a href="/auth">Connexion</a></Button></p> : <><input name="password" aria-label="Nouveau mot de passe" placeholder="Nouveau mot de passe" type="password" autoComplete="new-password" minLength={8} required className="w-full rounded-md border bg-background p-3" /><input name="confirm" aria-label="Confirmer le mot de passe" placeholder="Confirmer le mot de passe" type="password" autoComplete="new-password" minLength={8} required className="w-full rounded-md border bg-background p-3" /><Button disabled={busy}>Enregistrer</Button></>}{message && <p role="status">{message}</p>}
  </form>;
}

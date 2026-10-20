import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
export const Route = createFileRoute("/reset-password")({
  head: () => ({ meta: [{ title: "Nouveau mot de passe — Pièce.ma" }, { name: "description", content: "Réinitialisez votre mot de passe Pièce.ma." }, { property: "og:title", content: "Nouveau mot de passe — Pièce.ma" }, { property: "og:description", content: "Récupérez l'accès à votre compte." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }), component: Reset,
});
function Reset() {
  const [valid, setValid] = useState(false); const [message, setMessage] = useState(""); const [busy, setBusy] = useState(false); const nav = useNavigate();
  useEffect(() => { setValid(new URLSearchParams(window.location.hash.slice(1)).get("type") === "recovery"); }, []);
  return <form className="mx-auto max-w-md space-y-4 px-4 py-10" onSubmit={async e => { e.preventDefault(); setBusy(true); const f = new FormData(e.currentTarget); const password = String(f.get("password")); if (password !== f.get("confirm")) { setMessage("Les mots de passe ne correspondent pas."); setBusy(false); return; } const { error } = await supabase.auth.updateUser({ password }); setBusy(false); if (error) setMessage("Lien expiré ou mot de passe refusé. Demandez un nouveau lien."); else { setMessage("Mot de passe enregistré."); await nav({ to: "/account" }); } }}>
    <h1 className="text-2xl font-bold">Nouveau mot de passe · كلمة مرور جديدة</h1>
    {!valid ? <p role="alert">Lien de récupération requis. <Button asChild variant="link"><a href="/auth">Connexion</a></Button></p> : <><input name="password" aria-label="Nouveau mot de passe" placeholder="Nouveau mot de passe" type="password" autoComplete="new-password" minLength={8} required className="w-full rounded-md border p-3" /><input name="confirm" aria-label="Confirmer le mot de passe" placeholder="Confirmer le mot de passe" type="password" autoComplete="new-password" minLength={8} required className="w-full rounded-md border p-3" /><Button disabled={busy}>Enregistrer</Button></>}{message && <p role="status">{message}</p>}
  </form>;
}
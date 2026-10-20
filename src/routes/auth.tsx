import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { Button } from "@/components/ui/button";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [{ title: "Connexion & inscription — Pièce.ma" }, { name: "description", content: "Connectez-vous pour acheter et vendre vos pièces au Maroc." }, { property: "og:title", content: "Connexion — Pièce.ma" }, { property: "og:description", content: "Votre compte acheteur et vendeur." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Auth,
});
function Auth() {
  const { lang } = useStore(); const ar = lang === "ar"; const nav = useNavigate();
  const [mode, setMode] = useState<"login" | "signup" | "forgot">("login");
  const [busy, setBusy] = useState(false); const [message, setMessage] = useState("");
  const input = "w-full rounded-md border bg-background px-3 py-2";
  async function social(provider: "google" | "lovable") {
    setBusy(true); setMessage("");
    try { const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: window.location.origin }); if (result.error) throw result.error; if (!result.redirected) await nav({ to: "/account" }); }
    catch { setMessage(ar ? "تعذر الدخول، حاول من جديد." : "Connexion impossible, réessayez."); } finally { setBusy(false); }
  }
  return <div className="mx-auto max-w-md px-4 py-10"><h1 className="font-display text-2xl font-bold">{ar ? "حسابك في Pièce.ma" : "Votre compte Pièce.ma"}</h1>
    <div className="my-5 flex gap-2"><Button variant={mode === "login" ? "default" : "outline"} onClick={() => { setMode("login"); setMessage(""); }}>{ar ? "الدخول" : "Connexion"}</Button><Button variant={mode === "signup" ? "default" : "outline"} onClick={() => { setMode("signup"); setMessage(""); }}>{ar ? "إنشاء حساب" : "Créer un compte"}</Button></div>
    <form className="space-y-3" onSubmit={async e => {
      e.preventDefault(); const f = new FormData(e.currentTarget); setBusy(true); setMessage("");
      try {
        const email = String(f.get("email")); const password = String(f.get("password"));
        if (mode === "forgot") { const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` }); if (error) throw error; setMessage(ar ? "راجع بريدك لإعادة تعيين كلمة المرور." : "Consultez votre email pour réinitialiser le mot de passe."); }
        else if (mode === "signup") { const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin, data: { full_name: String(f.get("name")) } } }); if (error) throw error; if (data.session) await nav({ to: "/account" }); else setMessage(ar ? "راجع بريدك لتأكيد الحساب قبل الدخول." : "Confirmez votre compte avec le lien reçu par email avant de vous connecter."); }
        else { const { error } = await supabase.auth.signInWithPassword({ email, password }); if (error) throw error; await nav({ to: "/account" }); }
      } catch { setMessage(ar ? "تعذر إتمام العملية. تحقق من المعلومات وتأكيد البريد." : "Opération impossible. Vérifiez vos informations et la confirmation de votre email."); } finally { setBusy(false); }
    }}>
      {mode === "signup" && <input name="name" required minLength={2} autoComplete="name" aria-label={ar ? "الاسم الكامل" : "Nom complet"} placeholder={ar ? "الاسم الكامل" : "Nom complet"} className={input} />}
      <input name="email" required type="email" autoComplete="email" aria-label="Email" placeholder="Email" className={input} />
      {mode !== "forgot" && <input name="password" required type="password" minLength={8} autoComplete={mode === "signup" ? "new-password" : "current-password"} aria-label={ar ? "كلمة المرور" : "Mot de passe"} placeholder={ar ? "كلمة المرور" : "Mot de passe"} className={input} />}
      <Button disabled={busy} className="w-full">{busy ? "…" : mode === "forgot" ? ar ? "إرسال الرابط" : "Envoyer le lien" : mode === "signup" ? ar ? "إنشاء حساب" : "Créer mon compte" : ar ? "الدخول" : "Se connecter"}</Button>
    </form>
    {message && <p role="status" className="mt-4 text-sm">{message}</p>}
    <Button variant="link" onClick={() => { setMode("forgot"); setMessage(""); }}>{ar ? "نسيت كلمة المرور؟" : "Mot de passe oublié ?"}</Button>
    <div className="mt-4 grid gap-2"><Button disabled={busy} variant="outline" onClick={() => social("google")}>Google</Button><Button disabled={busy} variant="outline" onClick={() => social("lovable")}>Lovable</Button></div>
    <Link to="/vendor" className="mt-6 block text-sm text-primary">{ar ? "فتح متجر بائع ←" : "Ouvrir ma boutique →"}</Link>
  </div>;
}
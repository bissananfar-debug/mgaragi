import { ShoppingBag, Store } from "lucide-react";
import { CharterList } from "@/components/Charter";
import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { Button } from "@/components/ui/button";
import { useStore } from "@/lib/store";
import { isNetworkError, networkMessage } from "@/lib/auth-errors";
import { isLoginName, loginToEmail } from "@/lib/store-login";

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [{ title: "Connexion & inscription — Garagi" }, { name: "description", content: "Connectez-vous à Garagi pour acheter et vendre vos pièces au Maroc." }, { property: "og:title", content: "Connexion — Garagi" }, { property: "og:description", content: "Votre compte acheteur et vendeur Garagi." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  validateSearch: (s: Record<string, unknown>): { mode?: "signup"; type?: "seller" } => ({ ...(s["mode"] === "signup" ? { mode: "signup" as const } : {}), ...(s["type"] === "seller" ? { type: "seller" as const } : {}) }),
  component: Auth,
});
function Auth() {
  const { lang } = useStore(); const ar = lang === "ar"; const nav = useNavigate();
  const search = Route.useSearch();
  const start = search.mode ?? "login";
  const [accountType, setAccountType] = useState<"buyer" | "seller">(search.type ?? "buyer");
  const [mode, setMode] = useState<"login" | "signup" | "forgot">(start);
  useEffect(() => { setMode(start); }, [start]);
  const [busy, setBusy] = useState(false); const [message, setMessage] = useState("");
  const [onLovableHost, setOnLovableHost] = useState(false);
  useEffect(() => { setOnLovableHost(/lovable\.(app|dev)$|lovableproject\.com$|^localhost$/.test(window.location.hostname)); }, []);
  const input = "w-full rounded-md border bg-background px-3 py-2";
  // Outside Lovable hosting, Google goes straight through Supabase.
  async function google() {
    if (onLovableHost) return social("google");
    setBusy(true); setMessage("");
    try { const { error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${window.location.origin}/account` } }); if (error) throw error; }
    catch (err) { setMessage(isNetworkError(err) ? networkMessage(ar) : ar ? "تعذر الدخول عبر Google." : "Connexion Google impossible."); setBusy(false); }
  }
  async function social(provider: "google" | "lovable") {
    setBusy(true); setMessage("");
    try { const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: window.location.origin }); if (result.error) throw result.error; if (!result.redirected) await nav({ to: "/account" }); }
    catch (err) { setMessage(isNetworkError(err) ? networkMessage(ar) : ar ? "تعذر الدخول، حاول من جديد." : "Connexion impossible, réessayez."); } finally { setBusy(false); }
  }
  return <div className="mx-auto max-w-md px-4 py-10"><h1 className="font-display text-2xl font-bold">{ar ? "حسابك في كراجي" : "Votre compte Garagi"}</h1>
    <div className="my-5 flex gap-2"><Button variant={mode === "login" ? "default" : "outline"} onClick={() => { setMode("login"); setMessage(""); }}>{ar ? "الدخول" : "Connexion"}</Button><Button variant={mode === "signup" ? "default" : "outline"} onClick={() => { setMode("signup"); setMessage(""); }}>{ar ? "إنشاء حساب" : "Créer un compte"}</Button></div>
    <form className="space-y-3" onSubmit={async e => {
      e.preventDefault(); const f = new FormData(e.currentTarget); setBusy(true); setMessage("");
      const typed = String(f.get("email")).trim(); const email = mode === "login" ? loginToEmail(typed) ?? typed : typed; const password = String(f.get("password"));
      try {
        if (mode === "forgot") { const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` }); if (error) throw error; setMessage(ar ? "راجع بريدك (وحتى الرسائل غير المرغوبة) لإعادة تعيين كلمة المرور." : "Consultez votre email (et les spams) pour réinitialiser le mot de passe."); }
        else if (mode === "signup") { const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin, data: { full_name: String(f.get("name")), account_type: accountType, charter_accepted_at: new Date().toISOString() } } }); if (error) throw error; if (data.session) await nav({ to: accountType === "seller" ? "/vendor" : "/account" }); else setMessage(ar ? "راجع بريدك (وحتى الرسائل غير المرغوبة) لتأكيد الحساب قبل الدخول." : "Confirmez votre compte avec le lien reçu par email (vérifiez les spams)."); }
        else { const { error } = await supabase.auth.signInWithPassword({ email, password }); if (error) throw error; await nav({ to: isLoginName(email) ? "/vendor" : "/account" }); }
      } catch (err) {
        const code = (err as { code?: string }).code ?? "";
        if (isNetworkError(err)) setMessage(networkMessage(ar));
        else if (code === "email_not_confirmed") { await supabase.auth.resend({ type: "signup", email, options: { emailRedirectTo: window.location.origin } }); setMessage(ar ? "البريد مازال غير مؤكد. صيفطنا ليك رابط تأكيد جديد." : "Email non confirmé. Un nouveau lien de confirmation vient d'être envoyé."); }
        else if (code === "invalid_credentials") setMessage(ar ? "البريد أو كلمة المرور غير صحيحين." : "Email ou mot de passe incorrect.");
        else if (code === "user_already_exists") setMessage(ar ? "هاد البريد عندو حساب. سجّل الدخول أو استرجع كلمة المرور." : "Ce compte existe déjà. Connectez-vous ou réinitialisez le mot de passe.");
        else if (code === "over_email_send_rate_limit") setMessage(ar ? "بزاف ديال الطلبات، عاود بعد شوية." : "Trop de demandes, réessayez dans quelques minutes.");
        else setMessage(ar ? "تعذر إتمام العملية، حاول من جديد." : "Opération impossible, réessayez.");
      } finally { setBusy(false); }
    }}>
      {mode === "signup" && <div role="radiogroup" aria-label={ar ? "نوع الحساب" : "Type de compte"} className="grid grid-cols-2 gap-2">
        {([["buyer", ShoppingBag, ar ? "مشتري" : "Acheteur", ar ? "أبحث عن قطع" : "Je cherche des pièces"], ["seller", Store, ar ? "بائع" : "Vendeur", ar ? "أبيع القطع وأشتري" : "Je vends et j’achète"]] as const).map(([id, Icon, label, hint]) => <button key={id} type="button" role="radio" aria-checked={accountType === id} onClick={() => setAccountType(id)} className={`flex flex-col items-center gap-1 rounded-xl border-2 p-3 ${accountType === id ? "border-primary bg-secondary" : "border-border bg-card"}`}><Icon className="size-7 text-primary" /><span className="font-bold">{label}</span><span className="text-xs text-muted-foreground">{hint}</span></button>)}
      </div>}
      {mode === "signup" && <input name="name" required minLength={2} autoComplete="name" aria-label={ar ? "الاسم الكامل" : "Nom complet"} placeholder={ar ? "الاسم الكامل" : "Nom complet"} className={input} />}
      <input name="email" required type={mode === "login" ? "text" : "email"} autoComplete={mode === "login" ? "username" : "email"} aria-label={mode === "login" ? ar ? "البريد أو اسم الدخول" : "Email ou identifiant" : "Email"} placeholder={mode === "login" ? ar ? "البريد أو اسم الدخول" : "Email ou identifiant" : "Email"} className={input} />
      {mode !== "forgot" && <input name="password" required type="password" minLength={8} autoComplete={mode === "signup" ? "new-password" : "current-password"} aria-label={ar ? "كلمة المرور" : "Mot de passe"} placeholder={ar ? "كلمة المرور" : "Mot de passe"} className={input} />}
      {mode === "signup" && <div className="rounded-xl border bg-card p-3">
        <p className="mb-2 font-bold">{ar ? "ميثاق الاستعمال" : "Charte d’utilisation"}</p>
        <CharterList lang={lang} />
        <label className="mt-3 flex items-start gap-2 text-sm font-semibold"><input type="checkbox" required className="mt-1 size-4" />{ar ? "قرأت الميثاق وأوافق عليه." : "J’ai lu la charte et je l’accepte."}</label>
      </div>}
      <Button disabled={busy} className="w-full">{busy ? "…" : mode === "forgot" ? ar ? "إرسال الرابط" : "Envoyer le lien" : mode === "signup" ? ar ? "إنشاء حساب" : "Créer mon compte" : ar ? "الدخول" : "Se connecter"}</Button>
    </form>
    {message && <p role="status" className="mt-4 text-sm">{message}</p>}
    <Button variant="link" onClick={() => { setMode("forgot"); setMessage(""); }}>{ar ? "نسيت كلمة المرور؟" : "Mot de passe oublié ?"}</Button>
    <div className="mt-4 grid gap-2"><Button disabled={busy} variant="outline" onClick={() => void google()}>{ar ? "المتابعة باستخدام Google" : "Continuer avec Google"}</Button>{onLovableHost && <Button disabled={busy} variant="outline" onClick={() => social("lovable")}>Lovable</Button>}</div>
    <Link to="/vendor" className="mt-6 block text-sm text-primary">{ar ? "فتح متجر بائع ←" : "Ouvrir ma boutique →"}</Link>
    <Link to="/guide" className="mt-3 block text-sm text-primary underline">{ar ? "كيف أسجل وأضيف القطع؟ دليل البائع" : "Comment m’inscrire et ajouter mes pièces ?"}</Link>
  </div>;
}
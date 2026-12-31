import { storeSaveError } from "@/lib/store-errors";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { CITIES } from "@/lib/data";

type Store = { id: string; name: string; city: string; phone?: string | null; whatsapp?: string | null };

export function StoreEditor({ ar, store, onDone }: { ar: boolean; store: Store; onDone: (saved: boolean) => void | Promise<void> }) {
  const [form, setForm] = useState({ name: store.name, city: store.city, phone: store.phone ?? "", whatsapp: store.whatsapp ?? "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const inp = "w-full rounded-md border bg-background px-3 py-2.5 text-sm";
  const cities: string[] = Object.values(CITIES).flat();

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (form.name.trim().length < 2 || !form.city) { setError(ar ? "اكتب الاسم واختر المدينة" : "Nom et ville requis"); return; }
    let digits = form.whatsapp.replace(/\D/g, "");
    if (digits.startsWith("00")) digits = digits.slice(2);
    if (digits.startsWith("0")) digits = `212${digits.slice(1)}`;
    setBusy(true);
    // "select" shows whether a row really changed: a blocked update returns no error.
    const { data, error: failed } = await supabase.from("vendors")
      .update({ name: form.name.trim().slice(0, 80), city: form.city, phone: form.phone.trim() || null, whatsapp: digits || null })
      .eq("id", store.id).select("id");
    setBusy(false);
    if (failed || !data?.length) { setError(storeSaveError(failed, ar, ar ? "تعذر الحفظ" : "Enregistrement impossible")); return; }
    await onDone(true);
  }

  return (
    <form onSubmit={save} className="grid w-full gap-3 rounded-xl border bg-card p-4 sm:grid-cols-2">
      <label className="grid gap-1.5 text-sm font-medium">{ar ? "اسم المتجر" : "Nom"}<input className={inp} maxLength={80} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
      <label className="grid gap-1.5 text-sm font-medium">{ar ? "المدينة" : "Ville"}<select className={inp} value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })}>{!cities.includes(form.city) && <option value={form.city}>{form.city || "—"}</option>}{cities.map((c) => <option key={c}>{c}</option>)}</select></label>
      <label className="grid gap-1.5 text-sm font-medium">{ar ? "الهاتف" : "Téléphone"}<input dir="ltr" type="tel" className={inp} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></label>
      <label className="grid gap-1.5 text-sm font-medium">WhatsApp<input dir="ltr" type="tel" className={inp} value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} /></label>
      {error && <p role="alert" className="text-sm text-destructive sm:col-span-2">{error}</p>}
      <div className="flex gap-2 sm:col-span-2">
        <Button type="submit" disabled={busy}>{ar ? "حفظ" : "Enregistrer"}</Button>
        <Button type="button" variant="outline" disabled={busy} onClick={() => void onDone(false)}>{ar ? "إلغاء" : "Annuler"}</Button>
      </div>
    </form>
  );
}

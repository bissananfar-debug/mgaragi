import { useState } from "react";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CITIES } from "@/lib/data";
import { sendPartRequest, validPhone } from "@/lib/part-requests";
import { useStore } from "@/lib/store";

export function RequestForm({ part = "", vehicle: initialVehicle = "", abroad = false }: { part?: string; vehicle?: string; abroad?: boolean }) {
  const { lang, vehicle } = useStore();
  const ar = lang === "ar";
  const mine = vehicle ? `${vehicle.make} ${vehicle.model} ${vehicle.year} ${vehicle.engine}` : "";
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const inp = "w-full rounded-md border bg-background px-3 py-2.5 text-sm text-foreground";

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const value = (key: string) => String(form.get(key) ?? "").trim();
    if (!validPhone(value("phone"))) {
      setError(ar ? "أدخل رقم هاتف مغربي صحيح، مثل 0612345678." : "Numéro marocain invalide (ex. 0612345678).");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await sendPartRequest({ name: value("name"), phone: value("phone"), city: value("city"), part: abroad ? `استيراد: ${value("part")}`.slice(0, 120) : value("part"), vehicle: value("vehicle"), note: [value("link"), value("note")].filter(Boolean).join(" | ").slice(0, 500) });
      setSent(true);
    } catch {
      setError(ar ? "تعذر إرسال الطلب، حاول لاحقاً." : "Envoi impossible, réessayez plus tard.");
    } finally {
      setBusy(false);
    }
  }

  if (sent)
    return (
      <div role="status" className="rounded-xl border bg-card p-5 text-center">
        <p className="font-bold">{ar ? "وصل طلبك ✓" : "Demande reçue ✓"}</p>
        <p className="mt-1 text-sm text-muted-foreground">{ar ? "بعد المراجعة يراه الباعة، ومن عنده القطعة يتصل بك على هذا الرقم." : "Après validation, les vendeurs la voient ; celui qui a la pièce vous contacte."}</p>
        <Button variant="outline" className="mt-3" onClick={() => setSent(false)}>{ar ? "طلب آخر" : "Nouvelle demande"}</Button>
      </div>
    );

  return (
    <form onSubmit={submit} className="grid gap-3 rounded-xl border bg-card p-4 text-start sm:grid-cols-2">
      <label className="grid gap-1 text-sm sm:col-span-2">{ar ? "القطعة التي تبحث عنها" : "Pièce recherchée"}
        <input name="part" required minLength={2} maxLength={abroad ? 100 : 120} defaultValue={part} className={inp} />
      </label>
      {abroad && <label className="grid gap-1 text-sm sm:col-span-2">{ar ? "رابط القطعة أو رقم OEM" : "Lien de la pièce ou référence OEM"}
        <input name="link" required maxLength={400} dir="ltr" placeholder="https://…" className={inp} />
      </label>}
      <label className="grid gap-1 text-sm sm:col-span-2">{ar ? "سيارتك (الماركة، الموديل، السنة)" : "Véhicule (marque, modèle, année)"}
        <input name="vehicle" key={mine} maxLength={120} defaultValue={initialVehicle || mine} className={inp} />
      </label>
      <label className="grid gap-1 text-sm">{ar ? "اسمك" : "Nom"}
        <input name="name" required minLength={2} maxLength={80} autoComplete="name" className={inp} />
      </label>
      <label className="grid gap-1 text-sm">{ar ? "الهاتف / واتساب" : "Téléphone / WhatsApp"}
        <input name="phone" required type="tel" dir="ltr" maxLength={30} autoComplete="tel" placeholder="0612345678" className={inp} />
      </label>
      <label className="grid gap-1 text-sm">{ar ? "المدينة" : "Ville"}
        <select name="city" required className={inp}>
          <option value="">—</option>
          {Object.values(CITIES).flat().map((city) => <option key={city}>{city}</option>)}
        </select>
      </label>
      <label className="grid gap-1 text-sm">{ar ? "تفاصيل (اختياري)" : "Détails (optionnel)"}
        <input name="note" maxLength={500} className={inp} />
      </label>
      <label className="flex items-start gap-2 text-xs sm:col-span-2">
        <input type="checkbox" required className="mt-1" />
        {ar
          ? "أوافق على ظهور القطعة والسيارة والمدينة في الموقع بعد المراجعة، وعلى أن تتصل بي الإدارة أو المتاجر الموثقة. رقمي واسمي لا يظهران للعموم."
          : "J’accepte que la pièce, le véhicule et la ville soient publiés après validation, et d’être contacté par Garagi ou les boutiques vérifiées. Mon nom et mon numéro restent privés."}
      </label>
      {error && <p role="alert" className="text-sm text-destructive sm:col-span-2">{error}</p>}
      <Button disabled={busy} className="bg-accent text-accent-foreground sm:col-span-2"><Send />{busy ? "…" : ar ? "أرسل الطلب" : "Envoyer la demande"}</Button>
    </form>
  );
}

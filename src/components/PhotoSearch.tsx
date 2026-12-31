import { useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Camera, LoaderCircle, X } from "lucide-react";
import { ProductCard } from "@/components/Shell";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { matchParts } from "@/lib/part-match";
import { identifyPartPhoto } from "@/lib/photo-analysis.functions";
import { prepareProductImage } from "@/lib/product-images";
import { useStore } from "@/lib/store";
import type { Product } from "@/lib/data";

type Found = NonNullable<Awaited<ReturnType<typeof identifyPartPhoto>>["part"]>;

/** The buyer photographs the part they need and sees the listings that may be it. */
export function PhotoSearch({ products }: { products: Product[] }) {
  const { lang, vehicle } = useStore();
  const ar = lang === "ar";
  const { user } = useAuth();
  const identify = useServerFn(identifyPartPhoto);
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [photo, setPhoto] = useState("");
  const [found, setFound] = useState<Found | null>(null);
  const mine = vehicle ? `${vehicle.make} ${vehicle.model} ${vehicle.year} ${vehicle.engine}` : "";

  async function search(file: File) {
    setError("");
    setFound(null);
    setBusy(true);
    try {
      const image = await prepareProductImage(file);
      setPhoto(image);
      const result = await identify({ data: { image } });
      if (result.part) setFound(result.part);
      else setError(result.error?.includes("429") || result.error === "quota"
        ? (ar ? "الخدمة مشغولة الآن، أعد المحاولة بعد قليل أو اكتب اسم القطعة." : "Service saturé : réessayez bientôt ou écrivez le nom de la pièce.")
        : (ar ? "تعذر التعرف على الصورة. اكتب اسم القطعة في البحث." : "Photo non reconnue. Écrivez le nom de la pièce."));
    } catch (e) {
      setError(e instanceof Error && e.message.includes("·") ? e.message : ar ? "تعذر إرسال الصورة." : "Envoi de la photo impossible.");
    } finally {
      setBusy(false);
    }
  }

  const name = found ? (ar ? found.name_ar || found.name_fr : found.name_fr || found.name_ar) : "";
  const list = found ? matchParts(products, { names: [found.name_fr ?? "", found.name_ar ?? ""], oems: [found.oem ?? "", ...found.candidates], vehicle: mine, category: found.category, vehicleType: found.vehicleType }) : [];

  return (
    <section className="mb-4 rounded-xl border bg-card p-3" aria-label={ar ? "البحث بالصورة" : "Recherche par photo"}>
      <div className="flex flex-wrap items-center gap-3">
        <Camera className="hidden size-7 shrink-0 text-primary sm:block" />
        <div className="min-w-0 flex-1 basis-40">
          <p className="font-bold">{ar ? "ما عرفتش سميتها؟ صوّرها" : "Nom de la pièce inconnu ? Photographiez-la"}</p>
          <p className="hidden text-xs text-muted-foreground sm:block">{ar ? "الذكاء الاصطناعي يتعرف عليها ويبحث لك. قد يخطئ، فتأكد مع البائع." : "L’IA l’identifie et cherche pour vous. Elle peut se tromper : vérifiez avec le vendeur."}</p>
        </div>
        {user
          ? <Button disabled={busy} className="min-h-11 bg-accent text-accent-foreground" onClick={() => input.current?.click()}>{busy ? <LoaderCircle className="animate-spin" /> : <Camera />}{busy ? (ar ? "جارٍ التعرف…" : "Analyse…") : (ar ? "صوّر القطعة" : "Prendre une photo")}</Button>
          : <Button asChild variant="outline" className="min-h-11"><Link to="/auth">{ar ? "سجّل الدخول لتبحث بالصورة" : "Connectez-vous pour chercher par photo"}</Link></Button>}
        {/* No capture attribute: phones then offer both the camera and the gallery. */}
        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ""; if (file) void search(file); }} />
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-destructive">{error}</p>}
      {found && (
        <div className="mt-3 border-t pt-3">
          <div className="flex items-center gap-3">
            {photo && <img src={photo} alt="" className="size-16 rounded-md border object-cover" />}
            <p className="min-w-0 flex-1" role="status">{name ? <>{ar ? "يبدو أنها: " : "Il s’agit probablement de : "}<strong>{name}</strong></> : (ar ? "لم أتعرف على القطعة. صوّرها من قريب وفي ضوء جيد." : "Pièce non identifiée. Photographiez-la de près, bien éclairée.")}</p>
            <Button size="icon" variant="ghost" aria-label={ar ? "إغلاق" : "Fermer"} onClick={() => { setFound(null); setPhoto(""); }}><X /></Button>
          </div>
          {list.length > 0 && <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">{list.map((p) => <ProductCard key={p.id} p={p} />)}</div>}
          {name && (
            <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
              <span>{list.length ? (ar ? "ليست هي؟" : "Ce n’est pas ça ?") : (ar ? "لم نجدها في المتاجر حالياً." : "Pas trouvée en boutique pour le moment.")}</span>
              <Button asChild variant={list.length ? "outline" : "default"}><Link to="/requests" search={{ part: name.slice(0, 120), ...(mine ? { vehicle: mine } : {}) }}>{ar ? "أعلمني عند توفرها" : "Prévenez-moi"}</Link></Button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

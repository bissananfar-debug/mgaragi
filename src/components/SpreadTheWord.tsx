import { useRole } from "@/hooks/use-role";
import { Link } from "@tanstack/react-router";
import { Megaphone, PenLine, Store } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ShareBar } from "@/components/ShareBar";
import { useStore } from "@/lib/store";

/** Home page block that invites visitors to share the site and sellers to join. */
export function SpreadTheWord() {
  const { lang } = useStore();
  const ar = lang === "ar";
  const { showSeller } = useRole();
  return (
    <section className="mt-8 grid gap-3 md:grid-cols-2">
      <div className="rounded-2xl border bg-card p-5">
        <h2 className="flex items-center gap-2 font-display text-lg font-extrabold"><Megaphone className="size-5 text-primary" />{ar ? "شارك كراجي مع أصحابك" : "Faites connaître Garagi"}</h2>
        <p className="mb-3 mt-1 text-sm text-muted-foreground">{ar ? "صديقك يبحث عن قطعة؟ أرسل له الموقع." : "Un ami cherche une pièce ? Envoyez-lui le site."}</p>
        <ShareBar path="/" text={ar ? "كراجي: قطع غيار السيارات والدراجات في المغرب، جديدة ومستعملة." : "Garagi : pièces auto et moto au Maroc, neuves et d’occasion."} />
      </div>
      {showSeller && <div className="rounded-2xl bg-foreground p-5 text-background">
        <h2 className="flex items-center gap-2 font-display text-lg font-extrabold"><Store className="size-5 text-accent" />{ar ? "عندك قطع للبيع؟" : "Vous vendez des pièces ?"}</h2>
        <p className="mb-3 mt-1 text-sm opacity-90">{ar ? "أنشئ متجرك، أو ادعُ بائعاً تعرفه." : "Ouvrez votre boutique, ou invitez un vendeur que vous connaissez."}</p>
        <div className="mb-3 flex flex-wrap gap-2">
          <Button asChild className="bg-accent font-bold text-accent-foreground hover:bg-accent/90"><Link to="/auth" search={{ mode: "signup", type: "seller" }}><Store />{ar ? "افتح متجرك" : "Ouvrir ma boutique"}</Link></Button>
          <Button asChild variant="secondary"><Link to="/requests" search={{}}><PenLine />{ar ? "اطلب قطعة" : "Demander une pièce"}</Link></Button>
        </div>
        <ShareBar path="/auth?mode=signup" text={ar ? "عندك قطع غيار للبيع؟ أنشئ متجرك في كراجي:" : "Vous vendez des pièces ? Ouvrez votre boutique sur Garagi :"} />
      </div>}
    </section>
  );
}

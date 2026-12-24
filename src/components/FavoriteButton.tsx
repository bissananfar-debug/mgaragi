import { Heart } from "lucide-react";
import { useStore } from "@/lib/store";

export function FavoriteButton({ id, withLabel, className = "" }: { id: string; withLabel?: boolean; className?: string }) {
  const { lang, favorites, toggleFavorite } = useStore();
  const on = Boolean(favorites?.includes(id));
  const label = on ? (lang === "ar" ? "إزالة من المفضلة" : "Retirer des favoris") : (lang === "ar" ? "أضف إلى المفضلة" : "Ajouter aux favoris");
  return (
    <button type="button" aria-pressed={on} aria-label={label} title={label} onClick={() => toggleFavorite(id)} className={`inline-flex items-center gap-2 text-sm font-semibold ${className}`}>
      <Heart className={`size-5 ${on ? "fill-destructive text-destructive" : ""}`} />{withLabel && label}
    </button>
  );
}

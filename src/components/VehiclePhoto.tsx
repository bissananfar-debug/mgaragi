import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { VehicleArt } from "@/components/VehicleArt";
import { yearsLabel } from "@/lib/vehicle-generation";
import { fetchVehiclePhoto } from "@/lib/vehicle-photo";

/** The real photo of the model when there is one; the drawing while loading or when there is none. */
export function VehiclePhoto({ make, model, year, ar, className = "h-32", credit = true }: { make: string; model: string; year?: number | undefined; ar: boolean; className?: string; credit?: boolean }) {
  const [broken, setBroken] = useState("");
  const { data } = useQuery({
    queryKey: ["vehicle-photo", make, model, year ?? 0],
    queryFn: () => fetchVehiclePhoto(make, model, year),
    staleTime: Infinity,
    gcTime: Infinity,
    retry: 1,
  });
  if (!data || broken === data.src) return <VehicleArt make={make} model={model} className={`w-full ${className}`} />;
  return (
    <figure className="w-full">
      <img src={data.src} alt={`${make} ${model}`} onError={() => setBroken(data.src)} className={`w-full rounded-lg bg-white object-contain ${className}`} />
      {credit && (
        <figcaption className="mt-1 text-center text-[11px] text-muted-foreground">
          {data.generation ? `${ar ? "جيل" : "Génération"} ${yearsLabel(data.generation, ar)} · ` : ar ? "صورة للطراز، وقد يختلف الجيل · " : "Photo du modèle, la génération peut différer · "}
          <a href={data.page} target="_blank" rel="noreferrer" className="underline">{ar ? "المصدر: ويكيميديا" : "Source : Wikimedia"}</a>
        </figcaption>
      )}
    </figure>
  );
}

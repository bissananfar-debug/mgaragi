import { useState } from "react";
import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { YEARS, type Fitment } from "@/lib/data";
import type { Suggestion } from "@/lib/fitment-suggest";
import { fitmentError } from "@/lib/part-fitment";
import { VEHICLE_CATALOG, type VehicleType } from "@/lib/vehicles";

const blank: Fitment = { make: "", model: "", yearFrom: 0, yearTo: 0, engines: [] };
const inp = "w-full rounded-md border bg-background px-3 py-2.5 text-sm";

export const fitmentLabel = (f: Fitment) =>
  `${f.make} ${f.model} · ${f.yearFrom}–${f.yearTo} · ${f.engines.join(", ")}`;

type Props = {
  ar: boolean;
  vehicleType: VehicleType;
  value: Fitment[];
  onChange: (value: Fitment[]) => void;
  onPending: (pending: boolean) => void;
  suggestions?: Suggestion[];
};

export function FitmentFields({
  ar,
  vehicleType,
  value,
  onChange,
  onPending,
  suggestions = [],
}: Props) {
  const [row, setRow] = useState<Fitment>(blank);
  const [message, setMessage] = useState("");
  const catalog = VEHICLE_CATALOG[vehicleType];
  const engines = catalog[row.make]?.[row.model] ?? [];

  function update(next: Fitment) {
    setRow(next);
    setMessage("");
    onPending(Boolean(next.make));
  }
  function add() {
    const error = fitmentError(row);
    if (error) {
      const messages = {
        vehicle: ar ? "اختر الماركة والموديل." : "Choisissez la marque et le modèle.",
        years: ar ? "اختر السنوات بشكل صحيح: من ثم إلى." : "Choisissez des années valides.",
        engines: ar ? "اختر محركاً واحداً على الأقل." : "Choisissez au moins un moteur.",
      };
      setMessage(messages[error]);
      return;
    }
    onChange([...value, row]);
    update(blank);
  }
  const year = (label: string, key: "yearFrom" | "yearTo") => (
    <select
      aria-label={label}
      className={inp}
      value={row[key] || ""}
      onChange={(e) => update({ ...row, [key]: Number(e.target.value) })}
    >
      <option value="">{label}</option>
      {YEARS.map((y) => (
        <option key={y}>{y}</option>
      ))}
    </select>
  );

  return (
    <fieldset className="rounded-md border p-3 sm:col-span-2">
      <legend className="px-1 text-sm font-bold">
        {ar ? "السيارات المتوافقة (اختياري)" : "Véhicules compatibles (optionnel)"}
      </legend>
      <p className="mb-3 text-xs text-muted-foreground">
        {ar
          ? "أضف فقط ما أنت متأكد منه. ستظهر للزبون كقطعة متوافقة."
          : "Ajoutez uniquement ce dont vous êtes sûr : le client verra la pièce comme compatible."}
      </p>
      {value.length > 0 && (
        <ul className="mb-3 grid gap-1">
          {value.map((f, i) => (
            <li
              key={i}
              className="flex items-center gap-2 rounded-md bg-secondary px-3 py-1.5 text-sm"
            >
              <span dir="ltr">{fitmentLabel(f)}</span>
              <button
                type="button"
                className="ms-auto"
                aria-label={`${ar ? "حذف" : "Supprimer"} ${fitmentLabel(f)}`}
                onClick={() => onChange(value.filter((_, n) => n !== i))}
              >
                <X className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {suggestions.length > 0 && (
        <div className="mb-3 rounded-md border border-dashed p-2">
          <p className="mb-1 text-xs font-bold">
            {ar
              ? "اقتراحات: راجع كل واحدة قبل إضافتها"
              : "Suggestions : vérifiez chacune avant de l’ajouter"}
          </p>
          {suggestions.map((s, i) => {
            const { source, ...fitment } = s;
            const added = value.some(
              (f) =>
                f.make === s.make &&
                f.model === s.model &&
                f.yearFrom === s.yearFrom &&
                f.yearTo === s.yearTo,
            );
            return (
              <div
                key={i}
                className="flex flex-wrap items-center gap-2 border-t py-1.5 text-sm first-of-type:border-t-0"
              >
                <span dir="ltr">{fitmentLabel(fitment)}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${source === "seller" ? "bg-success/15 text-success" : "bg-muted"}`}
                >
                  {source === "seller"
                    ? ar
                      ? "أكده بائع"
                      : "Confirmé par un vendeur"
                    : ar
                      ? "ذكاء اصطناعي، غير مؤكد"
                      : "IA, non vérifié"}
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="ms-auto"
                  disabled={added}
                  onClick={() => update(fitment)}
                >
                  {added ? (ar ? "أضيفت" : "Ajouté") : ar ? "مراجعة" : "Vérifier"}
                </Button>
              </div>
            );
          })}
        </div>
      )}
      <div className="grid grid-cols-2 gap-2">
        <select
          aria-label={ar ? "ماركة السيارة" : "Marque du véhicule"}
          className={inp}
          value={row.make}
          onChange={(e) => update({ ...blank, make: e.target.value })}
        >
          <option value="">{ar ? "الماركة" : "Marque"}</option>
          {Object.keys(catalog).map((m) => (
            <option key={m}>{m}</option>
          ))}
        </select>
        <select
          aria-label={ar ? "الموديل" : "Modèle"}
          className={inp}
          disabled={!row.make}
          value={row.model}
          onChange={(e) => update({ ...row, model: e.target.value, engines: [] })}
        >
          <option value="">{ar ? "الموديل" : "Modèle"}</option>
          {Object.keys(catalog[row.make] ?? {}).map((m) => (
            <option key={m}>{m}</option>
          ))}
        </select>
        {year(ar ? "من سنة" : "De l'année", "yearFrom")}
        {year(ar ? "إلى سنة" : "À l'année", "yearTo")}
      </div>
      {engines.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-3 text-sm">
          {engines.map((engine) => (
            <label key={engine} className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={row.engines.includes(engine)}
                onChange={(e) =>
                  update({
                    ...row,
                    engines: e.target.checked
                      ? [...row.engines, engine]
                      : row.engines.filter((x) => x !== engine),
                  })
                }
              />
              <span dir="ltr">{engine}</span>
            </label>
          ))}
        </div>
      )}
      {message && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {message}
        </p>
      )}
      <Button type="button" variant="outline" className="mt-3" disabled={!row.make} onClick={add}>
        <Plus />
        {ar ? "إضافة هذه السيارة" : "Ajouter ce véhicule"}
      </Button>
    </fieldset>
  );
}

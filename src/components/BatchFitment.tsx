import { Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FitmentFields } from '@/components/FitmentFields';
import type { BatchPart } from '@/lib/batch-parts';
import type { PartExtras } from '@/lib/part-fitment';
import { findPartType, POSITIONS, SECTIONS, sectionParts } from '@/lib/part-tree';
import { useStore } from '@/lib/store';

type Props = {
  part: BatchPart;
  ar: boolean;
  busy: boolean;
  onSuggest: () => void;
  onExtras: (extras: Partial<PartExtras>) => void;
  onPending: (pending: boolean) => void;
};

const inp = 'w-full rounded-md border bg-background px-3 py-2 text-sm';

/** Compatible vehicles of one card: proposed from the OEM reference, or chosen by hand. */
export function BatchFitment({ part, ar, busy, onSuggest, onExtras, onPending }: Props) {
  const { lang } = useStore();
  const { draft, extras } = part;
  const hasOem = Boolean(draft.oem.trim());
  return (
    <fieldset disabled={busy} className="mt-3 grid gap-2 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <Button type="button" variant="outline" className="w-full" disabled={!hasOem || busy} onClick={onSuggest}><Sparkles />{ar ? 'اقترح السيارات المتوافقة من رقم OEM' : 'Suggérer les véhicules (OEM)'}</Button>
        {!hasOem && <p className="mt-1 text-xs text-muted-foreground">{ar ? 'اكتب رقم OEM أعلاه لتفعيل الاقتراح، أو اختر السيارة يدوياً.' : 'Saisissez la référence OEM pour les suggestions, ou choisissez le véhicule.'}</p>}
        {part.suggestNote && <p role="status" className="mt-1 text-xs text-muted-foreground">{part.suggestNote}</p>}
      </div>
      <FitmentFields key={draft.vehicle_type} ar={ar} vehicleType={draft.vehicle_type} value={extras.fitments} suggestions={part.suggestions} onChange={(fitments) => onExtras({ fitments })} onPending={onPending} />
      <label className="grid gap-1 text-sm">{ar ? 'نوع القطعة' : 'Type de pièce'}
        <select className={inp} value={extras.partType} onChange={(e) => onExtras({ partType: e.target.value })}>
          <option value="">—</option>
          {SECTIONS.map((s) => {
            const types = sectionParts(s, draft.vehicle_type);
            return types.length ? <optgroup key={s.id} label={s[lang]}>{types.map((x) => <option key={x.id} value={x.id}>{x[lang]}</option>)}</optgroup> : null;
          })}
          {extras.partType && !findPartType(extras.partType) && <option value={extras.partType}>{extras.partType}</option>}
        </select>
      </label>
      <label className="grid gap-1 text-sm">{ar ? 'الموضع' : 'Position'}
        <select className={inp} value={extras.position} onChange={(e) => onExtras({ position: e.target.value })}>
          <option value="">—</option>
          {POSITIONS.map((x) => <option key={x.id} value={x.id}>{x[lang]}</option>)}
        </select>
      </label>
    </fieldset>
  );
}

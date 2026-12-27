import type { ProductDraft } from '@/lib/product-draft';
import { aftermarketWarning, CONDITION_HELP } from '@/lib/condition-help';

/** Short explanation under the condition menu, plus a reminder for aftermarket brands marked as original. */
export function ConditionHelp({ condition, brand, ar }: { condition: ProductDraft['condition']; brand: string; ar: boolean }) {
  const warning = aftermarketWarning(condition, brand, ar);
  return <span className="block text-xs font-normal text-muted-foreground">{CONDITION_HELP[condition][ar ? 'ar' : 'fr']}
    {warning && <span role="alert" className="mt-1 block rounded-md border border-amber-300 bg-amber-50 p-2 font-semibold text-amber-950">{warning}</span>}</span>;
}

export const WARRANTY_MONTHS = ['0', '1', '3', '6', '12', '24'] as const;

/** Empty string when the seller said nothing about a warranty. */
export function warrantyLabel(value: unknown, ar: boolean): string {
  if (typeof value !== 'string' || !(WARRANTY_MONTHS as readonly string[]).includes(value)) return '';
  if (value === '0') return ar ? 'بدون ضمان' : 'Sans garantie';
  return ar ? `ضمان البائع: ${value === '1' ? 'شهر واحد' : `${value} أشهر`}` : `Garantie vendeur : ${value} mois`;
}

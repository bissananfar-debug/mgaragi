const digits = (value: string) => value.replace(/\D/g, '');

/** Finds an order by its code, the client's name or city, or the phone however it is typed (06…, +212 6…). */
export function matchesOrder(order: { code: string; buyer_name: string; phone: string; city: string }, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  if ([order.code, order.buyer_name, order.city].some((v) => (v ?? '').toLowerCase().includes(q))) return true;
  if (!/^[\d\s+().-]+$/.test(q)) return false;
  const typed = digits(q).replace(/^(00212|212|0)/, '');
  return typed.length >= 3 && digits(order.phone ?? '').includes(typed);
}

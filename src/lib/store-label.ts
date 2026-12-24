type StoreInfo = { name: string; city?: string | null; phone?: string | null; whatsapp?: string | null };

/** "Name · City · Phone", so stores with similar names can be told apart. */
export function storeLabel(store: StoreInfo, ar: boolean): string {
  const phone = store.phone?.trim() || store.whatsapp?.trim();
  // The isolate marks keep "+212 …" left-to-right inside Arabic text.
  return [store.name, store.city?.trim(), phone ? `\u2066${phone}\u2069` : ar ? 'بدون هاتف' : 'sans téléphone'].filter(Boolean).join(' · ');
}

const latinDigits = (value: string) => value.replace(/[٠-٩۰-۹]/g, (d) => String('٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹'.indexOf(d) % 10));
// "06 12…", "+212 6 12…" and "00212612…" are the same number.
const localDigits = (value: string) => value.replace(/\D/g, '').replace(/^(00212|212|0)/, '');

/** Search by store name, city or any part of the phone / WhatsApp number. */
export function matchesStore(store: StoreInfo, query: string): boolean {
  const text = latinDigits(query).trim().toLocaleLowerCase('fr');
  if (!text) return true;
  if (`${store.name} ${store.city ?? ''}`.toLocaleLowerCase('fr').includes(text)) return true;
  if (!/^[\d\s+().-]+$/.test(text)) return false;
  const wanted = localDigits(text);
  return wanted.length >= 3 && [store.phone, store.whatsapp].some((n) => localDigits(latinDigits(n ?? '')).includes(wanted));
}

type StoreInfo = { name: string; city?: string | null; phone?: string | null; whatsapp?: string | null };

/** "Name · City · Phone", so stores with similar names can be told apart. */
export function storeLabel(store: StoreInfo, ar: boolean): string {
  const phone = store.phone?.trim() || store.whatsapp?.trim();
  // The isolate marks keep "+212 …" left-to-right inside Arabic text.
  return [store.name, store.city?.trim(), phone ? `\u2066${phone}\u2069` : ar ? 'بدون هاتف' : 'sans téléphone'].filter(Boolean).join(' · ');
}

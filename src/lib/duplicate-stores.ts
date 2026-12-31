export type StoreRow = { id: string; name: string; city?: string | null; phone?: string | null; whatsapp?: string | null; managed_by_admin?: boolean | null };

export const nameKey = (name: string) => name.replace(/\s+/g, " ").trim().toLocaleLowerCase("fr");
export const phoneKeys = (s: Pick<StoreRow, "phone" | "whatsapp">) =>
  [s.phone, s.whatsapp].map((n) => (n ?? "").replace(/\D/g, "").replace(/^(00212|212|0)/, "")).filter((n) => n.length >= 8);

/** Stores that share a phone number or a name, directly or through one another. */
export function duplicateGroups<T extends StoreRow>(stores: T[]): T[][] {
  const parent = stores.map((_, i) => i);
  const root = (i: number): number => (parent[i] === i ? i : (parent[i] = root(parent[i]!)));
  const seen = new Map<string, number>();
  stores.forEach((store, i) => {
    for (const key of [`n:${nameKey(store.name)}`, ...phoneKeys(store).map((p) => `p:${p}`)]) {
      const other = seen.get(key);
      if (other === undefined) seen.set(key, i);
      else parent[root(i)] = root(other);
    }
  });
  const groups = new Map<number, T[]>();
  stores.forEach((store, i) => groups.set(root(i), [...(groups.get(root(i)) ?? []), store]));
  return [...groups.values()].filter((g) => g.length > 1);
}

/** A seller's own store is kept first, then the one with the most parts. */
export function bestToKeep<T extends StoreRow>(group: T[], parts: Record<string, number>): T {
  return [...group].sort((a, b) => Number(a.managed_by_admin ?? false) - Number(b.managed_by_admin ?? false) || (parts[b.id] ?? 0) - (parts[a.id] ?? 0))[0]!;
}

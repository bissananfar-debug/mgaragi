export type CounterKey = 'parts' | 'stores' | 'sellers' | 'sales';
export const COUNTER_KEYS: CounterKey[] = ['sales', 'sellers', 'stores', 'parts'];

export type CounterSettings = {
  show: boolean;
  /** Real sales made by phone or WhatsApp; added to delivered orders and announced as such. */
  offlineSales: number;
  /** Show the numbers typed by the admin, announced to visitors as ambitions, instead of the real totals. */
  ambition: boolean;
  targets: Record<CounterKey, number>;
};

export const DEFAULT_COUNTERS: CounterSettings = { show: true, offlineSales: 0, ambition: false, targets: { parts: 0, stores: 0, sellers: 0, sales: 0 } };

const whole = (v: unknown) => { const n = Math.floor(Number(v)); return Number.isFinite(n) && n > 0 ? Math.min(n, 9_999_999) : 0; };

export function normalizeCounters(raw: unknown): CounterSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<CounterSettings>;
  return {
    show: r.show !== false,
    offlineSales: whole(r.offlineSales),
    ambition: r.ambition === true,
    targets: { parts: whole(r.targets?.parts), stores: whole(r.targets?.stores), sellers: whole(r.targets?.sellers), sales: whole(r.targets?.sales) },
  };
}

export type CounterKey = 'parts' | 'stores' | 'sellers' | 'sales';
export const COUNTER_KEYS: CounterKey[] = ['sales', 'sellers', 'stores', 'parts'];

export type CounterSettings = {
  show: boolean;
  /** Targets chosen by the admin, shown as targets. 0 means none. */
  goals: Record<CounterKey, number>;
  /** Real sales made by phone or WhatsApp; added to delivered orders and announced as such. */
  offlineSales: number;
};

export const DEFAULT_COUNTERS: CounterSettings = { show: true, goals: { parts: 0, stores: 0, sellers: 0, sales: 0 }, offlineSales: 0 };

const whole = (v: unknown) => { const n = Math.floor(Number(v)); return Number.isFinite(n) && n > 0 ? Math.min(n, 9_999_999) : 0; };

export function normalizeCounters(raw: unknown): CounterSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<CounterSettings>;
  return {
    show: r.show !== false,
    goals: { parts: whole(r.goals?.parts), stores: whole(r.goals?.stores), sellers: whole(r.goals?.sellers), sales: whole(r.goals?.sales) },
    offlineSales: whole(r.offlineSales),
  };
}

/** End of the dial: the admin's target when it is still ahead, else the next round number. */
export function dialMax(value: number, goal: number) {
  if (goal > value) return goal;
  const base = Math.max(10, value * 1.25);
  const unit = 10 ** Math.floor(Math.log10(base));
  return Math.ceil(base / unit) * unit;
}

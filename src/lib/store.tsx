import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Vehicle } from "./data";
import { T, type Lang } from "./i18n";
import type { VehicleType } from "./vehicles";

type CartItem = { id: string; qty: number };
type Ctx = {
  lang: Lang; setLang: (l: Lang) => void; t: (k: keyof typeof T.fr) => string;
  vehicleType: VehicleType; setVehicleType: (v: VehicleType) => void;
  vehicle: Vehicle | null; setVehicle: (v: Vehicle | null) => void;
  garage: Vehicle[]; addToGarage: (v: Vehicle) => void; removeFromGarage: (i: number) => void;
  favorites: string[]; toggleFavorite: (id: string) => void;
  cart: CartItem[]; addToCart: (id: string) => void; setQty: (id: string, q: number) => void; clearCart: () => void;
};
const C = createContext<Ctx | null>(null);

function usePersist<T>(key: string, init: T) {
  const [v, setV] = useState<T>(init);
  useEffect(() => {
    const s = localStorage.getItem(key);
    if (s) try { setV(JSON.parse(s)); } catch { /* ignore */ }
  }, [key]);
  const set = (n: T) => { setV(n); localStorage.setItem(key, JSON.stringify(n)); };
  return [v, set] as const;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = usePersist<Lang>("lang", "fr");
  const [vehicleType, setVehicleType] = usePersist<VehicleType>("vehicle-type", "car");
  const [vehicle, setVehicle] = usePersist<Vehicle | null>("vehicle", null);
  const [garage, setGarage] = usePersist<Vehicle[]>("garage", []);
  const [cart, setCart] = usePersist<CartItem[]>("cart", []);
  const [favorites, setFavorites] = usePersist<string[]>("favorites", []);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }, [lang]);
  const value: Ctx = {
    lang, setLang, t: (k) => T[lang][k],
    vehicleType, setVehicleType: (v) => { setVehicleType(v); setVehicle(null); },
    vehicle, setVehicle: (v) => { setVehicle(v); if (v && !garage.some((g) => JSON.stringify(g) === JSON.stringify(v))) setGarage([...garage, v]); },
    garage, addToGarage: (v) => setGarage([...garage, v]), removeFromGarage: (i) => setGarage(garage.filter((_, j) => j !== i)),
    favorites, toggleFavorite: (id) => setFavorites(favorites.includes(id) ? favorites.filter((x) => x !== id) : [...favorites, id]),
    cart,
    addToCart: (id) => { const e = cart.find((c) => c.id === id); setCart(e ? cart.map((c) => c.id === id ? { ...c, qty: c.qty + 1 } : c) : [...cart, { id, qty: 1 }]); },
    setQty: (id, q) => setCart(q <= 0 ? cart.filter((c) => c.id !== id) : cart.map((c) => c.id === id ? { ...c, qty: q } : c)),
    clearCart: () => setCart([]),
  };
  return <C.Provider value={value}>{children}</C.Provider>;
}
export const useStore = () => { const context = useContext(C); if (!context) throw new Error("StoreProvider required"); return context; };

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

type AuthCtx = { user: User | null; ready: boolean };
const C = createContext<AuthCtx>({ user: null, ready: false });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthCtx>({ user: null, ready: false });
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_e, session) => setState({ user: session?.user ?? null, ready: true }));
    supabase.auth.getSession().then(({ data: d }) => setState({ user: d.session?.user ?? null, ready: true }));
    return () => data.subscription.unsubscribe();
  }, []);
  return <C.Provider value={state}>{children}</C.Provider>;
}
export const useAuth = () => useContext(C);

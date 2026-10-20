import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { useRouter } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";

type AuthCtx = { user: User | null; ready: boolean };
const C = createContext<AuthCtx>({ user: null, ready: false });

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [state, setState] = useState<AuthCtx>({ user: null, ready: false });
  useEffect(() => {
    let live = true;
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (live) setState({ user: session?.user ?? null, ready: true });
      if (!["SIGNED_IN", "SIGNED_OUT", "USER_UPDATED"].includes(event)) return;
      void router.invalidate();
      if (event !== "SIGNED_OUT") void queryClient.invalidateQueries();
    });
    supabase.auth.getUser().then(({ data: d }) => { if (live) setState({ user: d.user ?? null, ready: true }); });
    return () => { live = false; data.subscription.unsubscribe(); };
  }, [router, queryClient]);
  return <C.Provider value={state}>{children}</C.Provider>;
}
export const useAuth = () => useContext(C);

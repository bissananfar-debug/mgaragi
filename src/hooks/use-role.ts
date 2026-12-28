import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/use-auth';
import { wantsToSell } from '@/lib/account';

/**
 * What the signed-in person is. Sellers also see everything a buyer sees.
 * This only decides which icons to show; the database rules still protect the data.
 */
export function useRole() {
  const { user } = useAuth();
  const { data } = useQuery({
    queryKey: ['role', user?.id],
    enabled: Boolean(user),
    queryFn: async () => {
      const [store, admin] = await Promise.all([
        supabase.from('vendors').select('id').eq('owner_id', user!.id).limit(1),
        supabase.rpc('has_role', { _user_id: user!.id, _role: 'admin' }),
      ]);
      return { hasStore: Boolean(store.data?.length), isAdmin: admin.data === true };
    },
  });
  const isAdmin = data?.isAdmin ?? false;
  const isSeller = Boolean(user) && (wantsToSell(user) || isAdmin || (data?.hasStore ?? false));
  // Visitors still see the "sell here" entries, so that new sellers can find them.
  return { user, isSeller, isAdmin, showSeller: !user || isSeller };
}

import type { SupabaseClient } from '@supabase/supabase-js';

/** True for a person who owns a store, or for the administration. */
export async function isSellerOrAdmin(context: unknown): Promise<boolean> {
  const { supabase, userId } = context as { supabase: SupabaseClient; userId: string };
  const { data: store } = await supabase.from('vendors').select('id').eq('owner_id', userId).limit(1);
  if (store?.length) return true;
  const { data: isAdmin } = await supabase.rpc('has_role', { _user_id: userId, _role: 'admin' });
  return isAdmin === true;
}

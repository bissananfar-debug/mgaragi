import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { isLoginName, loginLabel, loginToEmail } from './store-login';

const password = z.string().min(8).max(72);

async function adminClient(context: { supabase: { rpc: (fn: 'has_role', args: { _user_id: string; _role: 'admin' }) => PromiseLike<{ data: boolean | null }> }; userId: string }) {
  const { data: isAdmin } = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' });
  if (!isAdmin) throw new Error('forbidden');
  if (!process.env['SUPABASE_SERVICE_ROLE_KEY']) return null;
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  return supabaseAdmin;
}

/** Turns an admin-created store into the owner's own account. Products stay with the store. */
export const handoverStore = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ vendorId: z.string().uuid(), login: z.string().max(254), password }).parse(input))
  .handler(async ({ data, context }) => {
    const db = await adminClient(context);
    if (!db) return { ok: false as const, code: 'no_service_key' as const };
    const email = loginToEmail(data.login);
    if (!email) return { ok: false as const, code: 'bad_login' as const };

    const { data: store } = await db.from('vendors').select('id,name,managed_by_admin').eq('id', data.vendorId).maybeSingle();
    if (!store?.managed_by_admin) return { ok: false as const, code: 'not_managed' as const };

    const { data: created, error } = await db.auth.admin.createUser({
      email,
      password: data.password,
      email_confirm: true,
      user_metadata: { full_name: store.name },
      // app_metadata cannot be edited by users: it marks accounts whose password the admin may reset.
      app_metadata: isLoginName(email) ? { store_login: true } : {},
    });
    if (error || !created.user) {
      const exists = error?.code === 'email_exists' || /already.*registered/i.test(error?.message ?? '');
      if (!exists) console.error('Store handover: account creation failed', error?.code);
      return { ok: false as const, code: exists ? ('exists' as const) : ('failed' as const) };
    }
    const userId = created.user.id;

    const { error: roleError } = await db.from('user_roles').upsert({ user_id: userId, role: 'vendor' }, { onConflict: 'user_id,role', ignoreDuplicates: true });
    const { data: moved, error: moveError } = roleError
      ? { data: null, error: roleError }
      : await db.from('vendors').update({ owner_id: userId, managed_by_admin: false }).eq('id', store.id).eq('managed_by_admin', true).select('id');
    if (moveError || !moved?.length) {
      console.error('Store handover: transfer failed', moveError?.code);
      await db.auth.admin.deleteUser(userId);
      return { ok: false as const, code: 'failed' as const };
    }
    return { ok: true as const, login: loginLabel(email) };
  });

/** Stores that sign in with a login name: they have no mailbox, so only the admin can reset them. */
export const listStoreLogins = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const db = await adminClient(context);
    const logins: Record<string, string> = {};
    if (!db) return logins;
    const byUser = new Map<string, string>();
    for (let page = 1; page <= 20; page++) {
      const { data, error } = await db.auth.admin.listUsers({ page, perPage: 1000 });
      if (error) break;
      for (const u of data.users) if (u.app_metadata?.['store_login'] && u.email) byUser.set(u.id, loginLabel(u.email));
      if (data.users.length < 1000) break;
    }
    if (!byUser.size) return logins;
    const { data: stores } = await db.from('vendors').select('id,owner_id').eq('managed_by_admin', false);
    for (const s of stores ?? []) {
      const login = byUser.get(s.owner_id);
      if (login) logins[s.id] = login;
    }
    return logins;
  });

export const resetStorePassword = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ vendorId: z.string().uuid(), password }).parse(input))
  .handler(async ({ data, context }) => {
    const db = await adminClient(context);
    if (!db) return { ok: false as const, code: 'no_service_key' as const };
    const { data: store } = await db.from('vendors').select('owner_id').eq('id', data.vendorId).maybeSingle();
    const { data: owner } = store ? await db.auth.admin.getUserById(store.owner_id) : { data: null };
    // Only login-name accounts created by a handover; never someone's own email account.
    if (!owner?.user?.app_metadata?.['store_login'] || !owner.user.email) return { ok: false as const, code: 'not_allowed' as const };
    const { error } = await db.auth.admin.updateUserById(owner.user.id, { password: data.password });
    if (error) return { ok: false as const, code: 'failed' as const };
    return { ok: true as const, login: loginLabel(owner.user.email) };
  });

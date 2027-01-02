import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
export type Author = { slug: string; name_ar: string; name_fr: string; photo: string; specialty_ar: string; specialty_fr: string } | null;
export type Reply = { id: string; body: string; author: Author };
export type Forum = { doctor: boolean; posts: (Reply & { replies: Reply[] })[] };
// يستعمل جلسة الطبيب إن وجدت، وإلا يتصفح كزائر
async function rpc(name: string, input: Record<string, unknown>) {
  const { externalRpc } = await import('./external.server');
  try { return await externalRpc(name, input, true); } catch (e) { if (e instanceof Error && e.message === 'sign_in_required') return externalRpc(name, input, false); throw e; }
}
export const getForum = createServerFn({ method: 'GET' }).inputValidator(z.object({ specialty: z.string().max(80) }))
  .handler(async ({ data }) => await rpc('forum_list', { p_specialty: data.specialty }) as Forum);
export const postForum = createServerFn({ method: 'POST' }).inputValidator(z.object({ specialty: z.string().max(80), parent: z.string().uuid().nullable(), body: z.string().trim().min(10).max(10000) }))
  .handler(async ({ data }) => { await rpc('forum_post', { p_specialty: data.specialty, p_parent: data.parent, p_body: data.body }); });

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';

type Message = { id: string; thread_id: string; name: string; contact: string; body: string; from_admin: boolean; read_by_admin: boolean; created_at: string };

export function AdminSupport({ ar }: { ar: boolean }) {
  const qc = useQueryClient();
  const [open, setOpen] = useState('');
  const [reply, setReply] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const { data, isLoading } = useQuery({
    queryKey: ['admin-support'], refetchInterval: 20_000, retry: false,
    queryFn: async () => {
      const { data: rows, error: readError } = await supabase.from('support_messages').select('id, thread_id, name, contact, body, from_admin, read_by_admin, created_at').order('created_at', { ascending: false }).limit(500);
      if (readError) throw readError;
      return (rows ?? []) as Message[];
    },
  });

  const threads = new Map<string, Message[]>();
  for (const message of data ?? []) threads.set(message.thread_id, [...(threads.get(message.thread_id) ?? []), message]);
  const list = [...threads.entries()].map(([id, messages]) => {
    const visitor = messages.find(m => !m.from_admin);
    return { id, messages: [...messages].reverse(), last: messages[0]!, name: visitor?.name || '—', contact: visitor?.contact ?? '', unread: messages.filter(m => !m.from_admin && !m.read_by_admin).length };
  });

  async function show(id: string) {
    setOpen(id === open ? '' : id); setReply(''); setError('');
    if (id !== open) { await supabase.from('support_messages').update({ read_by_admin: true }).eq('thread_id', id).eq('from_admin', false); await qc.invalidateQueries({ queryKey: ['admin-support'] }); }
  }
  async function send(event: React.FormEvent) {
    event.preventDefault();
    if (!reply.trim()) return;
    setBusy(true); setError('');
    const { error: rpcError } = await supabase.rpc('support_reply', { _thread: open, _body: reply });
    setBusy(false);
    if (rpcError) { setError(ar ? 'تعذر الإرسال.' : 'Envoi impossible.'); return; }
    setReply(''); await qc.invalidateQueries({ queryKey: ['admin-support'] });
  }

  if (isLoading) return <p className="py-6 text-center">…</p>;
  if (!list.length) return <p className="py-8 text-center text-muted-foreground">{ar ? 'لا توجد رسائل بعد.' : 'Aucun message pour le moment.'}</p>;
  return <div className="divide-y">{list.map(thread => <div key={thread.id} className="py-3">
    <button type="button" className="flex w-full items-start gap-3 text-start" onClick={() => show(thread.id)} aria-expanded={open === thread.id}>
      <div className="min-w-0 flex-1"><p className="font-semibold">{thread.name} {thread.contact && <span dir="ltr" className="text-sm font-normal text-muted-foreground">· {thread.contact}</span>}</p><p className="truncate text-sm text-muted-foreground">{thread.last.from_admin ? (ar ? 'أنت: ' : 'Vous : ') : ''}{thread.last.body}</p></div>
      <span className="text-xs text-muted-foreground">{new Date(thread.last.created_at).toLocaleString(ar ? 'ar-MA' : 'fr-MA')}</span>
      {thread.unread > 0 && <span className="rounded-full bg-destructive px-2 py-0.5 text-xs font-bold text-destructive-foreground">{thread.unread}</span>}
    </button>
    {open === thread.id && <div className="mt-3 rounded-xl border p-3">
      <div className="max-h-72 space-y-2 overflow-y-auto">{thread.messages.map(m => <div key={m.id} className={`max-w-[85%] whitespace-pre-wrap break-words rounded-xl p-3 text-sm ${m.from_admin ? 'ms-auto bg-primary text-primary-foreground' : 'bg-secondary'}`}>{m.body}</div>)}</div>
      <form onSubmit={send} className="mt-3 flex gap-2"><textarea required rows={2} maxLength={1000} value={reply} onChange={e => setReply(e.target.value)} aria-label={ar ? 'ردك' : 'Votre réponse'} className="w-full rounded-md border bg-background p-2 text-sm" /><Button disabled={busy}>{ar ? 'رد' : 'Répondre'}</Button></form>
      {error && <p role="alert" className="mt-2 text-sm text-destructive">{error}</p>}
    </div>}
  </div>)}</div>;
}

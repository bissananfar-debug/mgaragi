import { supabase } from '@/integrations/supabase/client';

const sent = new Set<string>();

/** Anonymous search statistics shown to sellers. Each value counts once per page load. */
export async function trackSearch(kind: 'car' | 'term', label: string) {
  const value = label.trim().slice(0, 60);
  const key = `${kind}:${value.toLowerCase()}`;
  if (value.length < 2 || sent.has(key) || (typeof navigator !== 'undefined' && navigator.webdriver)) return;
  sent.add(key);
  try { await supabase.rpc('track_search', { _kind: kind, _label: value }); } catch { /* counting must never break the page */ }
}

/** What a catalogue or parts-tree address says the visitor is looking for. */
export function searchedValues(pathname: string, search: Record<string, unknown>): { kind: 'car' | 'term'; label: string }[] {
  const text = (value: unknown) => (typeof value === 'string' || typeof value === 'number' ? String(value).trim() : '');
  const out: { kind: 'car' | 'term'; label: string }[] = [];
  if (pathname === '/parts' && text(search['make']) && text(search['model'])) out.push({ kind: 'car', label: `${text(search['make'])} ${text(search['model'])}` });
  if (pathname === '/catalog' && text(search['q'])) out.push({ kind: 'term', label: text(search['q']) });
  return out;
}

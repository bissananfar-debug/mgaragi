import { visitSource } from './visit-source';
import { callShop } from './shop-extras';
import { supabase } from '@/integrations/supabase/client';

const KEY = 'garagi-visitor';
const SOURCE_KEY = 'garagi-source';
// Private areas are not counted. Detail pages are grouped by section so the statistics stay readable.
const PRIVATE = /^\/(admin|vendor|account|invoice|auth|reset-password)(\/|$)/;

export const visitPage = (pathname: string) => (PRIVATE.test(pathname) ? null : `/${pathname.split('/')[1] ?? ''}`.replace(/^\/s$/, '/store'));

function visitorId() {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved && /^[0-9a-f-]{36}$/i.test(saved)) return saved;
    const id = crypto.randomUUID();
    localStorage.setItem(KEY, id);
    return id;
  } catch { return null; }
}

export async function trackVisit(pathname: string) {
  const page = visitPage(pathname);
  const visitor = visitorId();
  if (!page || !visitor || (typeof navigator !== 'undefined' && navigator.webdriver)) return;
  try { await supabase.rpc('track_visit', { _visitor: visitor, _page: page }); } catch { /* counting must never break the page */ }
  await trackSource();
}

// Where the visit came from, once per browser tab: the landing address still holds the tag (migration 0026).
async function trackSource() {
  try {
    if (sessionStorage.getItem(SOURCE_KEY)) return;
    sessionStorage.setItem(SOURCE_KEY, '1');
    await callShop('log_visit_source', { _source: visitSource(window.location.href, document.referrer) });
  } catch { /* storage blocked or not installed yet */ }
}

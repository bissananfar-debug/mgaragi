import { createServerFn } from '@tanstack/react-start';
import { isSellerOrAdmin } from './seller-only';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { publicClient } from './public-client';
import { loadMarket } from './market-query';
import { SEARCH_SETTINGS, toSearchRecord } from './search-index';

let lastSync = 0;

// Sends the searchable text of every published part to Algolia. Safe to call often: it only uses public data.
export const syncSearchIndex = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    if (!(await isSellerOrAdmin(context))) return { ok: false as const, reason: 'forbidden' as const };
    const appId = process.env['ALGOLIA_APP_ID'];
    const adminKey = process.env['ALGOLIA_ADMIN_KEY'];
    if (!appId || !adminKey) return { ok: false as const, reason: 'not-configured' as const };
    if (Date.now() - lastSync < 10_000) return { ok: true as const, skipped: true as const };
    lastSync = Date.now();
    const client = publicClient();
    if (!client) return { ok: false as const, reason: 'database' as const };
    const { rows, error } = await loadMarket(client);
    if (error) return { ok: false as const, reason: 'database' as const };

    const index = process.env['ALGOLIA_INDEX'] || 'garagi_products';
    const base = `https://${appId}.algolia.net/1/indexes/${encodeURIComponent(index)}`;
    const headers = { 'X-Algolia-Application-Id': appId, 'X-Algolia-API-Key': adminKey, 'Content-Type': 'application/json' };
    const call = (path: string, method: string, body?: unknown) => fetch(`${base}${path}`, { method, headers, ...(body ? { body: JSON.stringify(body) } : {}) });
    try {
      const steps = [await call('/settings', 'PUT', SEARCH_SETTINGS), await call('/clear', 'POST')];
      for (let i = 0; i < rows.length; i += 500) {
        const requests = rows.slice(i, i + 500).map(row => ({ action: 'addObject', body: toSearchRecord(row as never) }));
        steps.push(await call('/batch', 'POST', { requests }));
      }
      const failed = steps.find(response => !response.ok);
      if (failed) {
        const body = (await failed.json().catch(() => ({}))) as { message?: string };
        const detail = `${failed.status}: ${String(body.message ?? '').slice(0, 120)}`;
        console.error('Algolia sync failed', detail);
        return { ok: false as const, reason: 'algolia' as const, detail };
      }
      return { ok: true as const, count: rows.length };
    } catch (e) { const detail = e instanceof Error ? `${e.name}: ${e.message}`.slice(0, 120) : 'unknown'; console.error('Algolia sync failed', detail); return { ok: false as const, reason: 'algolia' as const, detail }; }
  });

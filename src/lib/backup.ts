/** Every table worth keeping, with the columns that give a stable order while reading it page by page. */
export const BACKUP_TABLES: Record<string, string[]> = {
  vendors: ['id'], products: ['id'], product_fitments: ['id'], product_costs: ['product_id'],
  orders: ['id'], order_items: ['id'], return_requests: ['id'], invoices: ['id'], invoice_counters: ['vendor_id', 'year'],
  profiles: ['id'], user_roles: ['id'], saved_vehicles: ['id'], vendor_verifications: ['id'], vendor_reviews: ['order_id', 'vendor_id'],
  part_requests: ['id'], support_messages: ['id'], platform_settings: ['id'], social_posts: ['product_id', 'platform'],
  product_views: ['product_id'], search_misses: ['term'], search_stats: ['day', 'kind', 'label'],
  visit_days: ['day'], visit_pages: ['day', 'page'], visit_sources: ['day', 'source'],
};
// Left out on purpose: notification keys and subscriptions, and temporary caches.

export const BACKUP_PAGE = 200;

type Page = (table: string, from: number) => Promise<{ rows: unknown[]; missing: boolean }>;

/** Reads all tables, one page at a time. A table that does not exist yet is listed, not fatal. */
export async function collectBackup(read: Page, progress: (table: string, done: number, total: number) => void = () => {}) {
  const tables: Record<string, unknown[]> = {};
  const missing: string[] = [];
  const names = Object.keys(BACKUP_TABLES);
  for (const [i, table] of names.entries()) {
    progress(table, i + 1, names.length);
    const rows: unknown[] = [];
    for (let from = 0; ; from += BACKUP_PAGE) {
      const page = await read(table, from);
      if (page.missing) { missing.push(table); break; }
      rows.push(...page.rows);
      if (page.rows.length < BACKUP_PAGE) break;
    }
    tables[table] = rows;
  }
  return { site: 'garagi', created_at: new Date().toISOString(), missing, tables };
}

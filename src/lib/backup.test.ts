import { describe, expect, it } from 'vitest';
import { BACKUP_PAGE, BACKUP_TABLES, collectBackup } from './backup';

describe('backup', () => {
  it('reads every page and notes a missing table', async () => {
    const result = await collectBackup(async (table, from) => {
      if (table === 'visit_sources') return { rows: [], missing: true };
      if (table !== 'products') return { rows: [], missing: false };
      return { rows: Array.from({ length: from ? 3 : BACKUP_PAGE }, (_, i) => from + i), missing: false };
    });
    expect(result.tables['products']).toHaveLength(BACKUP_PAGE + 3);
    expect(result.missing).toEqual(['visit_sources']);
    expect(Object.keys(result.tables)).toHaveLength(Object.keys(BACKUP_TABLES).length);
  });
  it('never includes notification keys', () => {
    expect(Object.keys(BACKUP_TABLES)).not.toContain('push_config');
    expect(Object.keys(BACKUP_TABLES)).not.toContain('push_subscriptions');
  });
});

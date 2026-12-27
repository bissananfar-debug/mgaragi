// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';

const state = vi.hoisted(() => ({ stores: [] as { id: string; name: string; city: string; verified: boolean; avatar_url: null }[] }));
vi.mock('@tanstack/react-query', () => ({
  queryOptions: (x: unknown) => x,
  useQuery: ({ queryKey }: { queryKey: string[] }) => queryKey[0] === 'featured-stores' ? { data: state.stores } : { data: { featuredStores: state.stores.map(s => s.id) } },
}));
vi.mock('@tanstack/react-router', () => ({ Link: ({ children, tabIndex }: { children: ReactNode; tabIndex?: number }) => <a href="#s" tabIndex={tabIndex}>{children}</a> }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }));
vi.mock('@/lib/store', () => ({ useStore: () => ({ lang: 'ar' }) }));
import { FeaturedStores } from '@/components/FeaturedStores';

const store = (n: number) => ({ id: `s${n}`, name: `متجر ${n}`, city: 'Rabat', verified: false, avatar_url: null });
afterEach(cleanup);

describe('featured stores', () => {
  it('keeps one or two stores still, without repeating them', () => {
    state.stores = [store(1), store(2)];
    render(<FeaturedStores />);
    expect(screen.getAllByText('متجر 1')).toHaveLength(1);
    expect(screen.queryByRole('button')).toBeNull();
  });
  it('moves three or more, with a pause button and each store reachable once', () => {
    state.stores = [store(1), store(2), store(3)];
    render(<FeaturedStores />);
    expect(screen.getAllByText('متجر 1').length).toBeGreaterThan(1);
    expect(screen.getByRole('button', { name: 'إيقاف حركة التجار' })).toBeTruthy();
    expect(screen.getAllByRole('link').filter(a => a.getAttribute('tabindex') !== '-1')).toHaveLength(3);
  });
});

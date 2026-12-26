import { useEffect } from 'react';
import { useRouterState } from '@tanstack/react-router';
import { searchedValues, trackSearch } from '@/lib/search-stats';

/** Records searched cars and words. Renders nothing. */
export function SearchTracker() {
  const pathname = useRouterState({ select: state => state.location.pathname });
  const query = useRouterState({ select: state => state.location.searchStr });
  const search = useRouterState({ select: state => state.location.search });
  useEffect(() => {
    // Wait a moment: the search box may still be changing.
    const timer = setTimeout(() => { for (const x of searchedValues(pathname, search as Record<string, unknown>)) void trackSearch(x.kind, x.label); }, 1500);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, query]);
  return null;
}

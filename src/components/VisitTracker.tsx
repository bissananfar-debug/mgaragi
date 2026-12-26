import { useEffect, useRef } from 'react';
import { useRouterState } from '@tanstack/react-router';
import { trackVisit } from '@/lib/visits';

/** Counts one visit per page change. Renders nothing. */
export function VisitTracker() {
  const pathname = useRouterState({ select: state => state.location.pathname });
  const last = useRef('');
  useEffect(() => {
    if (pathname === last.current) return;
    last.current = pathname;
    void trackVisit(pathname);
  }, [pathname]);
  return null;
}

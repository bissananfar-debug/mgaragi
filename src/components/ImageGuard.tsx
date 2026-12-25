import { useEffect } from 'react';

/** Stops the easy ways of taking a photo: right click, long press and dragging. */
export function ImageGuard() {
  useEffect(() => {
    const block = (event: Event) => { if (event.target instanceof HTMLImageElement) event.preventDefault(); };
    document.addEventListener('contextmenu', block);
    document.addEventListener('dragstart', block);
    return () => { document.removeEventListener('contextmenu', block); document.removeEventListener('dragstart', block); };
  }, []);
  return null;
}

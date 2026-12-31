import type { RefObject } from 'preact';
import { useLayoutEffect } from 'preact/hooks';

/**
 * Tells the styles how tall the header of a visit is, in `--visit-header` of its frame: names take as
 * many lines as they need, and the sky gives the room for them (D-E07-31). An observer runs before
 * the page is painted, so nothing is seen to move.
 */
export function useHeaderHeight(header: RefObject<HTMLElement | null>): void {
  useLayoutEffect(() => {
    const element = header.current;
    if (!element) return;
    const observer = new ResizeObserver(() => {
      const height = element.offsetHeight;
      // Under the scene of a date it is hidden and has none: it comes back as it was.
      if (height) element.parentElement?.style.setProperty('--visit-header', `${height}px`);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [header]);
}

import { useEffect, useRef } from 'preact/hooks';
import { useReturn } from './use-return';

const REFRESH_MS = 60_000;

/**
 * Reads again while the screen is open: every minute with the page visible, and when the person
 * comes back to it. `onReturn` is for a screen that then reads more than on the minute.
 */
export function useRefresh(onMinute: () => void, onReturn: () => void = onMinute): void {
  const latest = useRef(onMinute);
  latest.current = onMinute;
  useReturn(onReturn);
  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') latest.current();
    }, REFRESH_MS);
    return () => clearInterval(timer);
  }, []);
}

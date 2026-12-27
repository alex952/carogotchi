import { useEffect, useRef } from 'preact/hooks';

/**
 * Runs `onReturn` when the person comes back to the page, or the connection does. A window beside
 * another one is never hidden: for that one, to come back is to get the focus.
 */
export function useReturn(onReturn: () => void): void {
  const latest = useRef(onReturn);
  latest.current = onReturn;
  useEffect(() => {
    const visible = () => {
      if (document.visibilityState === 'visible') latest.current();
    };
    const now = () => latest.current();
    document.addEventListener('visibilitychange', visible);
    window.addEventListener('online', now);
    window.addEventListener('focus', now);
    return () => {
      document.removeEventListener('visibilitychange', visible);
      window.removeEventListener('online', now);
      window.removeEventListener('focus', now);
    };
  }, []);
}

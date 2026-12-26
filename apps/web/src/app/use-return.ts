import { useEffect, useRef } from 'preact/hooks';

/** Runs `onReturn` when the person comes back to the page, or the connection does. */
export function useReturn(onReturn: () => void): void {
  const latest = useRef(onReturn);
  latest.current = onReturn;
  useEffect(() => {
    const visible = () => {
      if (document.visibilityState === 'visible') latest.current();
    };
    const online = () => latest.current();
    document.addEventListener('visibilitychange', visible);
    window.addEventListener('online', online);
    return () => {
      document.removeEventListener('visibilitychange', visible);
      window.removeEventListener('online', online);
    };
  }, []);
}

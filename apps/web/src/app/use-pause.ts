import { useCallback, useEffect, useState } from 'preact/hooks';

interface Pause<Reason> {
  readonly reason: Reason;
  /** An instant, or `Infinity` for a pause that no time ends. */
  readonly until: number;
}

/**
 * Stops the controls of a screen for the time that the server asked for. `reason` is there while it
 * lasts and goes away by itself. The server decides all the same: this only saves useless attempts.
 */
export function usePause<Reason>() {
  const [current, setCurrent] = useState<Pause<Reason>>();

  useEffect(() => {
    if (!current || current.until === Number.POSITIVE_INFINITY) return;
    const end = () => setCurrent(undefined);
    const timer = setTimeout(end, current.until - Date.now());
    // The timers of a phone stop while it sleeps.
    const wake = () => {
      if (Date.now() >= current.until) end();
    };
    document.addEventListener('visibilitychange', wake);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', wake);
    };
  }, [current]);

  const pause = useCallback(
    (reason: Reason, seconds: number) => setCurrent({ reason, until: Date.now() + seconds * 1000 }),
    [],
  );
  return { reason: current?.reason, pause };
}

import { useEffect, useRef } from 'preact/hooks';

/**
 * Runs `clear` some time after `value` was last set. While there is no value, nothing is on its way.
 * No time passes while it is `paused`: what was left goes on afterwards.
 */
export function useExpiry(value: unknown, clear: () => void, ms: number, paused = false): void {
  const latest = useRef(clear);
  latest.current = clear;
  const left = useRef(ms);
  // Before the one below, which counts from here.
  useEffect(() => {
    left.current = ms;
  }, [value, ms]);
  useEffect(() => {
    if (!value || paused) return;
    const since = performance.now();
    const timer = setTimeout(() => latest.current(), left.current);
    return () => {
      clearTimeout(timer);
      left.current -= performance.now() - since;
    };
  }, [value, ms, paused]);
}

import { useEffect, useRef } from 'preact/hooks';

/** Runs `clear` some time after `value` was last set. While there is no value, nothing is on its way. */
export function useExpiry(value: unknown, clear: () => void, ms: number): void {
  const latest = useRef(clear);
  latest.current = clear;
  useEffect(() => {
    if (!value) return;
    const timer = setTimeout(() => latest.current(), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);
}

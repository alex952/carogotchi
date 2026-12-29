import { useEffect, useState } from 'preact/hooks';

/** For what spends something: the second touch of a double one does not count (D-E04-34). */
export const DOUBLE_TOUCH_MS = 400;

/**
 * Whether the screen has been on the page for a moment. A message that a screen opens with waits
 * for it: a live region does not announce what it already held when it came to the page.
 */
export function useSettled(ms = 100): boolean {
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(true), ms);
    return () => clearTimeout(timer);
  }, [ms]);
  return settled;
}

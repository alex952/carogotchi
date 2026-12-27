import { useEffect, useState } from 'preact/hooks';

/**
 * Whether the screen has been on the page for a moment. A message that a screen opens with waits
 * for it: a live region does not announce what it already held when it came to the page.
 */
export function useSettled(): boolean {
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(true), 100);
    return () => clearTimeout(timer);
  }, []);
  return settled;
}

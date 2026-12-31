import { useEffect, useState } from 'preact/hooks';

/** For this long, the second touch of a double one does not count where it could do harm (D-E04-34). */
export const DOUBLE_TOUCH_MS = 400;

/**
 * For a screen that takes the place of a scene whose only button was where its own are: a child who
 * goes on touching would send it away without seeing it (D-E07-30).
 */
export const AFTER_SCENE_MS = 1000;

/**
 * Whether the screen has been on the page for a moment. A message that a screen opens with waits
 * for it: a live region does not announce what it already held when it came to the page. Nor what
 * changes under a modal dialog, so the time starts again when the screen is no longer `covered`.
 */
export function useSettled(ms = 100, covered = false): boolean {
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    if (covered) return;
    const timer = setTimeout(() => setSettled(true), ms);
    return () => {
      clearTimeout(timer);
      setSettled(false);
    };
  }, [ms, covered]);
  return settled && !covered;
}

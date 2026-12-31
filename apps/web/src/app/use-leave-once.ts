import { useLayoutEffect, useRef } from 'preact/hooks';
import { holdTabs } from './tab-hold';

/**
 * For a screen that is seen once, such as a prize. Returns what leaves it, which works only once: the
 * browser moves later, and a second step back would leave the app. Esc leaves by `close`. While
 * `held`, nothing does.
 */
export function useLeaveOnce(close: () => void, held = false): (to: () => void) => void {
  const gone = useRef(false);
  const leave = (to: () => void) => {
    if (held || gone.current) return;
    gone.current = true;
    to();
  };
  const latest = useRef(() => {});
  latest.current = () => leave(close);
  // Before the screen is painted, so that Esc works from the start (R352).
  useLayoutEffect(() => {
    const onEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.repeat) latest.current();
    };
    window.addEventListener('keydown', onEscape);
    return () => window.removeEventListener('keydown', onEscape);
  }, []);
  // Whatever closes it, the bar that comes back is under what was just touched.
  useLayoutEffect(() => () => holdTabs(), []);
  return leave;
}

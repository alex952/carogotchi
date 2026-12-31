import { useLayoutEffect, useRef } from 'preact/hooks';
import { useLeaveOnce } from './use-leave-once';
import { DOUBLE_TOUCH_MS, useSettled } from './use-settled';

/**
 * For a screen that comes between two others, such as «¡Cita!», with its buttons where a child was
 * touching: while `settling`, for `holdMs`, none takes a touch. `main` is the button that has the focus as
 * it opens. `leave` and `close` are those of `useLeaveOnce`.
 */
export function useInterlude(close: () => void, holdMs = DOUBLE_TOUCH_MS) {
  const main = useRef<HTMLButtonElement>(null);
  const settling = !useSettled(holdMs);
  const leave = useLeaveOnce(close);
  // Without scrolling: it opens with its title in view. After the focus that `Screen` takes.
  useLayoutEffect(() => main.current?.focus({ preventScroll: true }), []);
  return { main, settling, leave };
}

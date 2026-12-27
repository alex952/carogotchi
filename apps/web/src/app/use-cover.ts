import { useLayoutEffect, useRef } from 'preact/hooks';

/** While something covers the screen, back closes it with `close` before it leaves the screen. */
export function useCover(
  covered: boolean,
  close: () => void,
  onCover: (close: (() => void) | undefined) => void,
): void {
  const latest = useRef(close);
  latest.current = close;
  useLayoutEffect(() => {
    if (!covered) return;
    onCover(() => latest.current());
    return () => onCover(undefined);
  }, [covered, onCover]);
}

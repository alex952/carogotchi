import { useLayoutEffect, useRef } from 'preact/hooks';

/** Says how to close what covers the screen, and how many things are over it, one on another. */
export type OnCover = (close: (() => void) | undefined, layers?: number) => void;

/**
 * While something covers the screen, back closes it with `close` before it leaves the screen. With
 * `layers`, `close` closes only the one on top.
 */
export function useCover(covered: boolean, close: () => void, onCover: OnCover, layers = 1): void {
  const latest = useRef(close);
  latest.current = close;
  useLayoutEffect(() => {
    if (covered) return () => onCover(undefined);
  }, [covered, onCover]);
  useLayoutEffect(() => {
    if (covered) onCover(() => latest.current(), layers);
  }, [covered, onCover, layers]);
}

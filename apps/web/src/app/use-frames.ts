import { useEffect, useRef, useState } from 'preact/hooks';

/**
 * Plays `frames` once, from when they are there, and returns the one to show. `onEnd` runs when the
 * time of the last one is over, and that one stays.
 */
export function useFrames<Frame extends { readonly ms: number }>(
  frames: readonly Frame[] | undefined,
  onEnd?: () => void,
): Frame | undefined {
  const [index, setIndex] = useState(0);
  const latest = useRef(onEnd);
  latest.current = onEnd;
  useEffect(() => {
    if (!frames) return;
    const timer = setTimeout(() => {
      if (index + 1 < frames.length) setIndex(index + 1);
      else latest.current?.();
    }, frames[index]?.ms);
    return () => clearTimeout(timer);
  }, [frames, index]);
  return frames?.[index];
}

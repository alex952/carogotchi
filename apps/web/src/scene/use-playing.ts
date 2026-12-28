import { useEffect, useMemo, useState } from 'preact/hooks';
import { asksLessMotion } from '../app/less-motion';
import { type Playing, type Step, TIMELINES } from './look';

/** Something being played. A new object plays it from the start. */
export interface Played {
  readonly action: Playing;
  readonly onEnd: () => void;
}

/** What `action` would play now. Without steps there is nothing to play and nothing would end. */
export const stepsOf = (action: Playing): readonly Step[] =>
  TIMELINES[action][asksLessMotion() ? 'less' : 'motion'];

/** The step to paint. Whether it moves is chosen when it starts, and each step has its own timer. */
export function usePlaying(playing: Played | undefined): Step | undefined {
  const steps = useMemo(() => playing && stepsOf(playing.action), [playing]);
  const [reached, setReached] = useState<{ readonly playing: Played; readonly index: number }>();
  // What was reached in another playing does not count, not even in the render that brings this one.
  const index = reached && reached.playing === playing ? reached.index : 0;

  useEffect(() => {
    if (!playing || !steps?.length) return;
    const timer = setTimeout(() => {
      if (index + 1 < steps.length) setReached({ playing, index: index + 1 });
      else playing.onEnd();
    }, steps[index]?.ms);
    return () => clearTimeout(timer);
  }, [playing, steps, index]);

  return steps?.[index];
}

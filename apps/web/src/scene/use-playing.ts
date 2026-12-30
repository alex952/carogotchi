import { useEffect, useMemo, useState } from 'preact/hooks';
import { asksLessMotion } from '../app/less-motion';
import { type Playing, type Step, TIMELINES } from './look';
import { whenSettled } from './sheets';

/** Something being played. A new object plays it from the start. */
export interface Played {
  readonly action: Playing;
  readonly onEnd: () => void;
}

/** How long a new stage waits for its sheet, once it is due. */
const SHEET_MS = 2000;

/** What `action` would play now. Without steps there is nothing to play and nothing would end. */
export const stepsOf = (action: Playing): readonly Step[] =>
  TIMELINES[action][asksLessMotion() ? 'less' : 'motion'];

/** What a screen gives its `PetScene` to play. */
export function usePlayed() {
  const [playing, setPlaying] = useState<Played>();
  /** Takes the place of what is played, also when there is nothing to play. */
  const play = (action: Playing) => {
    const next: Played = {
      action,
      onEnd: () => setPlaying((now) => (now === next ? undefined : now)),
    };
    setPlaying(stepsOf(action).length ? next : undefined);
  };
  return { playing, play, stopPlaying: () => setPlaying(undefined) };
}

/**
 * The step to paint. Whether it moves is chosen when it starts, and each step has its own timer.
 * `sheet` is that of the stage that a birth or a growth ends in: the step before the first one that
 * shows it goes on until the sheet has loaded or failed, so that the new stage is not an empty scene.
 */
export function usePlaying(playing: Played | undefined, sheet?: string): Step | undefined {
  const steps = useMemo(() => playing && stepsOf(playing.action), [playing]);
  const [reached, setReached] = useState<{ readonly playing: Played; readonly index: number }>();
  // What was reached in another playing does not count, not even in the render that brings this one.
  const index = reached && reached.playing === playing ? reached.index : 0;

  useEffect(() => {
    if (!playing || !steps?.length) return;
    const next = () => {
      if (index + 1 < steps.length) setReached({ playing, index: index + 1 });
      else playing.onEnd();
    };
    // Only a birth and a growth have steps with a stage of their own, which is the old one.
    const reveals = !!steps[index]?.stage && !steps[index + 1]?.stage;
    let stopWaiting = () => {};
    const timer = setTimeout(() => {
      if (reveals && sheet) stopWaiting = whenSettled(sheet, SHEET_MS, next);
      else next();
    }, steps[index]?.ms);
    return () => {
      clearTimeout(timer);
      stopWaiting();
    };
  }, [playing, steps, index]);

  return steps?.[index];
}

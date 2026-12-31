import { useCallback, useLayoutEffect, useRef, useState } from 'preact/hooks';

/** The entry of the browser history holds this and nothing else: no name, code or PIN. */
const depthHere = (): number => {
  const depth: unknown = history.state?.depth;
  return typeof depth === 'number' ? depth : 0;
};

interface StepRules<Step> {
  /** Something is on its way: nothing moves, and what covers the step stays. */
  readonly isHeld: () => boolean;
  /** Decides on what the person does with the browser; a refused move is undone. */
  readonly mayMove: (from: Step, to: Step) => boolean;
  /** The step holds something that must not outlive it: going back past it forgets it. */
  readonly isSecret: (step: Step) => boolean;
  /** Before `next` takes the place of what is on the screen, which is still scrolled as it was. */
  readonly onShow?: (next: Step) => void;
}

/**
 * Makes each step an entry of the browser history, so that back and forward move one step. What a
 * step shows lives in memory only, so a page that loads again has to call `reset`: it can be on a
 * deeper entry, whose steps are lost.
 */
export function useSteps<Step extends { readonly name: string }>(
  first: Step,
  rules: StepRules<Step>,
) {
  const [step, setStep] = useState(first);
  const steps = useRef([first]);
  const depth = useRef(0);
  const latest = useRef(rules);
  latest.current = rules;

  /** Closes what covers the step, such as a question. */
  const closeCover = useRef<(() => void) | undefined>(undefined);
  /** The entries of its own that the cover has, deeper than the step. */
  const coverEntries = useRef(0);

  // The browser moves later than it is asked to, so our own moves wait for each other.
  const moves = useRef(Promise.resolve());
  const trip = useRef<{ readonly to: number; readonly arrived: () => void } | undefined>(undefined);

  const travel = useCallback((to: number) => {
    const go = () =>
      new Promise<void>((arrived) => {
        if (depthHere() === to) return arrived();
        trip.current = { to, arrived };
        history.go(to - depthHere());
      });
    moves.current = moves.current.then(go);
  }, []);

  // The browser would put each entry back where it was scrolled to, after we show its step.
  useLayoutEffect(() => {
    history.scrollRestoration = 'manual';
  }, []);

  // Like any page that opens, a step starts at its top and not where the one before was scrolled to.
  // This comes before the step renders, so that its message can still bring itself into view. Only
  // Clan, after a visit, and the Muro go back to where they were (D-E06-27, R296): they do so once they
  // have rendered.
  const show = useCallback((next: Step) => {
    latest.current.onShow?.(next);
    window.scrollTo(0, 0);
    setStep(next);
  }, []);

  useLayoutEffect(() => {
    const move = () => {
      const to = depthHere();
      if (trip.current) {
        // The person can press back again before our move ends.
        if (to !== trip.current.to) return history.go(trip.current.to - to);
        trip.current.arrived();
        trip.current = undefined;
        return;
      }
      const here = depth.current + coverEntries.current;
      if (to === here) return;
      if (latest.current.isHeld()) return travel(here);
      if (closeCover.current) {
        // With an entry of its own the browser has already gone back; without it, nothing moves.
        if (!coverEntries.current) travel(here);
        // An entry of what has closed is still ahead.
        else if (to > here) return travel(here);
        else {
          coverEntries.current -= 1;
          if (to !== here - 1) travel(here - 1);
        }
        return closeCover.current();
      }
      const from = steps.current[depth.current];
      const next = steps.current[to];
      if (from === undefined || next === undefined || !latest.current.mayMove(from, next)) {
        return travel(here);
      }
      const secret = steps.current.findIndex(
        (later, index) => index > to && latest.current.isSecret(later),
      );
      if (secret >= 0) steps.current = steps.current.slice(0, secret);
      depth.current = to;
      show(next);
    };
    window.addEventListener('popstate', move);
    return () => window.removeEventListener('popstate', move);
  }, [travel, show]);

  /** The only step there is: back leaves the page. */
  const reset = useCallback(
    (next: Step) => {
      steps.current = [next];
      depth.current = 0;
      coverEntries.current = 0;
      travel(0);
      show(next);
    },
    [travel, show],
  );

  const push = useCallback(
    (next: Step) => {
      depth.current += 1;
      const entry = { depth: depth.current };
      steps.current = [...steps.current.slice(0, depth.current), next];
      moves.current = moves.current.then(() => history.pushState(entry, ''));
      show(next);
    },
    [show],
  );

  /** Takes the place of the current step. */
  const replace = useCallback(
    (next: Step) => {
      steps.current = [...steps.current.slice(0, depth.current), next];
      show(next);
    },
    [show],
  );

  /** Back to the last step of that name, which `next` replaces. The ones after it are gone. */
  const rewind = useCallback(
    (next: Step) => {
      const upToHere = steps.current.slice(0, depth.current + 1);
      const to = upToHere.findLastIndex(({ name }) => name === next.name);
      if (to < 0) return;
      steps.current = [...upToHere.slice(0, to), next];
      depth.current = to;
      travel(to);
      show(next);
    },
    [travel, show],
  );

  /** Changes what every step holds, without moving. */
  const revise = useCallback((change: (step: Step) => Step) => {
    steps.current = steps.current.map(change);
    setStep((now) => change(now));
  }, []);

  /** The steps that lead here, this one included. */
  const trail = useCallback((): readonly Step[] => steps.current.slice(0, depth.current + 1), []);

  /**
   * Says how to close what covers the step, or that nothing does any more. Back closes it before it
   * moves. On the first step back would leave the page, so there the cover gets an entry to go back
   * from, and one more for each thing over it (`layers`). Each is added by the touch that opens it:
   * a browser skips on the way back an entry that the page added by itself.
   */
  const cover = useCallback(
    (close: (() => void) | undefined, layers = 1) => {
      closeCover.current = close;
      const has = coverEntries.current;
      const wants = close ? layers : 0;
      if (wants > has && depth.current === 0) {
        coverEntries.current = wants;
        moves.current = moves.current.then(() => {
          for (let entry = has + 1; entry <= wants; entry += 1) {
            history.pushState({ depth: entry }, '');
          }
        });
      } else if (wants < has) {
        coverEntries.current = wants;
        travel(depth.current + wants);
      }
    },
    [travel],
  );

  /** The same as the back of the browser. */
  const back = useCallback(() => {
    moves.current.then(() => history.back());
  }, []);

  return { step, push, replace, reset, rewind, revise, trail, cover, back };
}

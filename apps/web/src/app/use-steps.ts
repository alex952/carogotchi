import { useCallback, useLayoutEffect, useRef, useState } from 'preact/hooks';

/** The entry of the browser history holds this and nothing else: no name, code or PIN. */
const depthHere = (): number => {
  const depth: unknown = history.state?.depth;
  return typeof depth === 'number' ? depth : 0;
};

/**
 * Makes each step an entry of the browser history, so that back and forward move one step. What a
 * step shows lives in memory only, so a page that loads again has to call `reset`: it can be on a
 * deeper entry, whose steps are lost.
 * `mayMove` decides on what the person does with the browser; a refused move is undone.
 */
export function useSteps<Step extends { readonly name: string }>(
  first: Step,
  mayMove: (from: Step, to: Step) => boolean,
) {
  const [step, setStep] = useState(first);
  const steps = useRef([first]);
  const depth = useRef(0);
  const allowed = useRef(mayMove);
  allowed.current = mayMove;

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
  // This comes before the step renders, so that its message can still bring itself into view.
  const show = useCallback((next: Step) => {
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
      if (to === depth.current) return;
      const from = steps.current[depth.current];
      const next = steps.current[to];
      if (from === undefined || next === undefined || !allowed.current(from, next)) {
        return travel(depth.current);
      }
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

  /** The same as the back of the browser. */
  const back = useCallback(() => {
    moves.current.then(() => history.back());
  }, []);

  return { step, push, replace, reset, rewind, revise, trail, back };
}

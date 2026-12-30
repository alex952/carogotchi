import type { DateResponse } from '@caromagotchi/contracts/interactions';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { Button } from '../../app/button';
import { asksLessMotion } from '../../app/less-motion';
import { Screen } from '../../app/screen';
import { useLeaveOnce } from '../../app/use-leave-once';
import { DOUBLE_TOUCH_MS, useSettled } from '../../app/use-settled';
import { DateScene } from '../../scene/date-scene';
import { closerText, dateHeard, leveledUpText } from './date-text';
import { HeartMeter, heartsText } from './hearts';

/** Between a heart that fills and the next one: never more than three a second. */
const HEART_MS = 400;

interface DateScreenProps {
  readonly date: Pick<DateResponse, 'own' | 'carogotchi' | 'friendship'>;
  /** «¡Vale!», Esc: the same as the back of the browser. */
  readonly onClose: () => void;
}

/** «¡Cita!», once the server has confirmed it. It does not close by itself. */
export function DateScreen({ date, onClose }: DateScreenProps) {
  const { own, carogotchi: visited, friendship } = date;
  const { level, leveledUp } = friendship;
  /** Chosen as it opens, as what is played in a scene. */
  const [isStill] = useState(asksLessMotion);
  const [full, setFull] = useState(isStill ? level : 0);
  useEffect(() => {
    if (full >= level) return;
    const timer = setTimeout(() => setFull(full + 1), HEART_MS);
    return () => clearTimeout(timer);
  }, [full, level]);

  const okay = useRef<HTMLButtonElement>(null);
  /** It comes where a child was touching (D-E07-14). */
  const settling = !useSettled(DOUBLE_TOUCH_MS);
  const canBeHeard = useSettled();
  const leave = useLeaveOnce(onClose);
  // Without scrolling: it opens with its title in view. After the focus that `Screen` takes.
  useLayoutEffect(() => okay.current?.focus({ preventScroll: true }), []);

  const names = [own.name ?? '', visited.name ?? ''] as const;
  return (
    <Screen title="¡Cita!">
      <DateScene own={own} visited={visited} />
      <div class="card date-hearts">
        <HeartMeter level={level} full={full} />
        {isStill && (
          <span class="date-level" aria-hidden="true">
            {heartsText(level)}
          </span>
        )}
      </div>
      <p class="hint">{closerText(...names)}</p>
      {leveledUp && <p class="title hint">{leveledUpText(level)}</p>}
      <div class="stack prize-end">
        <Button
          variant="primary"
          control={okay}
          worksOffline
          settling={settling}
          onClick={() => leave(onClose)}
        >
          ¡Vale!
        </Button>
      </div>
      <p class="visually-hidden" role="status">
        {canBeHeard && dateHeard(...names, level, leveledUp)}
      </p>
    </Screen>
  );
}

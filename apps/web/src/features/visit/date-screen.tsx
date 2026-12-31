import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { BackRow, Button } from '../../app/button';
import { asksLessMotion } from '../../app/less-motion';
import { Screen } from '../../app/screen';
import { useLeaveOnce } from '../../app/use-leave-once';
import { AFTER_SCENE_MS, DOUBLE_TOUCH_MS, useSettled } from '../../app/use-settled';
import { type Dated, DateScene } from '../../scene/date-scene';
import { closerText, dateHeard, leveledUpText } from './date-text';
import { HeartMeter, heartsText } from './hearts';

/** Between a heart that fills and the next one: never more than three a second. */
const HEART_MS = 400;

interface DateScreenProps {
  /** On the left. */
  readonly own: Dated;
  /** On the right. */
  readonly other: Dated;
  /** The hearts that the date left. */
  readonly level: number;
  /** It has filled a heart, for whoever had it. */
  readonly leveledUp?: boolean;
  /** «¡Vale!», Esc: the same as the back of the browser. With `told`, only its button, «Seguir». */
  readonly onClose: () => void;
  /** One of those of «Mientras no estabas» (R354). */
  readonly told?: {
    /** «Atrás», Esc: the same as the back of the browser. */
    readonly onBack: () => void;
    /** «Saltar». */
    readonly onSkip: () => void;
  };
}

/** «¡Cita!», once the server has confirmed it. It does not close by itself. */
export function DateScreen({
  own,
  other,
  level,
  leveledUp = false,
  onClose,
  told,
}: DateScreenProps) {
  /** Chosen as it opens, as what is played in a scene. */
  const [isStill] = useState(asksLessMotion);
  const [full, setFull] = useState(isStill ? level : 0);
  useEffect(() => {
    if (full >= level) return;
    const timer = setTimeout(() => setFull(full + 1), HEART_MS);
    return () => clearTimeout(timer);
  }, [full, level]);

  const main = useRef<HTMLButtonElement>(null);
  /**
   * It comes where a child was touching (D-E07-14). With `told`, «Saltar» is where «Ver huevo» was: a slow
   * second touch would leave out every date (D-E08-50).
   */
  const settling = !useSettled(told ? AFTER_SCENE_MS : DOUBLE_TOUCH_MS);
  const canBeHeard = useSettled();
  const leave = useLeaveOnce(told?.onBack ?? onClose);
  // Without scrolling: it opens with its title in view. After the focus that `Screen` takes.
  useLayoutEffect(() => main.current?.focus({ preventScroll: true }), []);

  const names = [own.name ?? '', other.name ?? ''] as const;
  return (
    <Screen
      title="¡Cita!"
      settling={settling}
      before={told && <BackRow settling={settling} onClick={() => leave(told.onBack)} />}
    >
      <DateScene own={own} visited={other} />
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
          control={main}
          worksOffline
          settling={settling}
          onClick={() => leave(onClose)}
        >
          {told ? 'Seguir' : '¡Vale!'}
        </Button>
        {told && (
          <Button worksOffline settling={settling} onClick={() => leave(told.onSkip)}>
            Saltar
          </Button>
        )}
      </div>
      <p class="visually-hidden" role="status">
        {canBeHeard && dateHeard(...names, level, leveledUp)}
      </p>
    </Screen>
  );
}

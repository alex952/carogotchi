import type { WhileAwayResponse } from '@caromagotchi/contracts/wall';
import { useState } from 'preact/hooks';
import type { OnCover } from '../../app/use-cover';
import { AFTER_SCENE_MS, DOUBLE_TOUCH_MS } from '../../app/use-settled';
import { DateScreen } from '../visit/date-screen';
import { FriendEggScreen } from './friend-egg-screen';
import { SummaryScreen } from './summary-screen';
import { stepsOf } from './while-away';

export interface WhileAwayScreenProps {
  /** With something to tell. */
  readonly answer: WhileAwayResponse;
  /** It has been read again. */
  readonly onRead: (answer: WhileAwayResponse) => void;
  /** «Atrás», Esc: to Casa, without marking anything. The same as the back of the browser. */
  readonly onBack: () => void;
  /** «¡Vale!»: the server has marked it as seen. */
  readonly onSeen: () => void;
  /** «Ver todo en el Muro». */
  readonly onWall: () => void;
  /** Whether «¡Vale!» waits for its answer: leaving has to wait too. */
  readonly onHold: (held: boolean) => void;
  /** What back closes before it leaves: the sheet of the Emotes. */
  readonly onCover: OnCover;
  /** The session in this browser is now of another profile. */
  readonly onSomebodyElse: () => void;
  /** The session is over. */
  readonly onClosed: (error: unknown) => void;
}

/** «Mientras no estabas»: the eggs, the dates and the summary, one screen at a time and only forward. */
export function WhileAwayScreen(props: WhileAwayScreenProps) {
  const { answer, onBack } = props;
  const [steps] = useState(() => stepsOf(answer));
  const [at, setAt] = useState(0);
  const goTo = (next: number) => {
    // Each one opens at its top, as any step.
    window.scrollTo(0, 0);
    setAt(next);
  };
  const next = () => goTo(at + 1);

  const step = steps[at];
  switch (step?.name) {
    case 'egg':
      return <FriendEggScreen key={at} egg={step.egg} onNext={next} onBack={onBack} />;
    case 'date': {
      const { own, other, level } = step.date;
      return (
        <DateScreen
          key={at}
          own={own}
          other={other}
          level={level}
          onClose={next}
          told={{ onBack, onSkip: () => goTo(steps.length - 1) }}
        />
      );
    }
    default:
      // After another step «¡Vale!» is where «Saltar» was: a slow second touch would mark it all (D-E08-55).
      return <SummaryScreen {...props} holdMs={at > 0 ? AFTER_SCENE_MS : DOUBLE_TOUCH_MS} />;
  }
}

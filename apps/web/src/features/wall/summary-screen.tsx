import type { EmoteId, EmoteResponse } from '@caromagotchi/contracts/interactions';
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { isApiError } from '../../app/api-client';
import { BackRow, Button } from '../../app/button';
import { FailureToast, Notice, Toast } from '../../app/notice';
import { Screen } from '../../app/screen';
import { holdTabs } from '../../app/tab-hold';
import type { Message } from '../../app/toast-queue';
import { givenUp, useAction } from '../../app/use-action';
import { useAlive } from '../../app/use-alive';
import { useCover } from '../../app/use-cover';
import { useHold } from '../../app/use-hold';
import { useLeaveOnce } from '../../app/use-leave-once';
import { useOwnRead } from '../../app/use-own-read';
import { HAS_CHANGED } from '../home/changed-text';
import { EmoteSheet } from '../visit/emote-sheet';
import { COME_BACK_TOMORROW } from '../visit/help-text';
import { leftOf } from '../visit/limits';
import { sendEmote } from '../visit/visit-api';
import { HowTheyAre } from './how-they-are';
import { PersonItem } from './person-item';
import { hasNews } from './while-away';
import { markSeen, refreshWhileAway } from './while-away-api';
import type { WhileAwayScreenProps } from './while-away-screen';

/** What is said, and in the row of whom. */
interface Said {
  readonly personId: string;
  readonly message: Message;
}

/** Whose «Responder» it is, and to which Carogotchi it sends. */
interface Reply {
  readonly personId: string;
  readonly to: string;
  readonly button: HTMLButtonElement;
}

interface SummaryScreenProps extends WhileAwayScreenProps {
  /** How long it takes no touch as it opens. */
  readonly holdMs: number;
}

/** The last screen of «Mientras no estabas»: who did what, how one's own are now, and «¡Vale!». */
export function SummaryScreen({
  answer: first,
  holdMs,
  onRead,
  onBack,
  onSeen,
  onWall,
  onHold,
  onCover,
  onSomebodyElse,
  onClosed,
}: SummaryScreenProps) {
  const { memberId, upToSeq } = first;
  /** As last read. «¡Vale!» still marks up to what the screens have shown (D-E08-33). */
  const [shown, setShown] = useState(first);
  const { people, more, carogotchis, emotes } = shown;

  const [said, setSaid] = useState<Said>();
  /** The one whose sheet is open. */
  const [choosing, setChoosing] = useState<Reply>();
  /** The one that was sent last. */
  const [sent, setSent] = useState<Reply>();
  const replying = useAction({ givesUp: true });
  const marking = useAction({ givesUp: true });
  /** One thing at a time (D-E08-37). */
  const isBusy = replying.busy || marking.busy;

  const alive = useAlive();
  const read = useOwnRead({ memberId, onSomebodyElse, onClosed });
  useHold(marking.busy, onHold);
  const closeSheet = () => setChoosing(undefined);
  useCover(!!choosing, closeSheet, onCover);
  // With the sheet open, Esc is for the sheet.
  const leave = useLeaveOnce(onBack, marking.busy || !!choosing);
  /** For an answer that comes in a later render than that of its touch. */
  const latestLeave = useRef(leave);
  latestLeave.current = leave;

  const content = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    // It opens under the finger. After the focus that `Screen` takes, and after what the screen before
    // holds as it goes away.
    holdTabs(holdMs);
    content.current?.closest('main')?.querySelector('h1')?.focus({ preventScroll: true });
  }, []);

  /** What was said, and what was on offer, go away with the next thing that is done. */
  const forgetSaid = () => {
    setSaid(undefined);
    replying.dismiss();
    marking.dismiss();
  };

  /**
   * False if there is nothing left to tell, and Casa opens. If it fails, all stays as it was. `tell`
   * says why, in the same render as the new rows: a «Responder» that goes leaves the focus to those
   * words, which have to be there by then (R369).
   */
  const readAgain = async (signal: AbortSignal, tell: () => void): Promise<boolean> => {
    let isOver = false;
    let isTold = false;
    const reading = read(refreshWhileAway, (fresh) => {
      if (signal.aborted) return;
      onRead(fresh);
      isOver = !hasNews(fresh);
      if (isOver) return;
      setShown(fresh);
      tell();
      isTold = true;
    });
    await Promise.race([reading.catch(() => {}), givenUp(signal)]);
    if (!isOver && !isTold && alive.current) tell();
    return !isOver;
  };

  const open = (one: Reply) => {
    if (isBusy) return;
    if (leftOf(emotes) === 0) {
      forgetSaid();
      return setSaid({ personId: one.personId, message: { text: COME_BACK_TOMORROW } });
    }
    // A «Reintentar» on offer stays until something is chosen, as in a visit.
    setSaid(undefined);
    marking.dismiss();
    setChoosing(one);
  };

  const send = (chosen: Reply, emoteId: EmoteId) => {
    // The sheet closes with the touch, and its second one could fall on what is under it.
    holdTabs();
    closeSheet();
    const { personId, to } = chosen;
    const request = { commandId: crypto.randomUUID(), memberId, emoteId };
    setSent(chosen);
    // «Reintentar» runs the same closure, so it sends the same request and never spends two uses.
    replying.run(async (signal) => {
      setSaid(undefined);
      const say = (message: Message) => setSaid({ personId, message });
      let answer: EmoteResponse;
      try {
        answer = await sendEmote(to, request);
      } catch (error) {
        if (signal.aborted) return;
        if (isApiError(error, 'unauthenticated')) return onClosed(error);
        if (isApiError(error, 'forbidden')) return onSomebodyElse();
        if (isApiError(error, 'daily_limit_reached')) {
          setShown((now) => ({ ...now, emotes: { ...now.emotes, used: now.emotes.max } }));
          return say({ text: COME_BACK_TOMORROW });
        }
        if (!isApiError(error, 'not_found', 'validation_failed', 'state_changed')) throw error;
        const isStill = await readAgain(signal, () => say({ text: HAS_CHANGED }));
        if (!alive.current) return;
        // What it is about may have moved under the finger.
        holdTabs();
        // The server has refused: there is nothing to try again.
        if (signal.aborted) replying.dismiss();
        if (!isStill) latestLeave.current(onBack);
        return;
      }
      if (signal.aborted) return;
      const { emote } = answer.interactions;
      setShown((now) => ({ ...now, emotes: emote }));
      say({ text: 'Emote enviado', done: true });
    });
  };

  const retry = () => {
    // «Reintentar» goes away: the focus stays with what it sends.
    sent?.button.focus();
    replying.retry();
  };

  const mark = () => {
    if (isBusy) return;
    forgetSaid();
    marking.run(async (signal) => {
      try {
        await markSeen({ memberId, upToSeq }, signal);
      } catch (error) {
        if (signal.aborted) return;
        if (isApiError(error, 'unauthenticated')) return onClosed(error);
        if (isApiError(error, 'forbidden')) return onSomebodyElse();
        throw error;
      }
      if (!signal.aborted) onSeen();
    });
  };

  /** Its row has gone with what was read again: it is said at the end. */
  const isRowGone = !!said && !people.some(({ member }) => member.id === said.personId);

  return (
    <>
      <Screen
        title="Mientras no estabas"
        focusableTitle
        holdsWithTabs
        before={<BackRow disabled={marking.busy} onClick={() => leave(onBack)} />}
      >
        <div ref={content} class="stack">
          {people.length > 0 && (
            <ul class="list">
              {people.map((person) => {
                const { id } = person.member;
                const isLast = sent?.personId === id;
                return (
                  <PersonItem
                    key={id}
                    person={person}
                    emotes={emotes}
                    sending={isLast && replying.busy}
                    message={said?.personId === id ? said.message : undefined}
                    onReply={(to, button) => open({ personId: id, to, button })}
                    failure={
                      isLast && replying.failed ? { error: replying.error, retry } : undefined
                    }
                  />
                );
              })}
            </ul>
          )}
          {more && (
            <Button
              onClick={() => {
                if (!isBusy) leave(onWall);
              }}
            >
              Ver todo en el Muro
            </Button>
          )}
          {carogotchis.length > 0 && <HowTheyAre pets={carogotchis} />}
        </div>
        <div class="stack prize-end">
          <Notice
            compact
            withButton
            reveal={marking.failed ? 'failed' : isRowGone && said.message.text}
          >
            {marking.failed ? (
              <FailureToast error={marking.error} />
            ) : (
              isRowGone && <Toast message={said.message} />
            )}
          </Notice>
          <Button variant="primary" pressed={marking.busy} onClick={mark}>
            ¡Vale!
          </Button>
        </div>
      </Screen>
      {choosing && (
        <EmoteSheet
          opener={choosing.button}
          onSend={(emoteId) => send(choosing, emoteId)}
          onClose={closeSheet}
        />
      )}
    </>
  );
}

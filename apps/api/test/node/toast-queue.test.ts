/** The messages of Casa, one at a time: «One queue of messages in Casa» of CONTRACTS-4.1.md. */
import { describe, expect, it } from 'vitest';
import {
  type Message,
  NOTHING_TO_SAY,
  next,
  passes,
  say,
  shown,
  TOAST_MS,
  type ToastQueue,
  win,
} from '../../../web/src/app/toast-queue.ts';

const RESULT: Message = { text: 'Ha comido' };
const REASON: Message = { text: 'No tiene hambre' };
const [ONE, TWO, THREE] = ['una', 'dos', 'tres'].map((text) => ({ text, done: true })) as [
  Message,
  Message,
  Message,
];

/** Everything that is told, in order, until nothing goes away by itself. */
function told(start: ToastQueue): string[] {
  const texts: string[] = [];
  let queue = start;
  while (passes(queue)) {
    texts.push(shown(queue)?.text ?? '(nothing)');
    queue = next(queue);
    if (texts.length > 20) throw new Error('it never ends');
  }
  const left = shown(queue);
  return left ? [...texts, `${left.text} (stays)`] : texts;
}

describe('the queue of messages', () => {
  it('E04-REQ-24: each one is seen for 3 s', () => {
    expect(TOAST_MS).toBe(3000);
  });

  it('E04-REQ-24: with nothing to say, nothing is shown nor goes away', () => {
    expect(shown(NOTHING_TO_SAY)).toBeUndefined();
    expect(passes(NOTHING_TO_SAY)).toBe(false);
    expect(shown(next(NOTHING_TO_SAY))).toBeUndefined();
  });

  it('E04-REQ-24: a result without wins behind it stays, as before E04', () => {
    const queue = say(NOTHING_TO_SAY, RESULT);

    expect(shown(queue)).toEqual(RESULT);
    expect(passes(queue)).toBe(false);
  });

  it('E04-REQ-24: the result first, and then each win in its order, also the last one goes away', () => {
    const queue = win(say(NOTHING_TO_SAY, RESULT), [ONE, TWO]);

    expect(shown(queue)).toEqual(RESULT);
    expect(passes(queue)).toBe(true);
    expect(told(queue)).toEqual(['Ha comido', 'una', 'dos']);
  });

  it('E04-REQ-24: the order of the calls does not matter: what is said goes before the wins', () => {
    expect(told(say(win(NOTHING_TO_SAY, [ONE, TWO]), RESULT))).toEqual(['Ha comido', 'una', 'dos']);
  });

  it('E04-REQ-24: without a result the first win is shown at once', () => {
    const queue = win(NOTHING_TO_SAY, [ONE]);

    expect(shown(queue)).toEqual(ONE);
    expect(passes(queue)).toBe(true);
    expect(shown(next(queue))).toBeUndefined();
  });

  it('E04-REQ-24: new wins go behind those that wait', () => {
    expect(told(win(win(NOTHING_TO_SAY, [ONE, TWO]), [THREE]))).toEqual(['una', 'dos', 'tres']);
  });

  it('E04-REQ-24: no wins add nothing', () => {
    expect(told(win(say(NOTHING_TO_SAY, RESULT), []))).toEqual(['Ha comido (stays)']);
  });

  it('E04-REQ-24: a new message takes the place of the last one, and no win is lost', () => {
    const queue = say(win(say(NOTHING_TO_SAY, RESULT), [ONE]), REASON);

    expect(told(queue)).toEqual(['No tiene hambre', 'una']);
  });

  it('E04-REQ-24: a win that a message interrupts is told again', () => {
    const interrupted = say(win(NOTHING_TO_SAY, [ONE, TWO]), REASON);

    expect(told(interrupted)).toEqual(['No tiene hambre', 'una', 'dos']);
  });

  it('E04-REQ-24: clearing what was said leaves the wins', () => {
    expect(told(say(win(say(NOTHING_TO_SAY, RESULT), [ONE])))).toEqual(['una']);
    expect(told(say(say(NOTHING_TO_SAY, RESULT)))).toEqual([]);
  });

  it('E04-REQ-24: two wins with the same text are two', () => {
    const queue = win(NOTHING_TO_SAY, [ONE, { ...ONE }]);

    expect(told(queue)).toEqual(['una', 'una']);
  });

  it('E04-REQ-24: is pure: no call changes the queue that it is given', () => {
    const wins = Object.freeze([ONE, TWO]);
    const queue: ToastQueue = Object.freeze({ said: RESULT, wins });

    say(queue, REASON);
    say(queue);
    win(queue, [THREE]);
    next(queue);

    expect(queue).toEqual({ said: RESULT, wins: [ONE, TWO] });
    expect(NOTHING_TO_SAY).toEqual({ wins: [] });
  });
});

import { describe, expect, it } from 'vitest';
import { advance, type CareState, rebase } from '../src/care';
import { at, baby, care, deepFreeze, egg, L, musguin, stats, statsOf } from './support/fixtures';

const DELTA = 864_000_000;
const run = (state: CareState, now: number) => advance(state, now, musguin, care);

describe('rebase (E02-REQ-21)', () => {
  it('moves the three instants and nothing else', () => {
    const start = baby({ lastWarmedAt: L - 5000, wellbeing: 'sad', sadSince: L - 60_000, food: 7 });
    expect(rebase(deepFreeze(start), DELTA)).toEqual({
      ...start,
      lastUpdatedAt: L + DELTA,
      lastWarmedAt: L - 5000 + DELTA,
      sadSince: L - 60_000 + DELTA,
    });
  });

  it('leaves a null instant null', () => {
    expect(rebase(deepFreeze(egg()), DELTA)).toEqual({ ...egg(), lastUpdatedAt: L + DELTA });
  });

  it('moves an instant of 0 like any other: only null is no instant', () => {
    const start = baby({ lastWarmedAt: 0, wellbeing: 'sad', sadSince: 0, food: 7 });
    expect(rebase(start, DELTA)).toMatchObject({ lastWarmedAt: DELTA, sadSince: DELTA });
  });

  it('F: retiring at L + 90 s and coming back 10 days later decays as if no time had passed', () => {
    const retired = run(baby(), at(0, 90_000)).state;
    expect(statsOf(retired)).toEqual(stats(7197, 7198, 7197, 7198));
    expect(retired).toMatchObject({ lastUpdatedAt: at(1), growthMinutes: 1 });

    const back = rebase(retired, DELTA);
    expect(back.lastUpdatedAt).toBe(at(1) + DELTA);

    const read = run(back, at(2) + DELTA).state;
    expect(statsOf(read)).toEqual(stats(7194, 7196, 7194, 7196));
    expect(read.growthMinutes).toBe(2);
    expect(read).toEqual(rebase(run(baby(), at(2)).state, DELTA));
  });

  it('F, variant: the time already spent sad still counts after coming back', () => {
    const start = baby({
      ...stats(1000, 7200, 7200, 7200),
      wellbeing: 'sad',
      sadSince: at(-600),
    });
    const retired = run(start, at(0, 90_000)).state;
    expect(statsOf(retired)).toEqual(stats(997, 7198, 7197, 7198));

    const back = rebase(retired, DELTA);
    expect(back.sadSince).toBe(at(-600) + DELTA);
    const read = run(back, at(2) + DELTA).state;
    expect(statsOf(read)).toEqual(stats(994, 7196, 7194, 7196));
    expect(read.sadSince).toBe(at(-600) + DELTA);

    expect(run(back, at(839) + DELTA).state.wellbeing).toBe('sad');
    const fallen = run(back, at(840) + DELTA);
    expect(fallen.state.wellbeing).toBe('sick');
    expect(fallen.transitions).toEqual([
      { type: 'carogotchi.became_sick', occurredAt: at(840) + DELTA },
    ]);
  });
});

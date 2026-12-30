/** Resting and coming home (story 5.1): the examples A to D of the design, figure by figure. */
import { describe, expect, it } from 'vitest';
import {
  advance,
  applyCare,
  availableActions,
  type CareState,
  comeHome,
  evolve,
  hatch,
  rebase,
  rest,
} from '../src/care';
import {
  adult,
  at,
  baby,
  care,
  deepFreeze,
  egg,
  L,
  MINUTE,
  musguin,
  stats,
  statsOf,
} from './support/fixtures';
import { ACTIONS } from './support/reference';

const DAY = 1440 * MINUTE;
const TEN_DAYS = 10 * DAY;
const SECONDS_30 = 30_000;

const run = (state: CareState, now: number) => advance(state, now, musguin, care);

/** The state and the transitions of one that is sent to rest. */
function rested(state: CareState, now: number) {
  const result = rest(deepFreeze(state), now, musguin, care);
  if (!result.ok) throw new Error(`it cannot rest: ${result.reason}`);
  return result;
}

function home(state: CareState, now: number): CareState {
  const result = comeHome(deepFreeze(state), now);
  if (!result.ok) throw new Error(`it cannot come home: ${result.reason}`);
  return result.state;
}

/** The adult of the examples, with 5000 in all four at `L`. */
const start = adult(stats(5000, 5000, 5000, 5000));
const AT_REST = stats(3800, 3800, 3800, 3800);
const AN_HOUR_LATER = stats(3680, 3680, 3680, 3680);

describe('A: ten days of rest (E05-REQ-21)', () => {
  it('E05-REQ-03, A1: resting at L + 600 min leaves 3800 in the four, frozen since then', () => {
    expect(rest(deepFreeze(start), at(600), musguin, care)).toEqual({
      ok: true,
      state: { ...start, ...AT_REST, lastUpdatedAt: at(600), restedAt: at(600) },
      transitions: [],
    });
  });

  it('E05-REQ-08, A2: coming home ten days later keeps the stats and moves the instant', () => {
    const { state } = rested(start, at(600));

    expect(comeHome(deepFreeze(state), at(15_000))).toEqual({
      ok: true,
      state: { ...start, ...AT_REST, lastUpdatedAt: at(15_000), restedAt: null },
    });
  });

  it('E05-REQ-10, A3: an hour later it has 3680, as if the ten days had not passed', () => {
    const back = home(rested(start, at(600)).state, at(15_000));

    const read = run(back, at(15_060));

    expect(statsOf(read.state)).toEqual(AN_HOUR_LATER);
    expect(read.transitions).toEqual([]);
    expect(read.state).toEqual(rebase(run(start, at(660)).state, TEN_DAYS));
  });
});

describe('B: with a retirement in between (E05-REQ-21, E05-REQ-24)', () => {
  const R = at(600, SECONDS_30);
  const C = R + TEN_DAYS;
  const AWAY = 4320 * MINUTE;
  const resting = () => rested(start, R).state;

  it('B1: the 30 s left over stay for later, and `restedAt` has them', () => {
    expect(resting()).toEqual({
      ...start,
      ...AT_REST,
      lastUpdatedAt: at(600),
      restedAt: R,
    });
  });

  it('E05-REQ-11, B2: coming back to the game after three days moves both instants', () => {
    expect(rebase(deepFreeze(resting()), AWAY)).toEqual({
      ...start,
      ...AT_REST,
      lastUpdatedAt: at(4920),
      restedAt: R + AWAY,
    });
  });

  it('B3: coming home adds only what is left: ten days in all, and the 30 s go on pending', () => {
    expect(home(rebase(resting(), AWAY), C)).toEqual({
      ...start,
      ...AT_REST,
      lastUpdatedAt: at(15_000),
      restedAt: null,
    });
  });

  it('E05-REQ-24, B4: an hour later it has 3680, the same as without the retirement', () => {
    const later = C + 60 * MINUTE;
    const read = run(home(rebase(resting(), AWAY), C), later);

    expect(statsOf(read.state)).toEqual(AN_HOUR_LATER);
    expect(read.state.lastUpdatedAt).toBe(at(15_060));
    expect(read).toEqual(run(home(resting(), C), later));
  });

  it('B: the 30 s before resting and 30 s at home make one minute', () => {
    const back = home(resting(), C);

    expect(statsOf(run(back, C + SECONDS_30 - 1).state)).toEqual(AT_REST);
    expect(statsOf(run(back, C + SECONDS_30).state)).toEqual(stats(3798, 3798, 3798, 3798));
  });

  it('E05-REQ-24, C: two retirements of 3 and 5 days, home 20 days later: as without them', () => {
    const back = R + 20 * DAY;
    const twice = rebase(rebase(resting(), 3 * DAY), 5 * DAY);

    expect(twice.restedAt).toBe(R + 8 * DAY);
    expect(home(twice, back)).toEqual(home(resting(), back));
    expect(home(twice, back)).toMatchObject({
      ...AT_REST,
      lastUpdatedAt: at(600) + 20 * DAY,
      restedAt: null,
    });
  });
});

describe('D: a sad one (D-E05-32)', () => {
  const sad = adult({ ...stats(1000, 7200, 7200, 7200), wellbeing: 'sad', sadSince: at(-600) });
  const R = at(0, 90_000);
  const C = R + TEN_DAYS;

  it('D: rests sad, with one minute applied', () => {
    expect(rested(sad, R)).toEqual({
      ok: true,
      state: { ...sad, ...stats(998, 7198, 7198, 7198), lastUpdatedAt: at(1), restedAt: R },
      transitions: [],
    });
  });

  it('D: comes home sad for as long as it had been, and falls sick no earlier', () => {
    const back = home(rested(sad, R).state, C);

    expect(back).toMatchObject({
      lastUpdatedAt: at(1) + TEN_DAYS,
      sadSince: at(-600) + TEN_DAYS,
      wellbeing: 'sad',
    });
    expect(statsOf(run(back, C + SECONDS_30).state)).toEqual(stats(996, 7196, 7196, 7196));
    const sickAt = at(840) + TEN_DAYS;
    expect(run(back, sickAt - 1).transitions).toEqual([]);
    expect(run(back, sickAt).transitions).toEqual([
      { type: 'carogotchi.became_sick', occurredAt: sickAt },
    ]);
  });
});

describe('resting', () => {
  it.each<[string, Partial<CareState>]>([
    ['sad', { food: 100, wellbeing: 'sad', sadSince: at(-10) }],
    ['sick', { food: 0, wellbeing: 'sick' }],
    ['asleep', { energy: 1000, wellbeing: 'sad', sadSince: at(-10), asleep: true }],
    ['asleep and sick', { food: 0, asleep: true, wellbeing: 'sick' }],
    ['with a warming long ago', { lastWarmedAt: at(-9000) }],
  ])('D-E05-32: one that is %s rests as it is and comes back the same', (_name, changes) => {
    const one = adult({ ...stats(5000, 5000, 5000, 5000), ...changes });

    const { state } = rested(one, L);

    expect(state).toEqual({ ...one, restedAt: L });
    const back = home(state, L + TEN_DAYS);
    expect(back).toEqual(rebase(one, TEN_DAYS));
  });

  it('E05-REQ-03: saves what was pending until `now`, dated when it happened', () => {
    const { state, transitions } = rested(adult(), at(5000));

    expect(transitions).toEqual([
      {
        type: 'carogotchi.became_sad',
        occurredAt: at(2880),
        stats: ['food', 'hygiene', 'happiness', 'energy'],
      },
      { type: 'carogotchi.became_sick', occurredAt: at(4320) },
    ]);
    expect(state).toEqual({ ...run(adult(), at(5000)).state, restedAt: at(5000) });
  });

  it.each([
    ['an egg', egg({ warmth: 5 })],
    ['a baby', baby()],
    ['a baby that can grow', baby({ growthMinutes: 4320 })],
  ])('E05-REQ-04: %s is not_adult', (_name, state) => {
    expect(rest(deepFreeze(state), at(10), musguin, care)).toEqual({
      ok: false,
      reason: 'not_adult',
    });
  });

  it.each([L, at(600)])('E05-REQ-04: one that already rests is `resting`, at %i', (now) => {
    expect(rest(deepFreeze(adult({ restedAt: L })), now, musguin, care)).toEqual({
      ok: false,
      reason: 'resting',
    });
  });

  it.each([
    ['an egg', egg({ restedAt: L })],
    ['a baby', baby({ restedAt: L })],
  ])('E05-REQ-04: not_adult is checked before `resting`, with %s', (_name, state) => {
    // No rule leaves this state: only the order is tested.
    expect(rest(state, at(1), musguin, care)).toEqual({ ok: false, reason: 'not_adult' });
  });
});

describe('a clock behind the saved state', () => {
  it('E05-REQ-03: resting is from `now`, and no instant of the state goes back', () => {
    const now = at(-5);

    expect(rest(deepFreeze(start), now, musguin, care)).toEqual({
      ok: true,
      state: { ...start, restedAt: now },
      transitions: [],
    });
  });

  it('E05-REQ-08: coming home then moves it by the time since `restedAt`', () => {
    const { state } = rested(start, at(-5));

    expect(run(state, at(60)).state).toEqual(state);
    expect(home(state, at(55))).toEqual({ ...start, lastUpdatedAt: at(60), restedAt: null });
  });
});

describe('coming home', () => {
  it.each([
    ['an adult', adult()],
    ['a baby', baby()],
    ['an egg', egg()],
  ])('E05-REQ-09: %s that is at home is not_resting', (_name, state) => {
    expect(comeHome(deepFreeze(state), at(100))).toEqual({ ok: false, reason: 'not_resting' });
  });

  it('E05-REQ-08: at the same instant, or with a clock behind it, moves nothing', () => {
    const resting = adult({ restedAt: at(0, 5), lastWarmedAt: L - 5 });

    for (const now of [at(0, 5), L, at(-500)]) {
      expect(home(resting, now)).toEqual({ ...resting, restedAt: null });
    }
  });

  it('E05-REQ-08: a `restedAt` of 0 is an instant like any other', () => {
    const resting = adult({ lastUpdatedAt: 0, restedAt: 0 });

    expect(home(resting, DAY)).toEqual({ ...resting, lastUpdatedAt: DAY, restedAt: null });
  });
});

describe('time while it rests (E05-REQ-05, D-E05-13)', () => {
  const resting = adult({ ...stats(1500, 1500, 1500, 1500), restedAt: at(0, SECONDS_30) });

  it.each([1, 60, 1440, 100_000_000])('does not pass for it: %i minutes later', (minutes) => {
    expect(run(deepFreeze(resting), at(minutes))).toEqual({
      state: resting,
      transitions: [],
      hatchReady: false,
      evolveReady: false,
    });
  });

  it('`advance` goes up to `restedAt` and no further', () => {
    const behind = adult({ ...stats(5000, 5000, 5000, 5000), restedAt: at(600, SECONDS_30) });

    for (const now of [at(600, SECONDS_30), at(601), at(15_000)]) {
      expect(run(behind, now).state).toEqual({ ...behind, ...AT_REST, lastUpdatedAt: at(600) });
    }
    // `now` still counts when it is the earlier of the two.
    expect(statsOf(run(behind, at(300)).state)).toEqual(stats(4400, 4400, 4400, 4400));
  });

  it('one that sleeps neither recovers energy nor wakes up', () => {
    const sleeper = adult({ energy: 7190, asleep: true, restedAt: L });

    expect(run(sleeper, at(5000)).state).toEqual(sleeper);
  });
});

describe('`rebase` with one that rests (E05-REQ-11)', () => {
  it('moves `restedAt` with the other instants', () => {
    const resting = adult({
      food: 7,
      wellbeing: 'sad',
      sadSince: at(-60),
      lastWarmedAt: at(-90),
      restedAt: at(0, 10),
    });

    expect(rebase(deepFreeze(resting), DAY)).toEqual({
      ...resting,
      sadSince: at(-60) + DAY,
      lastWarmedAt: at(-90) + DAY,
      lastUpdatedAt: L + DAY,
      restedAt: at(0, 10) + DAY,
    });
  });

  it('moves a `restedAt` of 0, and leaves null what is null', () => {
    expect(rebase(adult({ restedAt: 0 }), DAY).restedAt).toBe(DAY);
    expect(rebase(adult(), DAY).restedAt).toBeNull();
  });
});

describe('nothing can be done with one that rests (E05-REQ-06, D-E05-14)', () => {
  /** Each action would be accepted, or refused for another reason, if it did not rest. */
  const STATES: readonly [string, CareState][] = [
    ['hungry', adult(stats(3000, 3000, 3000, 3000))],
    ['full', adult()],
    ['asleep', adult({ asleep: true })],
    ['sick', adult({ food: 0, wellbeing: 'sick' })],
    ['a ready egg', egg({ warmth: 5 })],
    ['a cold egg', egg()],
    ['a ready baby', baby({ growthMinutes: 4320 })],
  ];

  it.each(STATES)('the seven actions answer `resting` before anything else: %s', (_name, one) => {
    const resting = deepFreeze({ ...one, restedAt: L });

    expect(availableActions(resting, at(100), musguin, care)).toEqual(
      Object.fromEntries(ACTIONS.map((action) => [action, 'resting'])),
    );
    for (const action of ACTIONS) {
      expect(applyCare(resting, action, { by: 'owner', now: at(100) }, musguin, care)).toEqual({
        ok: false,
        reason: 'resting',
      });
    }
  });

  it.each(STATES)('neither can it hatch nor grow, whatever else is wrong: %s', (_name, one) => {
    const resting = deepFreeze({ ...one, restedAt: L });

    expect(hatch(resting, L, musguin, care)).toEqual({ ok: false, reason: 'resting' });
    expect(evolve(resting, L, musguin, care)).toEqual({ ok: false, reason: 'resting' });
  });

  it('at home again, it can be cared for as before', () => {
    const hungry = adult(stats(3000, 3000, 3000, 3000));
    const back = home(rested(hungry, L).state, at(100));

    expect(availableActions(back, at(100), musguin, care)).toEqual(
      availableActions(hungry, L, musguin, care),
    );
  });
});

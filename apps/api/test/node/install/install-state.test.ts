/**
 * Story 9.1: whether the game can be installed from here and whether Casa says so, without a browser: the
 * pure functions of the web (CONTRACTS-9.1.md, R444, R457, R458, R461 to R463).
 */
import { afterAll, describe, expect, it } from 'vitest';
import {
  INSTALL_KEYS,
  type InstallMode,
  type InstallSignals,
  installModeOf,
  isCardDue,
  isHalfSeen,
  isLeavingHome,
  localDay,
  nextOpenDays,
  readOpenDays,
} from '../../../../web/src/features/install/install-state.ts';

const SIGNALS = ['standalone', 'installedNow', 'hasPrompt', 'isIos', 'refused'] as const;

/** «1» is yes, «0» is no and «.» is either, in the order of `SIGNALS`. Each combination fits one only. */
const MODES: readonly (readonly [RegExp, InstallMode])[] = [
  [/^1....$/, 'installed'],
  [/^01...$/, 'installed'],
  [/^001..$/, 'available'],
  [/^0001.$/, 'ios'],
  [/^00001$/, 'dismissed'],
  [/^00000$/, 'unsupported'],
];

const COMBINATIONS = Array.from({ length: 32 }, (_, number) => number.toString(2).padStart(5, '0'));

describe('the mode (R444)', () => {
  it.each(COMBINATIONS)('E09-REQ-10, E09-REQ-13, E09-REQ-15 (R444): signals %s', (bits) => {
    const wanted = MODES.filter(([pattern]) => pattern.test(bits));
    expect(wanted, 'control: one row of the table').toHaveLength(1);
    const signals = Object.fromEntries(
      SIGNALS.map((name, at) => [name, bits[at] === '1']),
    ) as unknown as InstallSignals;

    expect(installModeOf(signals)).toBe(wanted[0]?.[1]);
  });
});

describe('the date of the device (R457)', () => {
  const zone = process.env.TZ;
  afterAll(() => {
    if (zone === undefined) delete process.env.TZ;
    else process.env.TZ = zone;
  });

  // One zone ahead of UTC and one behind: whoever takes the date in UTC fails in both.
  it.each([
    ['Asia/Tokyo', '2026-12-31T14:59:59.999Z', '2026-12-31'],
    ['Asia/Tokyo', '2026-12-31T15:00:00.000Z', '2027-01-01'],
    ['America/Bogota', '2027-01-01T04:59:59.999Z', '2026-12-31'],
    ['America/Bogota', '2027-01-01T05:00:00.000Z', '2027-01-01'],
    ['Asia/Tokyo', '2027-01-04T03:00:00.000Z', '2027-01-04'],
    // With the clock of the summer, which is two hours ahead there.
    ['Europe/Madrid', '2027-07-31T21:59:59.999Z', '2027-07-31'],
    ['Europe/Madrid', '2027-07-31T22:00:00.000Z', '2027-08-01'],
  ])('E09-REQ-16 (R457): in %s, %s is %s', (timeZone, instant, day) => {
    process.env.TZ = timeZone;
    expect(new Date(instant).getTimezoneOffset(), 'control: the zone is in use').not.toBe(0);

    expect(localDay(new Date(instant))).toBe(day);
  });
});

describe('the days on which the game was open (R457)', () => {
  const [FOURTH, NINTH, TENTH] = ['2027-01-04', '2027-01-09', '2027-01-10'] as const;

  it.each([
    ['nothing', null, FOURTH, [FOURTH], false],
    ['the same day', `["${FOURTH}"]`, FOURTH, [FOURTH], false],
    ['another day', `["${FOURTH}"]`, NINTH, [FOURTH, NINTH], true],
    ['two days, and a third', `["${FOURTH}","${NINTH}"]`, TENTH, [FOURTH, NINTH], true],
    ['two days, the second again', `["${FOURTH}","${NINTH}"]`, NINTH, [FOURTH, NINTH], true],
    ['two days, the first again', `["${FOURTH}","${NINTH}"]`, FOURTH, [FOURTH, NINTH], true],
    ['a clock set back', `["${NINTH}"]`, FOURTH, [NINTH, FOURTH], true],
    ['no JSON', 'no', FOURTH, [FOURTH], false],
    ['an empty text', '', FOURTH, [FOURTH], false],
    ['an object', '{}', FOURTH, [FOURTH], false],
    ['`null`', 'null', FOURTH, [FOURTH], false],
    ['a number', '[1]', FOURTH, [FOURTH], false],
    ['words', '["4 de enero"]', FOURTH, [FOURTH], false],
    ['a day and a number', `["${NINTH}",1]`, FOURTH, [FOURTH], false],
    ['three days', `["2027-01-01","2027-01-02","2027-01-03"]`, FOURTH, [FOURTH], false],
    ['twice the same', `["${FOURTH}","${FOURTH}"]`, FOURTH, [FOURTH], false],
    ['twice another', `["${NINTH}","${NINTH}"]`, FOURTH, [FOURTH], false],
  ])('E09-REQ-16, E09-REQ-18 (R457): with %s', (_, stored, today, after, due) => {
    const days = nextOpenDays(readOpenDays(stored), today);

    expect(days).toEqual(after);
    expect(isCardDue({ mode: 'ios', days, seen: false })).toBe(due);
    // What is written is read again as it was.
    expect(readOpenDays(JSON.stringify(days))).toEqual(after);
  });
});

describe('when the card is due (R458)', () => {
  const TWO = ['2027-01-04', '2027-01-09'];

  it.each([
    ['available', true],
    ['ios', true],
    ['installed', false],
    ['dismissed', false],
    ['unsupported', false],
  ] as const)('E09-REQ-16 (R458): in the mode `%s`, with two days: %s', (mode, due) => {
    expect(isCardDue({ mode, days: TWO, seen: false })).toBe(due);
    expect(isCardDue({ mode, days: TWO, seen: true }), 'once seen').toBe(false);
    expect(isCardDue({ mode, days: TWO.slice(1), seen: false }), 'with one day').toBe(false);
    expect(isCardDue({ mode, days: [], seen: false }), 'without days').toBe(false);
  });
});

describe('half seen (R461)', () => {
  it.each([
    [[500, 600], [0, 672], true],
    [[622, 722], [0, 672], true],
    [[623, 723], [0, 672], false],
    [[676, 848], [0, 672], false],
    [[-50, 50], [0, 672], true],
    [[-51, 49], [0, 672], false],
    [[-10, 90], [40, 672], true],
    [[-11, 89], [40, 672], false],
    [[100, 100], [0, 672], false],
    // Higher than the view: what counts is the half of the card, and not that of the window.
    [[0, 1000], [0, 500], true],
    [[0, 1000], [0, 499], false],
  ] as const)('E09-REQ-17 (R461): card %j, view %j: %s', (card, view, seen) => {
    const span = ([top, bottom]: readonly [number, number]) => ({ top, bottom });

    expect(isHalfSeen(span(card), span(view))).toBe(seen);
  });
});

describe('leaving Casa (R462)', () => {
  it.each(['backpack', 'clan', 'wall', 'carodex', 'me'])(
    'E09-REQ-17 (R462): to `%s`, the person leaves',
    (to) => {
      expect(isLeavingHome(to)).toBe(true);
    },
  );

  it.each(['while-away', 'prize', 'hatch', 'grown', 'new-species', 'pin', 'profiles', 'code'])(
    'E09-REQ-17 (R462): `%s` opens over Casa or closes the session',
    (to) => {
      expect(isLeavingHome(to)).toBe(false);
    },
  );
});

it('E09-REQ-18 (R463): the two keys', () => {
  expect(INSTALL_KEYS).toEqual({ openDays: 'install.openDays', cardSeen: 'install.cardSeen' });
});

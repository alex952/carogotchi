/**
 * What «Mientras no estabas» says and in which order, without a browser: the pure functions of the web
 * (CONTRACTS-8.2.md, R345, R348, R351, R353, R356 and R359).
 */
import type { WhileAwayCounts, WhileAwayResponse } from '@caromagotchi/contracts/wall';
import { describe, expect, it } from 'vitest';
import {
  countedBy,
  countsText,
  friendsText,
  hasNews,
  isAnotherDay,
  replyLabel,
  stepsOf,
} from '../../../web/src/features/wall/while-away.ts';

const id = (number: number) => `00000000-0000-4000-8000-${String(number).padStart(12, '0')}`;

const mini = (number: number, name: string | null) => ({
  id: id(number),
  speciesId: 'invented',
  stage: 'baby' as const,
  name,
  wellbeing: 'well' as const,
  asleep: false,
  version: 1,
});
const BRISA = mini(1, 'Brisa');
const MUSGO = mini(2, 'Musgo');
const NONE: WhileAwayCounts = { visit: 0, help: 0, gift: 0, date: 0, emote: 0 };

const NOA = {
  member: { id: id(3), displayName: 'Noa', avatarId: 'avatar-1' as const },
  counts: { ...NONE, visit: 1 },
  clanDay: '2027-01-04',
  replyTo: MUSGO.id,
};
const egg = (number: number) => ({
  grantId: id(100 + number),
  speciesId: 'invented',
  own: BRISA,
  other: MUSGO,
});
const date = (level: number) => ({ own: BRISA, other: MUSGO, level, clanDay: '2027-01-04' });

const QUIET: WhileAwayResponse = {
  serverNow: 1799064000000,
  memberId: id(4),
  today: '2027-01-04',
  nextDayAt: 1799103600000,
  upToSeq: 50,
  eggs: [],
  people: [],
  more: false,
  dates: [],
  carogotchis: [],
  emotes: { used: 0, max: 5 },
};

describe('whether there is a screen (R345)', () => {
  it.each<[string, Partial<WhileAwayResponse>, boolean]>([
    ['nothing', {}, false],
    ['somebody', { people: [NOA] }, true],
    ['an egg', { eggs: [egg(1)] }, true],
    ['both', { people: [NOA], eggs: [egg(1)] }, true],
    ['somebody whose counts are all 0', { people: [{ ...NOA, counts: NONE }] }, true],
    ['only a date', { dates: [date(1)] }, false],
    ['only `more`', { more: true }, false],
    ['only who is at home', { carogotchis: [{ ...BRISA, gifted: true }] }, false],
  ])('E08-REQ-41, E08-REQ-42: with %s', (_, some, expected) => {
    expect(hasNews({ ...QUIET, ...some })).toBe(expected);
  });
});

describe('the steps (R351)', () => {
  const [first, second] = [egg(1), egg(2)];
  const summary = { name: 'summary' };

  it('E08-REQ-43, E08-REQ-44: the eggs, the dates and the summary, both as they come', () => {
    const dates = [date(4), date(1), date(3)];
    expect(stepsOf({ eggs: [second, first], dates })).toEqual([
      { name: 'egg', egg: second },
      { name: 'egg', egg: first },
      ...dates.map((one) => ({ name: 'date', date: one })),
      summary,
    ]);
  });

  it('E08-REQ-45: the summary is always there, and the last one', () => {
    expect(stepsOf({ eggs: [], dates: [] })).toEqual([summary]);
    expect(stepsOf({ eggs: [first], dates: [] })).toEqual([{ name: 'egg', egg: first }, summary]);
    expect(stepsOf({ eggs: [], dates: [date(0)] })).toEqual([
      { name: 'date', date: date(0) },
      summary,
    ]);
  });
});

describe('another day (R348)', () => {
  it.each([
    [0, false],
    [39_599_999, false],
    [39_600_000, true],
    [39_600_001, true],
    [400_000_000, true],
  ])('E08-REQ-70: %i ms after the answer: %s', (elapsedMs, expected) => {
    expect(isAnotherDay(QUIET, elapsedMs)).toBe(expected);
  });

  it.each([0, 1, 39_600_000])('E08-REQ-70: without any answer, after %i ms: true', (elapsedMs) => {
    expect(isAnotherDay(undefined, elapsedMs)).toBe(true);
  });

  it('E08-REQ-70: by the figures of the answer, with neither the clock nor a time zone', () => {
    expect(isAnotherDay({ serverNow: 10, nextDayAt: 20 }, 9)).toBe(false);
    expect(isAnotherDay({ serverNow: 10, nextDayAt: 20 }, 10)).toBe(true);
  });
});

describe('the sentence of an egg (R353)', () => {
  it('E08-REQ-43: names both, one’s own first', () => {
    expect(friendsText({ own: BRISA, other: MUSGO })).toBe('Brisa y Musgo son amigos');
    expect(friendsText({ own: MUSGO, other: BRISA })).toBe('Musgo y Brisa son amigos');
  });

  it.each([
    ['one’s own is not seen', { own: null, other: MUSGO }],
    ['the other is not seen', { own: BRISA, other: null }],
    ['neither is seen', { own: null, other: null }],
    ['one’s own has no name', { own: mini(1, null), other: MUSGO }],
    ['the other has no name', { own: BRISA, other: mini(2, null) }],
  ])('E08-REQ-43: nothing if %s', (_, pair) => {
    expect(friendsText(pair)).toBeUndefined();
  });
});

describe('what somebody did (R356)', () => {
  const TABLE = [
    ['visit', 'wall-visit', '1 visita', '2 visitas', '200 visitas'],
    ['help', 'help-feed', '1 ayuda', '2 ayudas', '200 ayudas'],
    ['gift', 'gift', '1 regalo', '2 regalos', '200 regalos'],
    ['date', 'date', '1 cita', '2 citas', '200 citas'],
    ['emote', 'emote', '1 emote', '2 emotes', '200 emotes'],
  ] as const;

  it.each(TABLE)('E08-REQ-45: %s, with 1, 2 and 200', (key, icon, one, two, many) => {
    expect(countsText({ ...NONE, [key]: 1 })).toEqual([{ icon, text: one }]);
    expect(countsText({ ...NONE, [key]: 2 })).toEqual([{ icon, text: two }]);
    expect(countsText({ ...NONE, [key]: 200 })).toEqual([{ icon, text: many }]);
  });

  it.each(TABLE)('E08-REQ-45 (R376): %s is what %s counts', (key, icon) => {
    expect(countedBy(icon)).toBe(key);
  });

  it('E08-REQ-45: in the order of the table, whatever that of the keys is', () => {
    expect(countsText({ emote: 2, date: 1, gift: 2, help: 1, visit: 2 })).toEqual([
      { icon: 'wall-visit', text: '2 visitas' },
      { icon: 'help-feed', text: '1 ayuda' },
      { icon: 'gift', text: '2 regalos' },
      { icon: 'date', text: '1 cita' },
      { icon: 'emote', text: '2 emotes' },
    ]);
  });

  it('E08-REQ-45: without those that are 0, and nothing if they all are', () => {
    expect(countsText({ ...NONE, emote: 1, help: 3 }).map(({ text }) => text)).toEqual([
      '3 ayudas',
      '1 emote',
    ]);
    expect(countsText(NONE)).toEqual([]);
  });
});

describe('how «Responder» is heard (R359)', () => {
  it.each([
    [0, 5, 'Responder a Noa, quedan 5 hoy'],
    [3, 5, 'Responder a Noa, quedan 2 hoy'],
    [4, 5, 'Responder a Noa, queda 1 hoy'],
    [5, 5, 'Responder a Noa: vuelve mañana'],
    [0, 1, 'Responder a Noa, queda 1 hoy'],
    // The content has lowered the limit since they were sent.
    [5, 3, 'Responder a Noa: vuelve mañana'],
  ])('E08-REQ-47: with %i of %i used', (used, max, name) => {
    expect(replyLabel(NOA, { used, max })).toBe(name);
  });
});

import { describe, expect, it } from 'vitest';
import { activityPayloadSchemas } from './activity';
import {
  dayLabel,
  markSeenRequestSchema,
  markSeenResponseSchema,
  rankingResponseSchema,
  SICK_TYPE,
  WALL_FACT_TYPES,
  type WallFactType,
  WHILE_AWAY_COUNTS,
  wallPayloadSchemas,
  wallQuerySchema,
  wallResponseSchema,
  whileAwayPayloadSchemas,
  whileAwayResponseSchema,
} from './wall';

const ID = '7b1d4f0a-9c2e-4a51-8f3b-2d6e0c9a4b17';
const LEO = {
  id: '5c8e1d22-7b4a-4c9e-b1f3-2a6d8e0f4c33',
  displayName: 'Leo',
  avatarId: 'avatar-3',
};
const MUSGO = { id: ID, name: 'Musgo', speciesId: 'invented', stage: 'baby' };

const sick = {
  id: `${SICK_TYPE}:${ID}:1799064000000`,
  type: SICK_TYPE,
  clanDay: '2027-01-04',
  actor: null,
  carogotchi: MUSGO,
  other: null,
  owner: LEO,
  detail: {},
  visitable: true,
};
const response = {
  serverNow: 1799067600000,
  memberId: LEO.id,
  today: '2027-01-04',
  entries: [sick],
  nextCursor: sick.id,
};

describe('the query of the Muro', () => {
  it.each([
    [{ scope: 'family' }],
    [{ scope: 'clan', cursor: sick.id }],
    [{ scope: 'clan', cursor: 'x'.repeat(100) }],
  ])('E08-REQ-01: takes %j', (query) => {
    expect(wallQuerySchema.parse(query)).toEqual(query);
  });

  it.each([
    ['no scope', {}, 'scope'],
    ['another scope', { scope: 'ranking' }, 'scope'],
    ['the scope twice', { scope: ['family', 'clan'] }, 'scope'],
    ['an empty cursor', { scope: 'clan', cursor: '' }, 'cursor'],
    ['a cursor that is too long', { scope: 'clan', cursor: 'x'.repeat(101) }, 'cursor'],
  ])('E08-REQ-09: refuses %s', (_what, query, field) => {
    expect(wallQuerySchema.safeParse(query).error?.issues[0]?.path).toEqual([field]);
  });

  it('E08-REQ-03: refuses the id of a Family', () => {
    expect(wallQuerySchema.safeParse({ scope: 'family', familyId: ID }).success).toBe(false);
  });
});

describe('the answer of the Muro', () => {
  it('E08-REQ-01, E08-REQ-06: is that of the design', () => {
    expect(wallResponseSchema.parse(response)).toEqual(response);
  });

  it('AD-44: takes a type, a help and an origin that it does not know', () => {
    const detail = { kind: 'sing', origin: 'moon' };
    const entries = [{ ...sick, type: 'carogotchi.flew', detail }];
    expect(wallResponseSchema.parse({ ...response, entries }).entries).toEqual(entries);
  });

  it.each([
    ['itemId', 'tirita'],
    ['points', 19],
  ])('AD-44, R320: leaves out %s of a detail and reads the rest', (key, value) => {
    const entries = [{ ...sick, type: 'interaction.help', detail: { kind: 'feed', [key]: value } }];
    const read = wallResponseSchema.parse({ ...response, entries });
    expect(read.entries).toEqual([{ ...entries[0], detail: { kind: 'feed' } }]);
  });

  it.each(['actor', 'owner'] as const)('AD-44 (R380): leaves out a new key of the %s', (who) => {
    const newer = { ...sick, [who]: { ...LEO, nickname: 'invented' } };
    const read = wallResponseSchema.parse({ ...response, entries: [newer] });
    expect(read.entries).toEqual([{ ...sick, [who]: LEO }]);
  });

  it('E08-REQ-07: has 20 entries at most', () => {
    const page = (count: number) => ({ ...response, entries: Array(count).fill(sick) });
    expect(wallResponseSchema.safeParse(page(20)).success).toBe(true);
    expect(wallResponseSchema.safeParse(page(21)).success).toBe(false);
  });
});

describe('what the Muro takes from a fact', () => {
  /** One of each type, as `newFact` saves it. */
  const PAYLOADS: Record<WallFactType, { saved: object; taken: object }> = {
    'visit.made': { saved: {}, taken: {} },
    'interaction.help': { saved: { kind: 'feed' }, taken: { kind: 'feed' } },
    'interaction.gift': {
      saved: { itemId: 'tirita', applied: true },
      taken: {},
    },
    'interaction.date': { saved: { points: 19, level: 4 }, taken: { level: 4 } },
    'interaction.emote': { saved: { emoteId: 'risa' }, taken: { emoteId: 'risa' } },
    'carogotchi.hatched': { saved: { speciesId: 'invented' }, taken: {} },
    'carogotchi.evolved': { saved: {}, taken: {} },
    'egg.granted': {
      saved: {
        speciesId: 'invented',
        reason: 'friendship',
        friendshipId: ID,
        milestone: 1,
        ownCarogotchiId: ID,
        otherCarogotchiId: LEO.id,
      },
      taken: { speciesId: 'invented' },
    },
  };

  it.each(WALL_FACT_TYPES)('E08-REQ-05, E08-REQ-06: %s, and nothing else goes out', (type) => {
    const { saved, taken } = PAYLOADS[type];
    expect(activityPayloadSchemas[type].safeParse(saved).success, 'a real payload').toBe(true);
    expect(wallPayloadSchemas[type].parse(saved)).toEqual(taken);
  });

  it('E08-REQ-05: is of eight types, and that of being sick is apart', () => {
    expect([...WALL_FACT_TYPES].sort()).toEqual(Object.keys(PAYLOADS).sort());
    expect(WALL_FACT_TYPES).not.toContain(SICK_TYPE);
  });
});

describe('the day of an entry', () => {
  it.each([
    ['2027-01-11', '2027-01-10', 'Hoy'],
    ['2027-01-10', '2027-01-10', 'Hoy'],
    ['2027-01-09', '2027-01-10', 'Ayer'],
    ['2027-01-08', '2027-01-10', 'viernes'],
    ['2027-01-04', '2027-01-10', 'lunes'],
    ['2027-01-03', '2027-01-10', '3 ene'],
    ['2026-12-30', '2027-01-10', '30 dic'],
    // The clocks of the Clan change on the 28th.
    ['2027-03-28', '2027-03-29', 'Ayer'],
    ['2027-03-27', '2027-03-29', 'sábado'],
  ])('E08-REQ-20: %s, on %s, is «%s»', (clanDay, today, label) => {
    expect(dayLabel(clanDay, today)).toBe(label);
  });

  it('E08-REQ-20: has a word for each day of the week and for each month', () => {
    const week = [5, 6, 7, 8, 9, 10].map((day) =>
      dayLabel(`2027-01-${`${day}`.padStart(2, '0')}`, '2027-01-11'),
    );
    expect(week).toEqual(['martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'Ayer']);
    expect(dayLabel('2027-01-10', '2027-01-13')).toBe('domingo');
    const months = Array.from({ length: 12 }, (_, at) =>
      dayLabel(`2027-${`${at + 1}`.padStart(2, '0')}-09`, '2028-06-01'),
    );
    expect(months).toEqual([
      '9 ene',
      '9 feb',
      '9 mar',
      '9 abr',
      '9 may',
      '9 jun',
      '9 jul',
      '9 ago',
      '9 sep',
      '9 oct',
      '9 nov',
      '9 dic',
    ]);
  });
});

/** The example of contract.yaml, with an egg and a date. */
const mini = (id: string, name: string | null) => ({
  id,
  speciesId: 'invented',
  stage: 'baby',
  name,
  wellbeing: 'well',
  asleep: false,
  version: 4,
});
const OWN = mini(ID, 'Musgo');
const NUBE = mini('c2a9e4d1-3b5f-4a7c-9e10-8d6f2b4a1c55', 'Nube');
const person = {
  member: LEO,
  counts: { visit: 1, help: 2, gift: 0, date: 1, emote: 0 },
  clanDay: '2027-01-04',
  replyTo: NUBE.id,
};
const dated = { own: OWN, other: NUBE, level: 2, clanDay: '2027-01-04' };
const waiting = {
  grantId: 'f3000000-0000-4000-8000-000000000001',
  speciesId: 'invented',
  own: OWN,
  other: null,
};
const back = {
  serverNow: 1799064000000,
  memberId: '3f0c2c52-6f0e-4b53-9d0b-0a8f5a3f1c11',
  today: '2027-01-04',
  nextDayAt: 1799103600000,
  upToSeq: 50,
  eggs: [waiting],
  people: [person],
  more: false,
  dates: [dated],
  carogotchis: [{ ...OWN, gifted: true }],
  emotes: { used: 0, max: 5 },
};

describe('the answer of «Mientras no estabas»', () => {
  it('E08-REQ-31: is that of the design', () => {
    expect(whileAwayResponseSchema.parse(back)).toEqual(back);
  });

  it('E08-REQ-42: may have nothing to tell, and nobody at home', () => {
    const quiet = { ...back, upToSeq: 0, eggs: [], people: [], dates: [], carogotchis: [] };
    expect(whileAwayResponseSchema.parse(quiet)).toEqual(quiet);
  });

  it.each(Object.keys(back))('E08-REQ-31: does not go without %s', (key) => {
    const { [key as keyof typeof back]: _left, ...rest } = back;
    expect(whileAwayResponseSchema.safeParse(rest).success).toBe(false);
  });

  it('AD-44 (R380): leaves out what it does not know, at any depth, and reads the rest', () => {
    const newer = {
      ...back,
      weather: 'sun',
      people: [
        {
          ...person,
          member: { ...person.member, nickname: 'invented' },
          mood: 'good',
          counts: { ...person.counts, song: 3 },
        },
      ],
      dates: [{ ...dated, place: 'park' }],
      eggs: [{ ...waiting, reason: 'friendship' }],
      carogotchis: [{ ...OWN, gifted: true, helped: true }],
      emotes: { used: 0, max: 5, kinds: 6 },
    };
    expect(whileAwayResponseSchema.parse(newer)).toEqual(back);
  });

  it.each(['people', 'dates'] as const)('E08-REQ-35, E08-REQ-38: has 5 %s at most', (key) => {
    const of = (count: number) => ({ ...back, [key]: Array(count).fill(back[key][0]) });
    expect(whileAwayResponseSchema.safeParse(of(5)).success).toBe(true);
    expect(whileAwayResponseSchema.safeParse(of(6)).success).toBe(false);
  });
});

describe('marking it as seen', () => {
  const request = { memberId: LEO.id, upToSeq: 50 };

  it.each([0, 50, Number.MAX_SAFE_INTEGER])('E08-REQ-39: takes %i', (upToSeq) => {
    expect(markSeenRequestSchema.parse({ ...request, upToSeq })).toEqual({ ...request, upToSeq });
  });

  it.each([
    ['no memberId', { upToSeq: 50 }, 'memberId'],
    ['a memberId that is not a UUID', { ...request, memberId: 'leo' }, 'memberId'],
    ['no upToSeq', { memberId: LEO.id }, 'upToSeq'],
    ['one below 0', { ...request, upToSeq: -1 }, 'upToSeq'],
    ['one with decimals', { ...request, upToSeq: 1.5 }, 'upToSeq'],
    ['one in a text', { ...request, upToSeq: '50' }, 'upToSeq'],
    ['one that is not safe', { ...request, upToSeq: 2 ** 53 }, 'upToSeq'],
  ])('E08-REQ-39: refuses %s', (_what, body, field) => {
    expect(markSeenRequestSchema.safeParse(body).error?.issues[0]?.path).toEqual([field]);
  });

  it('E08-REQ-39: takes no key more, nor a `commandId`', () => {
    expect(markSeenRequestSchema.safeParse({ ...request, commandId: ID }).success).toBe(false);
  });

  it('E08-REQ-39: is answered with nothing', () => {
    expect(markSeenResponseSchema.parse({})).toEqual({});
  });
});

describe('what «Mientras no estabas» takes from a fact', () => {
  it('E08-REQ-33: counts five types, each by its own key', () => {
    expect(Object.values(WHILE_AWAY_COUNTS).sort()).toEqual(Object.keys(person.counts).sort());
    for (const type of Object.keys(WHILE_AWAY_COUNTS)) expect(WALL_FACT_TYPES).toContain(type);
  });

  it('E08-REQ-38: the hearts of a date, and not its points', () => {
    const { 'interaction.date': schema } = whileAwayPayloadSchemas;
    expect(schema.parse({ points: 19, level: 4 })).toEqual({ level: 4 });
    expect(schema.safeParse({ points: 19 }).success).toBe(false);
    expect(schema.safeParse({ points: 60, level: 6 }).success).toBe(false);
  });

  it('E08-REQ-38: of which pair an egg of friendship is, and no other egg', () => {
    const { 'egg.granted': schema } = whileAwayPayloadSchemas;
    const pair = {
      friendshipId: waiting.grantId,
      milestone: 1,
      ownCarogotchiId: OWN.id,
      otherCarogotchiId: NUBE.id,
    };
    const saved = { speciesId: 'invented', reason: 'friendship', ...pair };
    expect(activityPayloadSchemas['egg.granted'].safeParse(saved).success).toBe(true);
    expect(schema.parse(saved)).toEqual(pair);
    expect(schema.safeParse({ speciesId: 'invented', reason: 'streak' }).success).toBe(false);
  });
});

describe('the ranking', () => {
  const FIRST = { id: ID, name: 'Olivo Dos', own: false, score: 100, position: 1 };
  const ranking = {
    serverNow: 1799323200000,
    memberId: LEO.id,
    week: { kind: 'current', firstDay: '2027-01-04', lastDay: '2027-01-10', finishedDays: 3 },
    families: [
      FIRST,
      { ...FIRST, id: LEO.id, name: 'Olivo Uno', own: true, score: 85, position: 2 },
    ],
  };
  const withFamily = (changes: object) => ({ ...ranking, families: [{ ...FIRST, ...changes }] });
  const withWeek = (changes: object) => ({ ...ranking, week: { ...ranking.week, ...changes } });
  const pathOf = (answer: object) =>
    rankingResponseSchema.safeParse(answer).error?.issues[0]?.path.join('.');

  it('E08-REQ-54: is the week and its Families', () => {
    expect(rankingResponseSchema.parse(ranking)).toEqual(ranking);
  });

  it('E08-REQ-54 (AD-44): leaves out what a newer server may add, at any depth', () => {
    const newer = {
      ...ranking,
      prize: null,
      week: { ...ranking.week, number: 1 },
      families: ranking.families.map((family) => ({ ...family, streak: 2 })),
    };
    expect(rankingResponseSchema.parse(newer)).toEqual(ranking);
  });

  it.each(['serverNow', 'memberId', 'week', 'families'])('E08-REQ-54: has always `%s`', (key) => {
    expect(pathOf({ ...ranking, [key]: undefined })).toBe(key);
  });

  it.each([0, 5, 50, 95, 100])('E08-REQ-58: a score can be %i', (score) => {
    expect(pathOf(withFamily({ score }))).toBeUndefined();
  });

  it.each([-5, 1, 83, 83.3, 105])(
    'E08-REQ-58 (R-E08-02): nor over 100 nor finer than 5: not %d',
    (score) => {
      expect(pathOf(withFamily({ score }))).toBe('families.0.score');
    },
  );

  it.each([0, 1.5])('E08-REQ-60: no position is %d', (position) => {
    expect(pathOf(withFamily({ position }))).toBe('families.0.position');
  });

  it.each([1, 7])('E08-REQ-56: %i days of the week can have ended', (finishedDays) => {
    expect(pathOf(withWeek({ finishedDays }))).toBeUndefined();
  });

  it.each([0, 8])('E08-REQ-56: and never %i: there is always one that counts', (finishedDays) => {
    expect(pathOf(withWeek({ finishedDays }))).toBe('week.finishedDays');
  });

  it('E08-REQ-56 (D-E08-69): a Monday has the whole week before', () => {
    const monday = withWeek({ kind: 'previous', finishedDays: 7 });
    expect(rankingResponseSchema.parse(monday)).toEqual(monday);
  });

  it.each([undefined, 'next'])('E08-REQ-54 (D-E08-69): says which week it is: not %s', (kind) => {
    expect(pathOf(withWeek({ kind }))).toBe('week.kind');
  });

  it('E08-REQ-56 (D-E08-70): can have no Family', () => {
    const empty = { ...ranking, families: [] };
    expect(rankingResponseSchema.parse(empty)).toEqual(empty);
  });
});

import { describe, expect, it } from 'vitest';
import { activityPayloadSchemas } from './activity';
import {
  dayLabel,
  SICK_TYPE,
  WALL_FACT_TYPES,
  type WallFactType,
  wallPayloadSchemas,
  wallQuerySchema,
  wallResponseSchema,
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

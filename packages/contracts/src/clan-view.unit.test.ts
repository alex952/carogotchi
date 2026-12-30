import { describe, expect, it } from 'vitest';
import { carogotchiPageSchema, clanViewSchema, miniSchema } from './clan-view';
import { interactionsSchema, visitRequestSchema } from './interactions';

const ID = '7b1d4f0a-9c2e-4a51-8f3b-2d6e0c9a4b17';
const LEO = '9a4e1c7b-2d58-4f03-86bd-71c0e5a2f9d4';
const FAMILY = 'd8f2b5a9-4c17-4da6-9e30-6b1a2c8f5e74';

const MINI = {
  id: ID,
  speciesId: 'invented',
  stage: 'baby',
  name: 'Musgo',
  wellbeing: 'sick',
  asleep: false,
  version: 12,
};
const VIEW = {
  ...MINI,
  ownerId: LEO,
  stats: { food: 0, hygiene: 0, happiness: 0, energy: 0 },
  meters: { food: 0, hygiene: 0, happiness: 0, energy: 0 },
  egg: null,
  hatchReady: false,
  evolveReady: false,
  resting: false,
};
const OWNER = { id: LEO, displayName: 'Leo', avatarId: 'avatar-2' };
const INTERACTIONS = {
  help: { used: 0, max: 3, kinds: { feed: 'ok', clean: 'ok', cheer: 'not_needed' } },
  gift: { used: 0, max: 1 },
  emote: { used: 5, max: 5 },
  date: { used: 1, max: 1 },
};
const CLAN = {
  serverNow: 1799064000000,
  memberId: LEO,
  needHelp: [{ carogotchi: MINI, owner: { ...OWNER, familyId: FAMILY } }],
  families: [
    { id: FAMILY, name: 'Olivo Dos', own: true, members: [{ ...OWNER, carogotchis: [MINI] }] },
  ],
};
const PAGE = {
  serverNow: 1799064000000,
  memberId: ID,
  carogotchi: VIEW,
  owner: { ...OWNER, family: { id: FAMILY, name: 'Olivo Dos' } },
  interactions: INTERACTIONS,
  friendships: [{ myCarogotchiId: FAMILY, level: 4, points: 19, nextEggAt: 20 }],
  crossFamily: true,
};

describe('a Carogotchi in a list', () => {
  it('E06-REQ-03: has seven fields and no other', () => {
    expect(Object.keys(miniSchema.shape).sort()).toEqual(Object.keys(MINI).sort());
    expect(miniSchema.parse(VIEW)).toEqual(MINI);
  });
});

describe('the answers', () => {
  it('E06-REQ-01, E06-REQ-07, D-E06-13: are those of the contract, and say whose they are', () => {
    expect(clanViewSchema.parse(CLAN)).toEqual(CLAN);
    expect(carogotchiPageSchema.parse(PAGE)).toEqual(PAGE);
    for (const [schema, answer] of [
      [clanViewSchema, CLAN],
      [carogotchiPageSchema, PAGE],
    ] as const) {
      const { memberId: _, ...nobodys } = answer;
      expect(schema.safeParse(nobodys).success).toBe(false);
    }
  });

  it('E06-REQ-10: of their own, without uses; and never with what can be done', () => {
    const own = { ...PAGE, interactions: null, friendships: [], crossFamily: false };
    expect(carogotchiPageSchema.parse(own)).toEqual(own);
    const { carogotchi } = carogotchiPageSchema.parse({
      ...PAGE,
      carogotchi: { ...VIEW, actions: { warm: 'egg' } },
    });
    expect(carogotchi).toEqual(VIEW);
  });

  it('AD-44: take what a newer server adds, and another limit', () => {
    expect(clanViewSchema.parse({ ...CLAN, more: 1 })).toEqual(CLAN);
    const generous = { ...INTERACTIONS, gift: { used: 2, max: 4 } };
    expect(interactionsSchema.parse({ ...generous, wave: { used: 0, max: 1 } })).toEqual(generous);
  });

  it('E06-REQ-08: say of every kind of help whether it can be done', () => {
    const { cheer: _, ...two } = INTERACTIONS.help.kinds;
    const without = { ...INTERACTIONS, help: { ...INTERACTIONS.help, kinds: two } };
    expect(interactionsSchema.safeParse(without).success).toBe(false);
  });
});

describe('the friendships of a visit', () => {
  const parses = (changes: object) =>
    carogotchiPageSchema.safeParse({ ...PAGE, ...changes }).success;

  it('E07-REQ-24: come always, with the four keys of each', () => {
    expect(parses({ friendships: undefined })).toBe(false);
    expect(parses({ crossFamily: undefined })).toBe(false);
    const [one] = PAGE.friendships;
    for (const key of Object.keys(one as object)) {
      expect(parses({ friendships: [{ ...one, [key]: undefined }] }), key).toBe(false);
    }
  });

  it('E07-REQ-24: of one Family there is no next egg, and how many there can be is not said', () => {
    const [one] = PAGE.friendships;
    const four = Array.from({ length: 4 }, () => ({ ...one, nextEggAt: null }));
    expect(parses({ friendships: four, crossFamily: false })).toBe(true);
  });
});

it('E06-REQ-14: a visit takes nothing', () => {
  expect(visitRequestSchema.parse({})).toEqual({});
  expect(visitRequestSchema.safeParse({ memberId: LEO }).success).toBe(false);
});

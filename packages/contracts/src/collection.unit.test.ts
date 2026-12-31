import { describe, expect, it } from 'vitest';
import { activityPayloadSchemas } from './activity';
import {
  claimEggRequestSchema,
  familyCarodexSchema,
  myCarodexSchema,
  pendingEggSchema,
} from './collection';
import { grantedSchema } from './items';

const ID = '3b6d0f4c-8e12-4a39-85d7-9f1a2e4c7b60';
const EGG = { grantId: ID, speciesId: 'invented', reason: 'streak' };

it('E05-REQ-42: claiming takes a commandId and nothing else', () => {
  expect(claimEggRequestSchema.parse({ commandId: ID })).toEqual({ commandId: ID });
  expect(claimEggRequestSchema.safeParse({}).success).toBe(false);
  expect(claimEggRequestSchema.safeParse({ commandId: ID, speciesId: 'mine' }).success).toBe(false);
});

describe('the reason of an egg (D-E05-17)', () => {
  it('E05-REQ-41: is open in what is read', () => {
    const later = { ...EGG, reason: 'friendship' };
    expect(pendingEggSchema.parse(later)).toEqual(later);
    expect(grantedSchema.parse([{ kind: 'egg', ...later }])).toEqual([{ kind: 'egg', ...later }]);
  });

  it('E05-REQ-39: is closed in the fact', () => {
    const parses = (reason: string) =>
      activityPayloadSchemas['egg.granted'].safeParse({ speciesId: 'invented', reason }).success;
    expect(['adoption', 'streak', 'evolve'].map(parses)).toEqual([true, true, true]);
    expect(['hatch', ''].map(parses)).toEqual([false, false]);
  });

  it('E07-REQ-44: that of a friendship says of which pair and which egg, and no other does', () => {
    const success = (payload: object) =>
      activityPayloadSchemas['egg.granted'].safeParse(payload).success;
    const ofPair = { friendshipId: ID, milestone: 1, ownCarogotchiId: ID, otherCarogotchiId: ID };
    const egg = { speciesId: 'invented', reason: 'friendship', ...ofPair };
    expect(activityPayloadSchemas['egg.granted'].parse(egg)).toEqual(egg);
    expect(success({ ...egg, milestone: 0 })).toBe(false);
    expect(success({ ...egg, name: 'Musgo' })).toBe(false);
    for (const key of Object.keys(ofPair)) {
      expect(success({ ...egg, [key]: undefined }), key).toBe(false);
    }
    for (const reason of ['adoption', 'streak', 'evolve']) {
      expect(success({ ...egg, reason }), reason).toBe(false);
    }
  });
});

it('E05-REQ-40: what is given keeps items and eggs in order, and an egg brings all that it has', () => {
  const [item, egg] = [
    { kind: 'item', itemId: 'invented' },
    { kind: 'egg', ...EGG },
  ];
  expect(grantedSchema.parse([item, { kind: 'hat' }, egg])).toEqual([item, egg]);
  const { grantId: _, ...without } = egg;
  expect(grantedSchema.safeParse([item, without]).success).toBe(false);
});

describe('the two Carodex', () => {
  const HEAD = { serverNow: 1, memberId: ID, total: 8 };
  const MINE = { ...HEAD, discovered: [], streak: { current: 0, nextEggAt: 3 } };
  const MEMBER = { id: ID, displayName: 'Noa', avatarId: 'avatar-1' };

  it('E05-REQ-59: mine has the Species and the streak, and ignores what it does not know', () => {
    const one = { speciesId: 'invented', discoveredAt: 1, owned: 2 };
    const mine = { ...MINE, discovered: [one] };
    expect(myCarodexSchema.parse({ ...mine, later: true })).toEqual(mine);
    const { streak: _, ...without } = mine;
    expect(myCarodexSchema.safeParse(without).success).toBe(false);
  });

  it('E05-REQ-60: that of the Family has nobody without a name, and no Species without anybody', () => {
    const having = (members: unknown[]) => ({
      ...HEAD,
      species: [{ speciesId: 'invented', members }],
    });
    expect(familyCarodexSchema.parse(having([MEMBER]))).toEqual(having([MEMBER]));
    expect(familyCarodexSchema.safeParse(having([])).success).toBe(false);
    expect(familyCarodexSchema.safeParse(having([{ id: ID }])).success).toBe(false);
  });
});

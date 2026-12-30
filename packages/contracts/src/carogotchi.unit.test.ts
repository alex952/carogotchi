import { describe, expect, it } from 'vitest';
import { activityPayloadSchemas } from './activity';
import {
  adoptRequestSchema,
  careRequestSchema,
  careResponseSchema,
  carogotchiResponseSchema,
  carogotchiViewSchema,
  comeHomeRequestSchema,
  evolveRequestSchema,
  hatchRequestSchema,
  myCarogotchisSchema,
  renameCarogotchiRequestSchema,
  restRequestSchema,
  stateChangedDetailsSchema,
} from './carogotchi';

const commandId = '0d9e7c1a-5b34-4a8e-9f62-1c7a3e5b8d20';

const EGG = {
  id: '7b1d4f0a-9c2e-4a51-8f3b-2d6e0c9a4b17',
  ownerId: '3f0c2c52-6f0e-4b53-9d0b-0a8f5a3f1c11',
  speciesId: 'invented',
  stage: 'egg',
  name: null,
  wellbeing: 'well',
  asleep: false,
  stats: { food: 4320, hygiene: 5760, happiness: 5760, energy: 7200 },
  meters: { food: 3, hygiene: 4, happiness: 4, energy: 5 },
  egg: { warmth: 0, warmthToHatch: 5 },
  hatchReady: false,
  evolveReady: false,
  resting: false,
  actions: {
    warm: 'ok',
    feed: 'egg',
    clean: 'egg',
    play: 'egg',
    sleep: 'egg',
    wake: 'egg',
    heal: 'egg',
  },
  version: 1,
};

describe('the requests', () => {
  it.each([
    ['adopt', adoptRequestSchema, { commandId, memberId: EGG.ownerId }],
    ['care', careRequestSchema, { commandId, action: 'warm' }],
    ['hatch', hatchRequestSchema, { commandId, name: 'Brote' }],
  ])('%s needs a commandId and takes nothing that it does not know', (_name, schema, request) => {
    const { commandId: _, ...without } = request;
    expect(schema.parse(request)).toEqual(request);
    expect(schema.safeParse(without).success).toBe(false);
    expect(schema.safeParse({ ...request, commandId: 'one' }).success).toBe(false);
    expect(schema.safeParse({ ...request, stats: {} }).success).toBe(false);
  });

  it('hatch normalises the name, of 1 to 12 characters', () => {
    expect(hatchRequestSchema.parse({ commandId, name: '  Brote  ' }).name).toBe('Brote');
    for (const name of ['', ' ', 'a'.repeat(13), 'Brote!']) {
      expect(hatchRequestSchema.safeParse({ commandId, name }).success).toBe(false);
    }
  });
});

describe('resting and coming home', () => {
  it.each([
    ['rest', restRequestSchema],
    ['come home', comeHomeRequestSchema],
  ])('%s takes a commandId and nothing else', (_name, schema) => {
    expect(schema.parse({ commandId })).toEqual({ commandId });
    expect(schema.safeParse({}).success).toBe(false);
    expect(schema.safeParse({ commandId, restedAt: 1 }).success).toBe(false);
  });

  it('a receipt older than E05 is of one at home', () => {
    const { resting: _, ...before } = EGG;
    expect(carogotchiViewSchema.parse(before)).toEqual(EGG);
  });
});

describe('growing and renaming', () => {
  it('E02-REQ-95: growing takes a commandId and nothing else', () => {
    const request = { commandId: EGG.id };
    expect(evolveRequestSchema.parse(request)).toEqual(request);
    expect(evolveRequestSchema.safeParse({}).success).toBe(false);
    expect(evolveRequestSchema.safeParse({ ...request, stage: 'adult' }).success).toBe(false);
  });

  it('E02-REQ-99, INV-10: renaming takes a name of 1 to 12 characters, the profile on the screen and nothing else', () => {
    const request = { memberId: EGG.ownerId, name: 'Musgo' };
    expect(renameCarogotchiRequestSchema.parse({ ...request, name: '  Musgo ' })).toEqual(request);
    for (const name of ['', '   ', 'a'.repeat(13), null]) {
      expect(renameCarogotchiRequestSchema.safeParse({ ...request, name }).success).toBe(false);
    }
    expect(renameCarogotchiRequestSchema.safeParse({ name: 'Musgo' }).success).toBe(false);
    const more = { ...request, version: 2 };
    expect(renameCarogotchiRequestSchema.safeParse(more).success).toBe(false);
  });
});

describe('the responses', () => {
  const answer = { serverNow: 1_799_064_000_000, carogotchi: EGG };

  it('E02-REQ-49: ignore the keys that they do not know', () => {
    const later = { ...answer, streak: 3, carogotchi: { ...EGG, rarity: 'common' } };
    expect(carogotchiResponseSchema.parse(later)).toEqual(answer);
    expect(careResponseSchema.parse({ ...later, transitions: [] })).toEqual({
      ...answer,
      transitions: [],
    });
    const list = {
      serverNow: answer.serverNow,
      memberId: EGG.ownerId,
      canAdopt: false,
      homeMax: 3,
      carogotchis: [EGG],
      pendingEggs: [],
    };
    expect(myCarogotchisSchema.parse({ ...list, streak: 3 })).toEqual(list);
    expect(stateChangedDetailsSchema.parse({ reason: 'not_egg', more: 1 })).toEqual({
      reason: 'not_egg',
    });
  });

  it('carry every action or none', () => {
    const { warm: _, ...six } = EGG.actions;
    const { actions: __, ...ofAnother } = EGG;
    const parses = (carogotchi: object) =>
      carogotchiResponseSchema.safeParse({ ...answer, carogotchi }).success;
    expect(parses(ofAnother)).toBe(true);
    expect(parses({ ...EGG, actions: six })).toBe(false);
  });
});

describe('the payload of a fact', () => {
  it('never takes more than its type says, such as a name', () => {
    const examples = {
      'egg.granted': { speciesId: 'invented', reason: 'adoption' },
      'carogotchi.adopted': {},
      'care.performed': { action: 'warm' },
      'carogotchi.hatched': { speciesId: 'invented' },
      'carogotchi.evolved': {},
      'carogotchi.became_sad': { stats: ['food', 'happiness'] },
      'carogotchi.became_sick': {},
      'carogotchi.recovered': { by: 'owner' },
      'item.granted': { itemId: 'invented', reason: 'care_day' },
      'item.used': { itemId: 'invented', action: 'feed' },
      'visit.made': {},
      'interaction.help': { kind: 'cheer' },
      'interaction.gift': { itemId: 'invented', applied: true },
      'interaction.emote': { emoteId: 'te-echo-de-menos' },
      'interaction.date': { points: 21, level: 5 },
      'friendship.level_up': { level: 5 },
    } satisfies Record<keyof typeof activityPayloadSchemas, object>;
    for (const [type, payload] of Object.entries(examples)) {
      const schema = activityPayloadSchemas[type as keyof typeof examples];
      expect(schema.parse(payload), type).toEqual(payload);
      expect(schema.safeParse({ ...payload, name: 'Brote' }).success, type).toBe(false);
    }
  });

  it('of a care is not waking up', () => {
    expect(activityPayloadSchemas['care.performed'].safeParse({ action: 'wake' }).success).toBe(
      false,
    );
  });
});

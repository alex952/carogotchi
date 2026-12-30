import { describe, expect, it } from 'vitest';
import {
  emoteIdSchema,
  emoteRequestSchema,
  emoteResponseSchema,
  giftRequestSchema,
  giftResponseSchema,
  helpRequestSchema,
  helpResponseSchema,
} from './interactions';

const ID = '7b1d4f0a-9c2e-4a51-8f3b-2d6e0c9a4b17';
const REQUEST = {
  commandId: '5e2a9c41-7b06-4d83-a1f5-9c3e6b0d2a47',
  memberId: '3f0c2c52-6f0e-4b53-9d0b-0a8f5a3f1c11',
  kind: 'feed',
};
/** The example of contract.yaml. */
const RESPONSE = {
  serverNow: 1799064000000,
  carogotchi: {
    id: ID,
    ownerId: '9a4e1c7b-2d58-4f03-86bd-71c0e5a2f9d4',
    speciesId: 'invented',
    stage: 'baby',
    name: 'Musgo',
    wellbeing: 'sick',
    asleep: false,
    stats: { food: 2880, hygiene: 0, happiness: 0, energy: 0 },
    meters: { food: 2, hygiene: 0, happiness: 0, energy: 0 },
    egg: null,
    hatchReady: false,
    evolveReady: false,
    resting: false,
    version: 13,
  },
  transitions: [],
  interactions: {
    help: { used: 1, max: 3, kinds: { feed: 'ok', clean: 'ok', cheer: 'ok' } },
    gift: { used: 0, max: 1 },
    emote: { used: 0, max: 5 },
  },
};

describe('the request of a help', () => {
  it('E06-REQ-36, D-E06-12: has the three keys, and no other', () => {
    expect(helpRequestSchema.parse(REQUEST)).toEqual(REQUEST);
    for (const key of Object.keys(REQUEST)) {
      const without = { ...REQUEST, [key]: undefined };
      expect(helpRequestSchema.safeParse(without).success, key).toBe(false);
    }
    for (const more of [{ stats: {} }, { itemId: 'baya' }, { count: 3 }]) {
      expect(helpRequestSchema.safeParse({ ...REQUEST, ...more }).success).toBe(false);
    }
  });

  it('E06-REQ-37: is of one of three kinds', () => {
    for (const kind of ['feed', 'clean', 'cheer']) {
      expect(helpRequestSchema.safeParse({ ...REQUEST, kind }).success, kind).toBe(true);
    }
    for (const kind of ['play', 'heal', 'sleep', 'wake', 'warm', 'Feed', '', null, 1]) {
      expect(helpRequestSchema.safeParse({ ...REQUEST, kind }).success, `${kind}`).toBe(false);
    }
  });
});

describe('the answer of a help', () => {
  it('E06-REQ-36: is that of the contract, without what its owner can do', () => {
    expect(helpResponseSchema.parse(RESPONSE)).toEqual(RESPONSE);
    const carogotchi = { ...RESPONSE.carogotchi, actions: { warm: 'egg' } };
    expect(helpResponseSchema.parse({ ...RESPONSE, carogotchi, more: 1 })).toEqual(RESPONSE);
  });

  it('E06-REQ-46: tells whether it has healed, and by whom', () => {
    const healed = (by: string) => ({
      ...RESPONSE,
      transitions: [{ type: 'carogotchi.recovered', occurredAt: RESPONSE.serverNow, by }],
    });
    expect(helpResponseSchema.parse(healed('help'))).toEqual(healed('help'));
    expect(helpResponseSchema.safeParse(healed('somebody')).success).toBe(false);
  });
});

const { kind: _, ...SENDER } = REQUEST;

describe('a gift', () => {
  const GIFT = { ...SENDER, itemId: 'invented' };

  it('E06-REQ-62, D-E06-12: its request has the three keys, and no other', () => {
    expect(giftRequestSchema.parse(GIFT)).toEqual(GIFT);
    for (const key of Object.keys(GIFT)) {
      expect(giftRequestSchema.safeParse({ ...GIFT, [key]: undefined }).success, key).toBe(false);
    }
    for (const more of [{ quantity: 2 }, { applied: true }, { effect: {} }, { message: 'hola' }]) {
      expect(giftRequestSchema.safeParse({ ...GIFT, ...more }).success).toBe(false);
    }
    expect(giftRequestSchema.safeParse({ ...GIFT, itemId: 'Not an id' }).success).toBe(false);
  });

  it('E06-REQ-62, E06-REQ-64: its answer is that of a help, with whether it has acted', () => {
    const answer = {
      ...RESPONSE,
      transitions: [{ type: 'carogotchi.recovered', occurredAt: RESPONSE.serverNow, by: 'gift' }],
      applied: true,
    };
    expect(giftResponseSchema.parse(answer)).toEqual(answer);
    expect(giftResponseSchema.safeParse(RESPONSE).success).toBe(false);
  });
});

describe('an Emote', () => {
  const EMOTE = { ...SENDER, emoteId: 'animo' };

  it('E06-REQ-73, E06-REQ-75: its request has the three keys, and no text', () => {
    expect(emoteRequestSchema.parse(EMOTE)).toEqual(EMOTE);
    for (const key of Object.keys(EMOTE)) {
      expect(emoteRequestSchema.safeParse({ ...EMOTE, [key]: undefined }).success, key).toBe(false);
    }
    expect(emoteRequestSchema.safeParse({ ...EMOTE, text: 'hola' }).success).toBe(false);
  });

  it('E06-REQ-75: is one of the six ids, letter by letter', () => {
    for (const emoteId of emoteIdSchema.options) {
      expect(emoteRequestSchema.safeParse({ ...EMOTE, emoteId }).success, emoteId).toBe(true);
    }
    for (const emoteId of ['Hola', 'hola ', '¡Ánimo!', 'Te echo de menos', '', null, ['hola']]) {
      expect(emoteRequestSchema.safeParse({ ...EMOTE, emoteId }).success, `${emoteId}`).toBe(false);
    }
  });

  it('E06-REQ-73: its answer says nothing of the Carogotchi', () => {
    const { serverNow, interactions } = RESPONSE;
    expect(emoteResponseSchema.parse(RESPONSE)).toEqual({ serverNow, interactions });
  });
});

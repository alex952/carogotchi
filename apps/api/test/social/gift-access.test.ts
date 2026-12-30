/**
 * «Who may give and send, and to whom» of CONTRACTS-6.3.md (R74 and R76), and what a request says (R72,
 * R77 and R78): anybody gives and sends to the Carogotchi of anybody else, nobody to their own, and no
 * role changes it.
 */
import { emoteIdSchema } from '@caromagotchi/contracts/interactions';
import { beforeEach, describe, expect, it } from 'vitest';
import { kept, setUp, type Who } from '../collection/setup';
import { answerOf } from '../support/admin';
import { expectStateChanged } from '../support/adoption';
import { type Browser, newBrowser } from '../support/browser';
import { REFUSED, refusedPhone } from '../support/carodex';
import {
  FULL,
  newCommandId,
  seedAdult,
  seedBaby,
  seedReadyEgg,
  seedResting,
  seedUsage,
} from '../support/carogotchis';
import { resetDatabase } from '../support/database';
import { signInAs } from '../support/families';
import { rowById, snapshot, snapshotExceptRenewal } from '../support/inspect';
import { seedStack } from '../support/items';
import { seedMember } from '../support/seed';
import {
  emoted,
  emoteFacts,
  gifted,
  giftFacts,
  held,
  LIMITS,
  NINE,
  pagePath,
  seedAllItems,
  seedSick,
  sendEmote,
  sendGift,
  TOYS,
  told,
  usesOf,
} from '../support/social';
import { AN_UNKNOWN_ID } from '../support/world';

beforeEach(resetDatabase);

const EVERYBODY = ['kid', 'tutor', 'admin', 'other', 'otherTutor'] as const satisfies Who[];
const OTHERS = EVERYBODY.flatMap((who) =>
  EVERYBODY.filter((owner) => owner !== who).map((owner) => [who, owner] as const),
);
const NOT_FOUND = { status: 404, code: 'not_found' };
const FORBIDDEN = { status: 403, code: 'forbidden' };
const TOY = TOYS[0] as string;

type Changes = Parameters<typeof sendEmote>[3];
/** Both commands, with something that whoever sends it has. */
const COMMANDS = [
  ['gift', (phone: Browser, id: string, more?: Changes) => sendGift(phone, id, 'baya', more)],
  ['gift of a toy', (phone: Browser, id: string, more?: Changes) => sendGift(phone, id, TOY, more)],
  ['emote', (phone: Browser, id: string, more?: Changes) => sendEmote(phone, id, 'hola', more)],
] as const;

/**
 * Everybody has one of each item, an egg, one that is sick, one that is sick and sleeps and one that
 * rests; so does one retired.
 */
async function fullClan() {
  const context = await setUp();
  const { world } = context;
  const of = async (memberId: string) => {
    await seedAllItems(memberId);
    return {
      egg: await seedReadyEgg(memberId),
      sick: await seedSick(memberId),
      asleep: await seedAdult(memberId, { asleep: 1, energy: 100, wellbeing: 'sick' }),
      resting: await seedResting(memberId, undefined, { food: 0, wellbeing: 'sick' }),
    };
  };
  return {
    ...context,
    pets: {
      kid: await of(world.kid.id),
      tutor: await of(world.tutor.id),
      admin: await of(world.admin.id),
      other: await of(world.other.id),
      otherTutor: await of(world.otherTutor.id),
      retired: await of(world.retired.id),
    },
  };
}

describe.each(COMMANDS)('whoever has not entered: %s', (_, send) => {
  it.each(REFUSED)('E06-REQ-77 (R74): %s: %i %s', async (who, status, code) => {
    const { world, pets } = await fullClan();
    const phone = await refusedPhone(world, who);
    const before = await snapshot();

    const ids = Object.values(pets).flatMap((own) => Object.values(own).map(({ id }) => id));
    for (const id of [...ids, AN_UNKNOWN_ID, 'nope']) {
      // The same for each: whether there is such a one is not told either.
      expect(await told(await send(phone, id))).toEqual({ status, code });
    }

    expect(await snapshot()).toEqual(before);
  });

  it('E06-REQ-77 (R74): with a temporary PIN, with their own and with that of another', async () => {
    const { world } = await setUp();
    const fresh = await seedMember(world.familyA.id, { name: 'Nuevo', temporaryPin: true });
    await seedAllItems(fresh.id);
    const pets = [await seedSick(fresh.id), await seedSick(world.other.id)];
    const phone = newBrowser();
    await signInAs(phone, fresh, world.codeA.id);
    const before = await snapshot();

    for (const { id } of pets) expect(await told(await send(phone, id))).toEqual(FORBIDDEN);

    expect(await snapshot()).toEqual(before);
  });

  it('E06-REQ-77 (R74): whoever is retired has no session left', async () => {
    const { world, pets, phoneOf, retire } = await fullClan();
    const phone = await phoneOf('kid');
    await retire();
    const before = await snapshot();

    const sent = await send(phone, pets.other.sick.id, { memberId: world.kid.id });

    expect(await answerOf(sent)).toBe('401 unauthenticated');
    expect(await snapshot()).toEqual(before);
  });
});

/** The rows that are not in `before`, or not as they were there. */
const changedIn = (before: readonly object[], after: readonly object[]) => {
  const known = new Set(before.map((row) => JSON.stringify(row)));
  return after.filter((row) => !known.has(JSON.stringify(row)));
};

describe('the Carogotchi of another', () => {
  it.each(OTHERS)(
    'E06-REQ-77 (R74, R76): %s gives to that of %s, from their own backpack',
    async (who, owner) => {
      const { world, pets, phoneOf } = await fullClan();
      const before = await kept();

      const answer = await gifted(await sendGift(await phoneOf(who), pets[owner].sick.id, 'baya'));

      expect(answer).toMatchObject({ applied: true, carogotchi: { ownerId: world[owner].id } });
      const after = await kept();
      expect(changedIn(before.carogotchis, after.carogotchis)).toMatchObject([
        { id: pets[owner].sick.id },
      ]);
      expect(changedIn(before.stacks, after.stacks)).toMatchObject([
        { member_id: world[who].id, item_id: 'baya', quantity: 0 },
      ]);
      expect(await giftFacts()).toMatchObject([
        {
          actor_member_id: world[who].id,
          actor_family_id: world[who].family_id,
          owner_member_id: world[owner].id,
          owner_family_id: world[owner].family_id,
        },
      ]);
      expect(await usesOf(world[who].id)).toEqual({ gift: 1 });
      expect(await usesOf(world[owner].id)).toEqual({});
    },
  );

  it.each(OTHERS)(
    'E06-REQ-77 (R74): %s sends an Emote to every one at home of %s',
    async (who, owner) => {
      const { world, pets, phoneOf } = await fullClan();
      const phone = await phoneOf(who);
      const { egg, sick, asleep, resting } = pets[owner];

      for (const { id } of [egg, sick, asleep]) await emoted(await sendEmote(phone, id));
      expect(await told(await sendEmote(phone, resting.id))).toEqual(NOT_FOUND);

      const found = await emoteFacts();
      expect(found.map((fact) => (fact as { carogotchi_id?: unknown }).carogotchi_id)).toEqual([
        egg.id,
        sick.id,
        asleep.id,
      ]);
      for (const fact of found) {
        expect(fact).toMatchObject({
          actor_member_id: world[who].id,
          actor_family_id: world[who].family_id,
          owner_member_id: world[owner].id,
          owner_family_id: world[owner].family_id,
        });
      }
      expect(await usesOf(world[who].id)).toEqual({ emote: 3 });
      expect(await usesOf(world[owner].id)).toEqual({});
    },
  );

  it.each(OTHERS)(
    'E06-REQ-66, E06-REQ-77 (R74): %s gives nothing to an egg nor to one that rests of %s, whatever the item',
    async (who, owner) => {
      const { pets, phoneOf } = await fullClan();
      const phone = await phoneOf(who);
      const before = await snapshotExceptRenewal();

      for (const itemId of NINE) {
        await expectStateChanged(await sendGift(phone, pets[owner].egg.id, itemId), 'egg');
        expect(await told(await sendGift(phone, pets[owner].resting.id, itemId))).toEqual(
          NOT_FOUND,
        );
      }

      expect(await snapshotExceptRenewal()).toEqual(before);
    },
  );

  it('E06-REQ-77 (R74): having none of their own stops nobody', async () => {
    const { world, phoneOf } = await setUp();
    const pet = await seedSick(world.other.id);
    await seedStack(world.kid.id, 'baya', 1);
    const phone = await phoneOf('kid');

    await gifted(await sendGift(phone, pet.id, 'baya'));
    await emoted(await sendEmote(phone, pet.id));

    expect(await usesOf(world.kid.id)).toEqual({ gift: 1, emote: 1 });
  });
});

describe.each(COMMANDS)('what does not exist for whoever asks: %s', (_, send) => {
  it.each(EVERYBODY)('E06-REQ-77 (R74): for %s one of a retired Member', async (who) => {
    const { pets, phoneOf } = await fullClan();
    const phone = await phoneOf(who);
    const before = await snapshot();

    for (const { id } of Object.values(pets.retired)) {
      expect(await told(await send(phone, id))).toEqual(NOT_FOUND);
    }

    expect(await snapshot()).toEqual(before);
  });

  it.each(EVERYBODY)(
    'E06-REQ-77 (R74): for %s an id of nothing, or of something else',
    async (who) => {
      const { world, phoneOf } = await fullClan();
      const phone = await phoneOf(who);
      const before = await snapshot();

      const { other, familyB } = world;
      for (const id of [AN_UNKNOWN_ID, 'nope', '0', '%27%20OR%201%3D1', other.id, familyB.id]) {
        expect(await told(await send(phone, id)), id).toEqual(NOT_FOUND);
      }

      expect(await snapshot()).toEqual(before);
    },
  );

  it('E06-REQ-77 (D-E06-84): one of a Species without content', async () => {
    const { world, phoneOf } = await setUp();
    const lost = [
      await seedSick(world.other.id, { species_id: 'no-such-species' }),
      await seedReadyEgg(world.other.id, { species_id: 'no-such-species' }),
    ];
    for (const who of ['kid', 'admin', 'otherTutor'] as const) {
      await seedAllItems(world[who].id);
      const phone = await phoneOf(who);
      const before = await snapshotExceptRenewal();

      for (const { id } of lost) expect(await told(await send(phone, id)), who).toEqual(NOT_FOUND);

      expect(await snapshotExceptRenewal()).toEqual(before);
    }
  });

  it('E06-REQ-77 (R74): it comes and goes with its owner', async () => {
    const { world, clock, phoneOf, retire, reactivate } = await setUp();
    const pet = await seedSick(world.kid.id);
    await seedAllItems(world.other.id);
    await retire();
    expect(await answerOf(await send(await phoneOf('other'), pet.id))).toBe('404 not_found');

    clock.advance(1000);
    await reactivate();

    expect((await send(await phoneOf('other'), pet.id)).status).toBe(200);
  });
});

describe.each(COMMANDS)('their own: %s', (_, send) => {
  it.each(EVERYBODY)('E06-REQ-77 (R74): %s, none of theirs, at home or resting', async (who) => {
    const { world, pets, phoneOf } = await fullClan();
    const phone = await phoneOf(who);
    const before = await snapshot();

    for (const pet of Object.values(pets[who])) {
      // Nor saying that it is the screen of somebody else.
      for (const memberId of [world[who].id, world.retired.id]) {
        expect(await told(await send(phone, pet.id, { memberId })), String(pet.stage)).toEqual(
          FORBIDDEN,
        );
      }
    }

    expect(await snapshot()).toEqual(before);
  });

  it('E06-REQ-77 (R77, R78): also without uses left', async () => {
    const { world, pets, phoneOf } = await fullClan();
    await seedUsage(world.kid.id, LIMITS.gift, undefined, 'gift');
    await seedUsage(world.kid.id, LIMITS.emote, undefined, 'emote');

    expect(await told(await send(await phoneOf('kid'), pets.kid.sick.id))).toEqual(FORBIDDEN);
  });
});

describe('whose screen it is', () => {
  it.each(COMMANDS.flatMap(([name, send]) => EVERYBODY.map((who) => [name, who, send] as const)))(
    'E06-REQ-77 (R76, D-E06-12): %s of %s with the `memberId` of somebody else does nothing',
    async (_, who, send) => {
      const { world, pets, phoneOf } = await fullClan();
      const owner = who === 'other' ? 'kid' : 'other';
      const phone = await phoneOf(who);
      const before = await snapshotExceptRenewal();

      const others = EVERYBODY.filter((one) => one !== who).map((one) => world[one].id);
      for (const memberId of [...others, world.retired.id, AN_UNKNOWN_ID]) {
        expect(await told(await send(phone, pets[owner].sick.id, { memberId }))).toEqual(FORBIDDEN);
      }

      expect(await snapshotExceptRenewal()).toEqual(before);
    },
  );

  it('E06-REQ-77 (R76): who acts, and whose item it is, come from the session, whatever else is said', async () => {
    const { world, pets, phoneOf } = await fullClan();
    const phone = await phoneOf('kid');
    const { id } = pets.other.sick;
    const query = `?memberId=${world.tutor.id}&id=${pets.admin.sick.id}`;
    const common = { memberId: world.kid.id };

    await gifted(
      await phone.post(`${pagePath(id)}/gift${query}`, {
        ...common,
        commandId: newCommandId(),
        itemId: 'baya',
      }),
    );
    await emoted(
      await phone.post(`${pagePath(id)}/emote${query}`, {
        ...common,
        commandId: newCommandId(),
        emoteId: 'risa',
      }),
    );

    for (const fact of [...(await giftFacts()), ...(await emoteFacts())]) {
      expect(fact).toMatchObject({
        actor_member_id: world.kid.id,
        carogotchi_id: id,
        owner_member_id: world.other.id,
      });
    }
    expect(await held(world.kid.id)).toMatchObject({ baya: 0 });
    for (const who of ['tutor', 'admin', 'other'] as const) {
      expect(await held(world[who].id), who).toMatchObject({ baya: 1 });
    }
    expect(await rowById('carogotchis', pets.admin.sick.id)).toEqual(pets.admin.sick);
  });
});

describe('what a request says', () => {
  const COMMON = { commandId: newCommandId(), memberId: AN_UNKNOWN_ID };
  const GIFT = { ...COMMON, itemId: 'baya' };
  const EMOTE = { ...COMMON, emoteId: 'hola' };
  const without = (body: object, key: string) => ({ ...body, [key]: undefined });

  it.each<['gift' | 'emote', string, object, string[]]>([
    ['gift', 'no `itemId`', without(GIFT, 'itemId'), ['itemId']],
    ['gift', 'an `itemId` that is no id', { ...GIFT, itemId: 'Una baya' }, ['itemId']],
    ['gift', 'two items', { ...GIFT, itemId: ['baya', 'sopa'] }, ['itemId']],
    ['gift', 'no `memberId`', without(GIFT, 'memberId'), ['memberId']],
    ['gift', 'no `commandId`', without(GIFT, 'commandId'), ['commandId']],
    ['gift', 'a `commandId` that is no UUID', { ...GIFT, commandId: 'nope' }, ['commandId']],
    ['gift', 'an amount', { ...GIFT, quantity: 3 }, ['quantity']],
    ['gift', 'an owner', { ...GIFT, ownerId: AN_UNKNOWN_ID }, ['ownerId']],
    ['gift', 'a text', { ...GIFT, message: 'hola' }, ['message']],
    ['gift', 'an Emote', { ...GIFT, emoteId: 'hola' }, ['emoteId']],
    ['emote', 'no `emoteId`', without(EMOTE, 'emoteId'), ['emoteId']],
    ['emote', 'no `memberId`', without(EMOTE, 'memberId'), ['memberId']],
    ['emote', 'no `commandId`', without(EMOTE, 'commandId'), ['commandId']],
    ['emote', 'a `commandId` that is no UUID', { ...EMOTE, commandId: 'nope' }, ['commandId']],
    ['emote', 'a text beside it', { ...EMOTE, text: 'hola' }, ['text']],
    ['emote', 'an item', { ...EMOTE, itemId: 'baya' }, ['itemId']],
    // Any text in its place (INV-4).
    ...['adios', 'Hola', 'hola ', '¡Ánimo!', 'Te echo de menos', '👋', '', '<b>hola</b>'].map(
      (emoteId): ['emote', string, object, string[]] => [
        'emote',
        `«${emoteId}»`,
        { ...EMOTE, emoteId },
        ['emoteId'],
      ],
    ),
    ['emote', 'two of them', { ...EMOTE, emoteId: ['hola', 'risa'] }, ['emoteId']],
    ['emote', 'nothing', { ...EMOTE, emoteId: null }, ['emoteId']],
  ])(
    'E06-REQ-62, E06-REQ-75 (R77, R78): %s, %s: validation_failed, before the session',
    async (route, _, body, fields) => {
      const { pets, phoneOf } = await fullClan();
      const phones = [await phoneOf('kid'), await phoneOf('other'), newBrowser()];
      const before = await snapshot();

      for (const phone of phones) {
        for (const id of [pets.other.sick.id, pets.other.egg.id, AN_UNKNOWN_ID]) {
          expect(await told(await phone.post(`${pagePath(id)}/${route}`, body))).toEqual({
            status: 422,
            code: 'validation_failed',
            details: { fields },
          });
        }
      }

      expect(await snapshot(), 'not even the session is renewed').toEqual(before);
    },
  );

  it('E06-REQ-75: the control: the six that there are get past the body', async () => {
    const { phoneOf } = await setUp();
    const phone = await phoneOf('kid');
    for (const emoteId of emoteIdSchema.options) {
      expect(await told(await sendEmote(phone, AN_UNKNOWN_ID, emoteId)), emoteId).toEqual(
        NOT_FOUND,
      );
    }
  });

  it.each([
    ['gift', GIFT, { itemId: 'Una baya' }],
    ['emote', EMOTE, { emoteId: 'adios' }],
  ])(
    'AD-14 (R77, R78): %s from another site is refused, before its body is read',
    async (route, body, wrong) => {
      const { world, pets, phoneOf } = await fullClan();
      const phone = await phoneOf('kid');
      const before = await snapshot();

      for (const changes of [{}, wrong]) {
        const sent = await phone.post(
          `${pagePath(pets.other.sick.id)}/${route}`,
          { ...body, memberId: world.kid.id, ...changes },
          { origin: 'https://example.com' },
        );
        expect(sent.status).toBe(403);
      }

      expect(await snapshot()).toEqual(before);
    },
  );
});

describe('several reasons at once', () => {
  it.each(COMMANDS)(
    'E06-REQ-77 (R77, R78): %s: the permission goes before `memberId`',
    async (_, send) => {
      const { world, pets, phoneOf } = await fullClan();
      const phone = await phoneOf('kid');

      for (const id of [pets.other.resting.id, pets.retired.sick.id, AN_UNKNOWN_ID]) {
        const sent = await send(phone, id, { memberId: world.tutor.id });
        expect(await told(sent)).toEqual(NOT_FOUND);
      }
    },
  );

  it('E06-REQ-77 (R77, R78): and `memberId`, before all that comes after it', async () => {
    const { world, pets, phoneOf } = await fullClan();
    const full = await seedBaby(world.other.id, FULL);
    await seedUsage(world.kid.id, LIMITS.gift, undefined, 'gift');
    await seedUsage(world.kid.id, LIMITS.emote, undefined, 'emote');
    const phone = await phoneOf('kid');
    const ofAnother = { memberId: world.tutor.id };

    for (const { id } of [pets.other.egg, pets.other.asleep, full, pets.other.sick]) {
      // `no-such-item` is refused by the content, and there are no units of it.
      for (const itemId of ['baya', 'tirita', 'pelota', 'no-such-item']) {
        expect(await told(await sendGift(phone, id, itemId, ofAnother))).toEqual(FORBIDDEN);
      }
      expect(await told(await sendEmote(phone, id, 'hola', ofAnother))).toEqual(FORBIDDEN);
    }
  });
});

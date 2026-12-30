/**
 * «Who may help whom» of CONTRACTS-6.2.md (R12 to R14): anybody helps the Carogotchi of anybody else,
 * nobody helps their own, and no role changes it.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { kept, setUp, type Who } from '../collection/setup';
import { answerOf } from '../support/admin';
import { expectStateChanged } from '../support/adoption';
import { newBrowser } from '../support/browser';
import { REFUSED, refusedPhone } from '../support/carodex';
import {
  FULL,
  newCommandId,
  seedAdult,
  seedBaby,
  seedCarogotchi,
  seedReadyEgg,
  seedResting,
  seedUsage,
} from '../support/carogotchis';
import { resetDatabase } from '../support/database';
import { signInAs } from '../support/families';
import { rowById, snapshot, snapshotExceptRenewal } from '../support/inspect';
import { seedMember } from '../support/seed';
import {
  helped,
  helpFacts,
  KINDS,
  LIMITS,
  pagePath,
  seedNeedy,
  seedSick,
  sendHelp,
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

/** Everybody has an egg, one that is sick, one that sleeps and one that rests; so does one retired. */
async function fullClan() {
  const context = await setUp();
  const { world } = context;
  const of = async (memberId: string) => ({
    egg: await seedReadyEgg(memberId),
    sick: await seedSick(memberId),
    asleep: await seedAdult(memberId, { asleep: 1, energy: 100, wellbeing: 'sick' }),
    resting: await seedResting(memberId, undefined, { food: 0, wellbeing: 'sick' }),
  });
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

describe('whoever has not entered', () => {
  it.each(REFUSED)('E06-REQ-38 (R12): %s: %i %s', async (who, status, code) => {
    const { world, pets } = await fullClan();
    const phone = await refusedPhone(world, who);
    const before = await snapshot();

    const ids = [...Object.values(pets).flatMap((own) => Object.values(own).map(({ id }) => id))];
    for (const id of [...ids, AN_UNKNOWN_ID, 'nope']) {
      // The same for each: whether there is such a one is not told either.
      expect(await told(await sendHelp(phone, id))).toEqual({ status, code });
    }

    expect(await snapshot()).toEqual(before);
  });

  it('E06-REQ-38 (R12): with a temporary PIN, with their own and with that of another', async () => {
    const { world } = await setUp();
    const fresh = await seedMember(world.familyA.id, { name: 'Nuevo', temporaryPin: true });
    const pets = [await seedSick(fresh.id), await seedSick(world.other.id)];
    const phone = newBrowser();
    await signInAs(phone, fresh, world.codeA.id);
    const before = await snapshot();

    for (const { id } of pets) {
      expect(await answerOf(await sendHelp(phone, id))).toBe('403 forbidden');
    }

    expect(await snapshot()).toEqual(before);
  });

  it('E06-REQ-38 (R12): whoever is retired has no session left', async () => {
    const { world, pets, phoneOf, retire } = await fullClan();
    const phone = await phoneOf('kid');
    await retire();
    const before = await snapshot();

    const sent = await sendHelp(phone, pets.other.sick.id, 'feed', { memberId: world.kid.id });

    expect(await answerOf(sent)).toBe('401 unauthenticated');
    expect(await snapshot()).toEqual(before);
  });
});

describe('the Carogotchi of another', () => {
  it.each(OTHERS)('E06-REQ-38 (R12): %s helps that of %s', async (who, owner) => {
    const { world, pets, phoneOf } = await fullClan();
    const phone = await phoneOf(who);
    const before = await kept();

    for (const kind of KINDS.slice(0, 2))
      await helped(await sendHelp(phone, pets[owner].sick.id, kind));

    const after = await kept();
    const changed = after.carogotchis.filter(
      (row) => !before.carogotchis.some((one) => JSON.stringify(one) === JSON.stringify(row)),
    );
    expect(changed.map(({ id }) => id)).toEqual([pets[owner].sick.id]);
    expect(await helpFacts()).toHaveLength(2);
    for (const fact of await helpFacts()) {
      expect(fact).toMatchObject({
        actor_member_id: world[who].id,
        actor_family_id: world[who].family_id,
        owner_member_id: world[owner].id,
        owner_family_id: world[owner].family_id,
      });
    }
    expect(await usesOf(world[who].id)).toEqual({ help: 2 });
    expect(await usesOf(world[owner].id)).toEqual({});
  });

  it.each(OTHERS)(
    'E06-REQ-28, E06-REQ-38 (R12): %s and an egg, one that sleeps and one that rests of %s',
    async (who, owner) => {
      const { pets, phoneOf } = await fullClan();
      const phone = await phoneOf(who);
      const before = await snapshotExceptRenewal();

      for (const kind of KINDS) {
        await expectStateChanged(await sendHelp(phone, pets[owner].egg.id, kind), 'egg');
        await expectStateChanged(await sendHelp(phone, pets[owner].asleep.id, kind), 'asleep');
        expect(await told(await sendHelp(phone, pets[owner].resting.id, kind))).toEqual(NOT_FOUND);
      }

      expect(await snapshotExceptRenewal()).toEqual(before);
    },
  );

  it.each(EVERYBODY)(
    'E06-REQ-38, E06-REQ-60 (R12): for %s one of a retired Member does not exist',
    async (who) => {
      const { pets, phoneOf } = await fullClan();
      const phone = await phoneOf(who);
      const before = await snapshot();

      for (const { id } of Object.values(pets.retired)) {
        expect(await told(await sendHelp(phone, id))).toEqual(NOT_FOUND);
      }

      expect(await snapshot()).toEqual(before);
    },
  );

  it.each(EVERYBODY)(
    'E06-REQ-38 (R12): for %s an id of nothing, or of something else',
    async (who) => {
      const { world, phoneOf } = await fullClan();
      const phone = await phoneOf(who);
      const before = await snapshot();

      const { other, familyB } = world;
      for (const id of [AN_UNKNOWN_ID, 'nope', '0', '%27%20OR%201%3D1', other.id, familyB.id]) {
        expect(await told(await sendHelp(phone, id)), id).toEqual(NOT_FOUND);
      }

      expect(await snapshot()).toEqual(before);
    },
  );

  it('E06-REQ-38 (D-E06-54): one of a Species without content does not exist', async () => {
    const { world, phoneOf } = await setUp();
    const lost = await seedSick(world.other.id, { species_id: 'no-such-species' });
    const before = await snapshotExceptRenewal();

    for (const who of ['kid', 'admin', 'otherTutor'] as const) {
      expect(await told(await sendHelp(await phoneOf(who), lost.id)), who).toEqual(NOT_FOUND);
    }

    const { sessions: _, device_passes: __, ...after } = await snapshotExceptRenewal();
    expect(before).toMatchObject(after);
  });

  it('E06-REQ-38 (R13): having none of their own stops nobody', async () => {
    const { world, phoneOf } = await setUp();
    const pet = await seedSick(world.other.id);

    await helped(await sendHelp(await phoneOf('kid'), pet.id));

    expect(await usesOf(world.kid.id)).toEqual({ help: 1 });
  });

  it('E06-REQ-38 (R12): it comes and goes with its owner', async () => {
    const { world, clock, phoneOf, retire, reactivate } = await setUp();
    const pet = await seedSick(world.kid.id);
    await retire();
    expect(await answerOf(await sendHelp(await phoneOf('other'), pet.id))).toBe('404 not_found');

    clock.advance(1000);
    await reactivate();

    await helped(await sendHelp(await phoneOf('other'), pet.id));
  });
});

describe('their own', () => {
  it.each(EVERYBODY)('E06-REQ-38, E06-REQ-60 (R12): %s helps none of theirs', async (who) => {
    const { pets, phoneOf } = await fullClan();
    const phone = await phoneOf(who);
    const before = await snapshot();

    for (const pet of Object.values(pets[who])) {
      for (const kind of KINDS) {
        expect(await told(await sendHelp(phone, pet.id, kind)), String(pet.stage)).toEqual({
          status: 403,
          code: 'forbidden',
        });
      }
    }

    expect(await snapshot()).toEqual(before);
  });
});

describe('whose screen it is', () => {
  it.each(EVERYBODY)(
    'E06-REQ-38 (R14, D-E06-12): %s with the `memberId` of somebody else does nothing',
    async (who) => {
      const { world, pets, phoneOf } = await fullClan();
      const owner = who === 'other' ? 'kid' : 'other';
      const phone = await phoneOf(who);
      const before = await snapshotExceptRenewal();

      const others = EVERYBODY.filter((one) => one !== who).map((one) => world[one].id);
      for (const memberId of [...others, world.retired.id, AN_UNKNOWN_ID]) {
        const sent = await sendHelp(phone, pets[owner].sick.id, 'feed', { memberId });
        expect(await told(sent)).toEqual({ status: 403, code: 'forbidden' });
      }

      expect(await snapshotExceptRenewal()).toEqual(before);
    },
  );

  it('E06-REQ-38 (R14): who acts comes from the session, whatever else is said', async () => {
    const { world, pets, phoneOf } = await fullClan();
    const phone = await phoneOf('kid');
    const { id } = pets.other.sick;

    await helped(
      await phone.post(`${pagePath(id)}/help?memberId=${world.tutor.id}&id=${pets.admin.sick.id}`, {
        commandId: newCommandId(),
        memberId: world.kid.id,
        kind: 'feed',
      }),
    );

    expect(await helpFacts()).toMatchObject([
      { actor_member_id: world.kid.id, carogotchi_id: id, owner_member_id: world.other.id },
    ]);
    expect(await rowById('carogotchis', pets.admin.sick.id)).toEqual(pets.admin.sick);
  });
});

describe('what a request says', () => {
  const GOOD = { commandId: newCommandId(), memberId: AN_UNKNOWN_ID, kind: 'feed' };

  it.each<[string, object, string[]]>([
    ['«play»', { ...GOOD, kind: 'play' }, ['kind']],
    ['«heal»', { ...GOOD, kind: 'heal' }, ['kind']],
    ['«sleep»', { ...GOOD, kind: 'sleep' }, ['kind']],
    ['no kind', { ...GOOD, kind: undefined }, ['kind']],
    ['no `memberId`', { ...GOOD, memberId: undefined }, ['memberId']],
    ['no `commandId`', { ...GOOD, commandId: undefined }, ['commandId']],
    ['a `commandId` that is no UUID', { ...GOOD, commandId: 'nope' }, ['commandId']],
    ['an amount', { ...GOOD, food: 7200 }, ['food']],
    ['an item', { ...GOOD, itemId: 'baya' }, ['itemId']],
    ['an owner', { ...GOOD, ownerId: AN_UNKNOWN_ID }, ['ownerId']],
  ])('E06-REQ-37 (R15): %s is validation_failed, before the session', async (_, body, fields) => {
    const { pets, phoneOf } = await fullClan();
    const phones = [await phoneOf('kid'), await phoneOf('other'), newBrowser()];
    const before = await snapshot();

    for (const phone of phones) {
      for (const id of [pets.other.sick.id, pets.other.egg.id, AN_UNKNOWN_ID]) {
        expect(await told(await phone.post(`${pagePath(id)}/help`, body))).toEqual({
          status: 422,
          code: 'validation_failed',
          details: { fields },
        });
      }
    }

    expect(await snapshot(), 'not even the session is renewed').toEqual(before);
  });

  it('AD-14 (R15): one from another site is refused, before its body is read', async () => {
    const { world, pets, phoneOf } = await fullClan();
    const phone = await phoneOf('kid');
    const before = await snapshot();

    for (const kind of ['feed', 'play']) {
      const sent = await phone.post(
        `${pagePath(pets.other.sick.id)}/help`,
        { ...GOOD, memberId: world.kid.id, kind },
        { origin: 'https://example.com' },
      );
      expect(sent.status).toBe(403);
    }

    expect(await snapshot()).toEqual(before);
  });
});

describe('several reasons at once', () => {
  it('E06-REQ-43 (R15): the permission goes before `memberId`, and `memberId` before the rules and the limit', async () => {
    const { world, pets, phoneOf } = await fullClan();
    const full = await seedBaby(world.other.id, FULL);
    await seedUsage(world.kid.id, LIMITS.help, undefined, 'help');
    const phone = await phoneOf('kid');
    const ofAnother = { memberId: world.tutor.id };

    for (const id of [pets.other.resting.id, pets.retired.sick.id, AN_UNKNOWN_ID]) {
      expect(await answerOf(await sendHelp(phone, id, 'feed', ofAnother))).toBe('404 not_found');
    }
    for (const id of [pets.other.egg.id, pets.other.asleep.id, full.id, pets.other.sick.id]) {
      expect(await answerOf(await sendHelp(phone, id, 'feed', ofAnother))).toBe('403 forbidden');
    }
  });

  it('E06-REQ-43 (R12): one of their own is forbidden, also without uses left', async () => {
    const { world, phoneOf } = await setUp();
    const pets = [await seedCarogotchi(world.kid.id), await seedNeedy(world.kid.id)];
    await seedUsage(world.kid.id, LIMITS.help, undefined, 'help');
    const phone = await phoneOf('kid');

    for (const { id } of pets) {
      expect(await answerOf(await sendHelp(phone, id))).toBe('403 forbidden');
    }
  });
});

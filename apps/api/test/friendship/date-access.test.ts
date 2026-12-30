/**
 * «Who may, and with whom» of CONTRACTS-7.1.md (R145 to R148), and what a request says: anybody has a
 * date with the Carogotchi of anybody else, nobody with their own, only with one of theirs as the one
 * that goes, and no role changes it.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { setUp, type Who } from '../collection/setup';
import { newBrowser } from '../support/browser';
import { REFUSED, refusedPhone } from '../support/carodex';
import {
  newCommandId,
  seedAdult,
  seedBaby,
  seedReadyEgg,
  seedResting,
  seedUsage,
} from '../support/carogotchis';
import { resetDatabase } from '../support/database';
import { signInAs } from '../support/families';
import {
  dated,
  dateFacts,
  everythingKept,
  expectRefusedAs,
  FORBIDDEN,
  friendships,
  invalid,
  NOT_FOUND,
  neighbours,
  pairOf,
  ROOMY,
  SPENT,
  sendDate,
  stateChanged,
} from '../support/friendship';
import { rowById, snapshot } from '../support/inspect';
import { seedMember } from '../support/seed';
import { LIMITS, pagePath, seedSick, told, usesOf } from '../support/social';
import { AN_UNKNOWN_ID } from '../support/world';

beforeEach(resetDatabase);

const EVERYBODY = ['kid', 'tutor', 'admin', 'other', 'otherTutor'] as const satisfies Who[];
const OTHERS = EVERYBODY.flatMap((who) =>
  EVERYBODY.filter((owner) => owner !== who).map((owner) => [who, owner] as const),
);
/** An owner of the other Family, or of the same one: whoever is not `who`. */
const somebodyElse = (who: (typeof EVERYBODY)[number]) => (who === 'other' ? 'kid' : 'other');

const HIDDEN = invalid('withCarogotchiId');

/**
 * Everybody has one that can go, an egg, one that is sick, one that sleeps and one that rests; so does
 * one retired.
 */
async function fullClan() {
  const context = await setUp();
  const { world } = context;
  const of = async (memberId: string) => ({
    ready: await seedBaby(memberId, ROOMY),
    egg: await seedReadyEgg(memberId),
    sick: await seedSick(memberId),
    asleep: await seedAdult(memberId, { asleep: 1, energy: 100 }),
    resting: await seedResting(memberId),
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

describe('whoever has not entered (R145)', () => {
  it.each(REFUSED)('E07-REQ-11: %s: %i %s', async (who, status, code) => {
    const { world, pets } = await fullClan();
    const phone = await refusedPhone(world, who);
    const before = await snapshot();

    const ids = Object.values(pets).flatMap((own) => Object.values(own).map(({ id }) => id));
    for (const id of [...ids, AN_UNKNOWN_ID, 'nope']) {
      // The same for each: whether there is such a one is not told either.
      expect(await told(await sendDate(phone, id, pets.kid.ready.id))).toEqual({ status, code });
    }

    expect(await snapshot()).toEqual(before);
  });

  it('E07-REQ-11: with a temporary PIN, also with one of their own that could go', async () => {
    const { world } = await setUp();
    const fresh = await seedMember(world.familyA.id, { name: 'Nuevo', temporaryPin: true });
    const [own, pet] = [await seedBaby(fresh.id, ROOMY), await seedBaby(world.other.id, ROOMY)];
    const phone = newBrowser();
    await signInAs(phone, fresh, world.codeA.id);
    const before = await snapshot();

    expect(await told(await sendDate(phone, pet.id, own.id))).toEqual(FORBIDDEN);
    expect(await told(await sendDate(phone, own.id, own.id))).toEqual(FORBIDDEN);

    expect(await snapshot()).toEqual(before);
  });

  it('E07-REQ-11: whoever is retired has no session left', async () => {
    const { world, pets, phoneOf, retire } = await fullClan();
    const phone = await phoneOf('kid');
    await retire();
    const before = await snapshot();

    const sent = await sendDate(phone, pets.other.ready.id, pets.kid.ready.id, {
      memberId: world.kid.id,
    });

    expect(await told(sent)).toEqual({ status: 401, code: 'unauthenticated' });
    expect(await snapshot()).toEqual(before);
  });
});

describe('the Carogotchi of another (R145)', () => {
  it.each(OTHERS)('E07-REQ-11: %s has a date with that of %s', async (who, owner) => {
    const { world, pets, phoneOf } = await fullClan();
    const [mine, visited] = [pets[who].ready, pets[owner].ready];
    const untouched = (id: unknown) => id !== mine.id && id !== visited.id;
    const before = await everythingKept();

    const answer = await dated(await sendDate(await phoneOf(who), visited.id, mine.id));

    const cross = world[who].family_id !== world[owner].family_id;
    expect(answer).toMatchObject({
      carogotchi: { id: visited.id, ownerId: world[owner].id },
      own: { id: mine.id, ownerId: world[who].id },
      friendship: { points: 2, crossFamily: cross, nextEggAt: cross ? 20 : null },
    });
    expect(await friendships()).toMatchObject([
      { ...pairOf(mine, visited), cross_family: cross ? 1 : 0, points: 2 },
    ]);
    expect(await dateFacts()).toMatchObject([
      {
        actor_member_id: world[who].id,
        actor_family_id: world[who].family_id,
        owner_member_id: world[owner].id,
        owner_family_id: world[owner].family_id,
        carogotchi_id: visited.id,
        other_carogotchi_id: mine.id,
      },
    ]);
    expect(await usesOf(world[who].id)).toEqual({ date: 1 });
    expect(await usesOf(world[owner].id), 'its owner spends nothing').toEqual({});
    const after = await everythingKept();
    expect(
      after.carogotchis.filter(({ id }) => untouched(id)),
      'and no other one',
    ).toEqual(before.carogotchis.filter(({ id }) => untouched(id)));
  });

  it.each(OTHERS)('E07-REQ-12, E07-REQ-15: %s and the others of %s', async (who, owner) => {
    const { pets, phoneOf } = await fullClan();
    const phone = await phoneOf(who);
    const send = (id: string) => () => sendDate(phone, id, pets[who].ready.id);

    await expectRefusedAs(send(pets[owner].egg.id), stateChanged('egg'));
    await expectRefusedAs(send(pets[owner].asleep.id), stateChanged('asleep'));
    await expectRefusedAs(send(pets[owner].resting.id), NOT_FOUND);
    // The control: one that is sick can be visited.
    await dated(await send(pets[owner].sick.id)());
  });
});

describe('what does not exist for whoever asks (R145)', () => {
  it.each(EVERYBODY)('E07-REQ-12: for %s one of a retired Member', async (who) => {
    const { pets, phoneOf } = await fullClan();
    const phone = await phoneOf(who);

    for (const { id } of Object.values(pets.retired)) {
      await expectRefusedAs(() => sendDate(phone, id, pets[who].ready.id), NOT_FOUND);
    }
  });

  it.each(EVERYBODY)('E07-REQ-12: for %s an id of nothing, or of something else', async (who) => {
    const { world, pets, phoneOf } = await fullClan();
    const phone = await phoneOf(who);
    const { other, familyB } = world;

    for (const id of [AN_UNKNOWN_ID, 'nope', '0', '%27%20OR%201%3D1', other.id, familyB.id]) {
      await expectRefusedAs(() => sendDate(phone, id, pets[who].ready.id), NOT_FOUND, id);
    }
  });

  it('E07-REQ-12 (D-E06-54): one of a Species without content', async () => {
    const { world, pets, phoneOf } = await fullClan();
    const lost = [
      await seedSick(world.other.id, { species_id: 'no-such-species' }),
      await seedReadyEgg(world.other.id, { species_id: 'no-such-species' }),
    ];
    for (const who of ['kid', 'admin', 'otherTutor'] as const) {
      const phone = await phoneOf(who);
      for (const { id } of lost) {
        await expectRefusedAs(() => sendDate(phone, id, pets[who].ready.id), NOT_FOUND, who);
      }
    }
  });

  it('E07-REQ-12: it comes and goes with its owner', async () => {
    const { world, clock, phoneOf, retire, reactivate } = await setUp();
    const visited = await seedBaby(world.kid.id, ROOMY);
    const mine = await seedBaby(world.other.id, ROOMY);
    await retire();
    const before = await phoneOf('other');
    await expectRefusedAs(() => sendDate(before, visited.id, mine.id), NOT_FOUND);

    clock.advance(1000);
    await reactivate();

    await dated(await sendDate(await phoneOf('other'), visited.id, mine.id));
  });
});

describe('their own as the visited one (R145)', () => {
  it.each(EVERYBODY)('E07-REQ-11: %s, none of theirs, at home or resting', async (who) => {
    const { world, pets, phoneOf } = await fullClan();
    const phone = await phoneOf(who);
    const second = await seedBaby(world[who].id, ROOMY);
    const theirs = pets[somebodyElse(who)].ready.id;

    for (const { id } of [...Object.values(pets[who]), second]) {
      // With itself, with another of theirs and with that of somebody else, whichever screen it is.
      for (const withId of [id, pets[who].ready.id, theirs]) {
        for (const memberId of [world[who].id, world.retired.id]) {
          await expectRefusedAs(() => sendDate(phone, id, withId, { memberId }), FORBIDDEN);
        }
      }
    }
  });
});

describe('the one that goes (R146, R147)', () => {
  it.each(EVERYBODY)(
    'E07-REQ-13: %s: what is not there is told as what is hidden, all of them the same',
    async (who) => {
      const { world, pets, phoneOf } = await fullClan();
      const phone = await phoneOf(who);
      const owner = somebodyElse(who);
      const lost = { species_id: 'no-such-species' };
      const withIds = {
        'of another, resting': pets[owner].resting.id,
        'of a retired Member': pets.retired.ready.id,
        'of a retired Member, resting': pets.retired.resting.id,
        'of nobody': AN_UNKNOWN_ID,
        'of somebody that is no Carogotchi': world[owner].id,
        'of another, without content': (await seedBaby(world[owner].id, lost)).id,
        'own, without content': (await seedBaby(world[who].id, lost)).id,
      };

      for (const [what, withId] of Object.entries(withIds)) {
        await expectRefusedAs(() => sendDate(phone, pets[owner].ready.id, withId), HIDDEN, what);
      }
    },
  );

  it.each(OTHERS)(
    'E07-REQ-11: %s with one of %s, whom they can see: forbidden, however it is',
    async (who, owner) => {
      const { pets, phoneOf } = await fullClan();
      const phone = await phoneOf(who);
      const { ready, egg, sick, asleep } = pets[owner];
      const third = EVERYBODY.find((one) => one !== who && one !== owner) as typeof who;

      for (const visited of [ready.id, pets[third].ready.id]) {
        // The first one, with the visited one itself.
        for (const { id } of [ready, egg, sick, asleep]) {
          await expectRefusedAs(() => sendDate(phone, visited, id), FORBIDDEN);
        }
      }
    },
  );

  it.each(EVERYBODY)(
    'E07-REQ-14 (R147): %s with one of theirs that rests, is an egg, sleeps or is sick',
    async (who) => {
      const { pets, phoneOf } = await fullClan();
      const phone = await phoneOf(who);
      const { resting, egg, asleep, sick, ready } = pets[who];
      const visited = pets[somebodyElse(who)].ready.id;

      for (const { id } of [resting, egg, asleep, sick]) {
        await expectRefusedAs(() => sendDate(phone, visited, id), stateChanged('own_unavailable'));
      }
      // The control: with the one that is left, there is.
      await dated(await sendDate(phone, visited, ready.id));
    },
  );
});

describe('whose screen it is (R148)', () => {
  it.each(EVERYBODY)(
    'E07-REQ-11 (D-E06-12): of %s with the `memberId` of somebody else does nothing',
    async (who) => {
      const { world, pets, phoneOf } = await fullClan();
      const phone = await phoneOf(who);
      const visited = pets[somebodyElse(who)].ready.id;

      const others = EVERYBODY.filter((one) => one !== who).map((one) => world[one].id);
      for (const memberId of [...others, world.retired.id, AN_UNKNOWN_ID]) {
        // Also with one of that Member, or with one that there is not.
        for (const withId of [pets[who].ready.id, pets.tutor.ready.id, AN_UNKNOWN_ID]) {
          await expectRefusedAs(() => sendDate(phone, visited, withId, { memberId }), FORBIDDEN);
        }
      }
    },
  );

  it('E07-REQ-11 (R148): who acts comes from the session, whatever else is said', async () => {
    const { world, pets, phoneOf } = await fullClan();
    const phone = await phoneOf('kid');
    const { id } = pets.other.ready;
    const query = `?memberId=${world.tutor.id}&withCarogotchiId=${pets.tutor.ready.id}&id=${pets.admin.ready.id}`;

    await dated(
      await phone.post(`${pagePath(id)}/date${query}`, {
        commandId: newCommandId(),
        memberId: world.kid.id,
        withCarogotchiId: pets.kid.ready.id,
      }),
    );

    expect(await dateFacts()).toMatchObject([
      { actor_member_id: world.kid.id, carogotchi_id: id, other_carogotchi_id: pets.kid.ready.id },
    ]);
    expect(await rowById('carogotchis', pets.tutor.ready.id)).toEqual(pets.tutor.ready);
    expect(await rowById('carogotchis', pets.admin.ready.id)).toEqual(pets.admin.ready);
  });
});

describe('what a request says (R146, R149)', () => {
  const BODY = {
    commandId: newCommandId(),
    memberId: AN_UNKNOWN_ID,
    withCarogotchiId: AN_UNKNOWN_ID,
  };

  it.each<[string, object, string[]]>([
    ['no `withCarogotchiId`', { ...BODY, withCarogotchiId: undefined }, ['withCarogotchiId']],
    [
      'a `withCarogotchiId` that is no UUID',
      { ...BODY, withCarogotchiId: 'Musgo' },
      ['withCarogotchiId'],
    ],
    ['none', { ...BODY, withCarogotchiId: null }, ['withCarogotchiId']],
    [
      'two of them',
      { ...BODY, withCarogotchiId: [AN_UNKNOWN_ID, AN_UNKNOWN_ID] },
      ['withCarogotchiId'],
    ],
    ['no `memberId`', { ...BODY, memberId: undefined }, ['memberId']],
    ['no `commandId`', { ...BODY, commandId: undefined }, ['commandId']],
    ['a `commandId` that is no UUID', { ...BODY, commandId: 'nope' }, ['commandId']],
    ['some points', { ...BODY, points: 2 }, ['points']],
    ['a text', { ...BODY, message: 'hola' }, ['message']],
    ['an item', { ...BODY, itemId: 'baya' }, ['itemId']],
  ])('E07-REQ-13 (R149): %s: validation_failed, before the session', async (_, body, fields) => {
    const { pets, phoneOf } = await fullClan();
    const phones = [await phoneOf('kid'), await phoneOf('other'), newBrowser()];
    const before = await snapshot();

    for (const phone of phones) {
      for (const id of [pets.other.ready.id, pets.other.egg.id, AN_UNKNOWN_ID]) {
        expect(await told(await phone.post(`${pagePath(id)}/date`, body))).toEqual(
          invalid(...fields),
        );
      }
    }

    expect(await snapshot(), 'not even the session is renewed').toEqual(before);
  });

  it('AD-14 (R149): from another site it is refused, before its body is read', async () => {
    const { world, pets, phoneOf } = await fullClan();
    const phone = await phoneOf('kid');
    const before = await snapshot();

    for (const withCarogotchiId of [pets.kid.ready.id, 'Musgo']) {
      const sent = await phone.post(
        `${pagePath(pets.other.ready.id)}/date`,
        { ...BODY, memberId: world.kid.id, withCarogotchiId },
        { origin: 'https://example.com' },
      );
      expect(sent.status).toBe(403);
    }

    expect(await snapshot()).toEqual(before);
  });
});

it('E07-REQ-11, E07-REQ-13 (R149): permission, `memberId`, the one that goes, its state and the limit, in that order', async () => {
  const { world, pets, phoneOf } = await fullClan();
  const phone = await phoneOf('kid');
  await seedUsage(world.kid.id, LIMITS.date, undefined, 'date');
  const wrong = { memberId: world.tutor.id };
  const { kid, other, retired } = pets;

  // Each row is wrong in what it says and in all that comes after it.
  await expectRefusedAs(() => sendDate(phone, other.resting.id, AN_UNKNOWN_ID, wrong), NOT_FOUND);
  await expectRefusedAs(() => sendDate(phone, retired.ready.id, other.ready.id, wrong), NOT_FOUND);
  await expectRefusedAs(() => sendDate(phone, kid.egg.id, AN_UNKNOWN_ID, wrong), FORBIDDEN);
  await expectRefusedAs(() => sendDate(phone, other.egg.id, AN_UNKNOWN_ID, wrong), FORBIDDEN);
  await expectRefusedAs(() => sendDate(phone, other.egg.id, AN_UNKNOWN_ID), HIDDEN);
  await expectRefusedAs(() => sendDate(phone, other.egg.id, other.resting.id), HIDDEN);
  await expectRefusedAs(() => sendDate(phone, other.egg.id, other.sick.id), FORBIDDEN);
  await expectRefusedAs(
    () => sendDate(phone, other.egg.id, kid.sick.id),
    stateChanged('own_unavailable'),
  );
  await expectRefusedAs(() => sendDate(phone, other.egg.id, kid.ready.id), stateChanged('egg'));
  await expectRefusedAs(
    () => sendDate(phone, other.asleep.id, kid.ready.id),
    stateChanged('asleep'),
  );
  await expectRefusedAs(() => sendDate(phone, other.ready.id, kid.ready.id), SPENT);
});

it('E07-REQ-14 (R146): own is as it is by now, and not as it was saved', async () => {
  const { world, clock, pet, phone, mine } = await neighbours();
  // 60 hours without anybody: it was saved well, and is sick by now.
  await expect(rowById('carogotchis', mine.id)).resolves.toMatchObject({ wellbeing: 'well' });
  clock.advance(60 * 3_600_000);
  await expectRefusedAs(() => sendDate(phone, pet.id, mine.id), stateChanged('own_unavailable'));

  // And the other way round: it was saved asleep, and has woken up by itself.
  const woken = await seedAdult(world.kid.id, {
    ...ROOMY,
    food: 6000,
    hygiene: 6000,
    happiness: 6000,
    energy: 7000,
    asleep: 1,
    last_updated_at: clock.now() - 200 * 60_000,
  });
  expect((await dated(await sendDate(phone, pet.id, woken.id))).own.asleep).toBe(false);
});

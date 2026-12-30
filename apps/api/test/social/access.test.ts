/**
 * «Who may do what» of CONTRACTS-6.1.md: the first story in which a Member sees what is of another
 * Family. The role never changes the answer, and what is not to be seen looks as if it did not exist.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { setUp, type Who } from '../collection/setup';
import { answerOf } from '../support/admin';
import { answer, success } from '../support/adoption';
import { type Browser, newBrowser } from '../support/browser';
import { REFUSED, refusedPhone } from '../support/carodex';
import {
  bringHome,
  seedAdult,
  seedBaby,
  seedCarogotchi,
  seedResting,
  sendToRest,
} from '../support/carogotchis';
import { resetDatabase } from '../support/database';
import { signInAs } from '../support/families';
import { snapshot, snapshotExceptRenewal, update } from '../support/inspect';
import { retireMember } from '../support/retirement';
import { seedMember } from '../support/seed';
import {
  CLAN,
  clanOf,
  membersIn,
  pageOf,
  pagePath,
  petsIn,
  told,
  visit,
  visited,
  visits,
} from '../support/social';
import { AN_UNKNOWN_ID, withPass } from '../support/world';

beforeEach(resetDatabase);

const EVERYBODY = ['kid', 'tutor', 'admin', 'other', 'otherTutor'] as const satisfies Who[];
/** Every pair of who asks and whose it is. */
const PAIRS = EVERYBODY.flatMap((who) => EVERYBODY.map((owner) => [who, owner] as const));
const OTHERS = PAIRS.filter(([who, owner]) => who !== owner);

const read = (phone: Browser, id: string) => phone.get(pagePath(id));
/** The two routes about one Carogotchi. */
const ABOUT_ONE = [
  ['the read', read],
  ['the visit', (phone: Browser, id: string) => visit(phone, id)],
] as const;

/** Everybody has an egg, a baby and an adult that rests, and so does somebody retired. */
async function fullClan() {
  const context = await setUp();
  const { world } = context;
  const of = async (memberId: string) => ({
    egg: await seedCarogotchi(memberId),
    baby: await seedBaby(memberId, { wellbeing: 'sick', food: 0 }),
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

describe('whoever has not entered', () => {
  it.each(REFUSED)('E06-REQ-11, E06-REQ-12: %s: %i %s', async (who, status, code) => {
    const { world, pets } = await fullClan();
    const phone = await refusedPhone(world, who);
    const before = await snapshot();

    const answers = [await phone.get(CLAN)];
    const ids = [
      ...Object.values(pets).flatMap((own) => Object.values(own).map(({ id }) => id)),
      AN_UNKNOWN_ID,
      'nope',
    ];
    for (const id of ids) for (const [, send] of ABOUT_ONE) answers.push(await send(phone, id));

    // The same for each: whether there is such a one is not told either.
    for (const response of answers) expect(await told(response)).toEqual({ status, code });
    expect(await snapshot()).toEqual(before);
  });

  it('E06-REQ-12: with a temporary PIN, also on their own', async () => {
    const { world } = await setUp();
    const fresh = await seedMember(world.familyA.id, { name: 'Nuevo', temporaryPin: true });
    const own = [await seedBaby(fresh.id), await seedResting(fresh.id)];
    const phone = newBrowser();
    await signInAs(phone, fresh, world.codeA.id);

    for (const { id } of own) {
      for (const [name, send] of ABOUT_ONE) {
        expect(await answerOf(await send(phone, id)), name).toBe('403 forbidden');
      }
    }
    expect(await visits()).toEqual([]);
  });

  it('E06-REQ-11: whoever is retired has no session left', async () => {
    const { retire, phoneOf, pets } = await fullClan();
    const phone = await phoneOf('kid');
    await clanOf(phone);
    await retire();
    const before = await snapshot();

    for (const response of [
      await phone.get(CLAN),
      await read(phone, pets.other.baby.id),
      await read(phone, pets.kid.baby.id),
      await visit(phone, pets.other.baby.id),
    ]) {
      expect(await answerOf(response)).toBe('401 unauthenticated');
    }
    expect(await snapshot()).toEqual(before);
  });

  it('E06-REQ-11: the pass of a device where somebody was does not read for them', async () => {
    const { world, phoneOf, pets } = await fullClan();
    const phone = await phoneOf('kid');
    expect((await phone.post('/api/session/logout')).status).toBeLessThan(300);
    const device = newBrowser();
    await withPass(device, world.familyA.id, world.codeA.id);

    for (const one of [phone, device]) {
      expect(await answerOf(await one.get(CLAN))).toBe('401 unauthenticated');
      expect(await answerOf(await read(one, pets.kid.baby.id))).toBe('401 unauthenticated');
    }
  });
});

describe('the Clan', () => {
  it.each(EVERYBODY)(
    'E06-REQ-01, E06-REQ-06: %s sees everybody, and theirs as own',
    async (who) => {
      const { world, phoneOf, pets } = await fullClan();

      const seen = await clanOf(await phoneOf(who));

      expect(seen.memberId).toBe(world[who].id);
      expect(seen.families.filter(({ own }) => own).map(({ id }) => id)).toEqual([
        world[who].family_id,
      ]);
      expect(membersIn(seen).sort()).toEqual(EVERYBODY.map((one) => world[one].id).sort());
      expect(petsIn(seen).sort()).toEqual(
        EVERYBODY.flatMap((one) => [pets[one].egg.id, pets[one].baby.id]).sort(),
      );
      expect(seen.needHelp.map(({ carogotchi }) => carogotchi.id).sort()).toEqual(
        EVERYBODY.filter((one) => one !== who)
          .map((one) => pets[one].baby.id)
          .sort(),
      );
    },
  );

  it.each(EVERYBODY)('E06-REQ-06: %s is not told of one that rests or is retired', async (who) => {
    const { world, phoneOf, pets } = await fullClan();
    // Their own name shows, and nobody else has it.
    await update('carogotchis', pets.other.resting.id, { name: 'Dormilón' });
    await update('carogotchis', pets.retired.baby.id, { name: 'Perdido' });

    const { body } = await answer(await (await phoneOf(who)).get(CLAN));

    const text = JSON.stringify(body);
    for (const { resting } of Object.values(pets)) expect(text).not.toContain(resting.id);
    for (const { id } of Object.values(pets.retired)) expect(text).not.toContain(id);
    for (const secret of [world.retired.id, world.retired.display_name, 'Dormilón', 'Perdido']) {
      expect(text, secret).not.toContain(secret);
    }
  });
});

describe('one Carogotchi', () => {
  it.each(OTHERS)('E06-REQ-07, E06-REQ-13: %s sees and visits those of %s', async (who, owner) => {
    const { world, phoneOf, pets } = await fullClan();
    const phone = await phoneOf(who);

    for (const pet of [pets[owner].egg, pets[owner].baby]) {
      const page = await pageOf(phone, pet.id);
      expect(page.memberId).toBe(world[who].id);
      expect(page.owner.id).toBe(world[owner].id);
      expect(page.owner.family.id).toBe(world[owner].family_id);
      expect(page.interactions).not.toBeNull();
      await visited(phone, pet.id);
    }

    const written = await visits();
    expect(written.map((row) => row.carogotchi_id).sort()).toEqual(
      [pets[owner].egg.id, pets[owner].baby.id].sort(),
    );
    for (const row of written) expect(row.visitor_member_id).toBe(world[who].id);
  });

  it.each(OTHERS)('E06-REQ-13: for %s one of %s that rests does not exist', async (who, owner) => {
    const { phoneOf, pets } = await fullClan();
    const phone = await phoneOf(who);
    const before = await snapshot();

    for (const [name, send] of ABOUT_ONE) {
      const found = await told(await send(phone, pets[owner].resting.id));
      expect(found, name).toEqual({ status: 404, code: 'not_found' });
      expect(found, 'as one that never was').toEqual(await told(await send(phone, AN_UNKNOWN_ID)));
    }

    expect(await snapshot()).toEqual(before);
  });

  it.each(EVERYBODY)('E06-REQ-13: for %s one of a retired Member does not exist', async (who) => {
    const { phoneOf, pets } = await fullClan();
    const phone = await phoneOf(who);
    const before = await snapshot();

    for (const [name, send] of ABOUT_ONE) {
      for (const { id } of Object.values(pets.retired)) {
        expect(await told(await send(phone, id)), name).toEqual({ status: 404, code: 'not_found' });
      }
    }

    expect(await snapshot()).toEqual(before);
  });

  it.each(EVERYBODY)('E06-REQ-10, E06-REQ-16: %s sees their own, and visits none', async (who) => {
    const { world, phoneOf, pets } = await fullClan();
    const phone = await phoneOf(who);

    for (const pet of Object.values(pets[who])) {
      const page = await pageOf(phone, pet.id);
      expect(page.interactions).toBeNull();
      expect(page.owner.id).toBe(world[who].id);
      const before = await snapshot();
      expect(await answerOf(await visit(phone, pet.id)), pet.stage).toBe('403 forbidden');
      expect(await snapshot()).toEqual(before);
    }
  });

  it.each(EVERYBODY)(
    'E06-REQ-13: for %s an id that is of nothing, or of something else',
    async (who) => {
      const { world, phoneOf } = await fullClan();
      const phone = await phoneOf(who);
      const before = await snapshot();

      for (const id of [
        AN_UNKNOWN_ID,
        'nope',
        '0',
        '%27%20OR%201%3D1',
        world.other.id,
        world.familyB.id,
      ]) {
        for (const [name, send] of ABOUT_ONE) {
          expect(await answerOf(await send(phone, id)), `${name} ${id}`).toBe('404 not_found');
        }
      }

      expect(await snapshot()).toEqual(before);
    },
  );
});

describe('what comes and goes', () => {
  it('E06-REQ-06, E06-REQ-13: a retired Member and theirs, who are back once reactivated', async () => {
    const { world, clock, phoneOf, retire, reactivate, pets } = await fullClan();
    const { kid } = world;
    const mine = [pets.kid.egg.id, pets.kid.baby.id];
    const seenBy = async (who: Who) => {
      const phone = await phoneOf(who);
      const clan = await clanOf(phone);
      return {
        member: membersIn(clan).includes(kid.id),
        list: petsIn(clan).filter((id) => mine.includes(id)).length,
        strip: clan.needHelp.filter(({ owner }) => owner.id === kid.id).length,
        page: await answerOf(await read(phone, pets.kid.baby.id)),
        visit: await answerOf(await visit(phone, pets.kid.baby.id)),
      };
    };
    const shown = { member: true, list: 2, strip: 1, page: '200', visit: '200' };
    const gone = {
      member: false,
      list: 0,
      strip: 0,
      page: '404 not_found',
      visit: '404 not_found',
    };
    for (const who of ['tutor', 'admin', 'other'] as const) {
      expect(await seenBy(who), who).toEqual(shown);
    }

    await retire();
    for (const who of ['tutor', 'admin', 'other', 'otherTutor'] as const) {
      expect(await seenBy(who), who).toEqual(gone);
    }

    clock.advance(1000);
    // Active again, though they have not chosen their PIN.
    await reactivate();
    for (const who of ['tutor', 'admin', 'other', 'otherTutor'] as const) {
      expect(await seenBy(who), who).toEqual(shown);
    }
  });

  it('E06-REQ-06, E06-REQ-13: one that goes to rest and comes home, between a list and its visit', async () => {
    const { world, phoneOf } = await setUp();
    await seedAdult(world.kid.id);
    const pet = await seedAdult(world.kid.id);
    const [own, other, admin] = [
      await phoneOf('kid'),
      await phoneOf('other'),
      await phoneOf('admin'),
    ];
    for (const phone of [other, admin]) expect(petsIn(await clanOf(phone))).toContain(pet.id);

    await success(await sendToRest(own, pet.id));

    for (const phone of [other, admin]) {
      expect(await answerOf(await read(phone, pet.id))).toBe('404 not_found');
      expect(await answerOf(await visit(phone, pet.id))).toBe('404 not_found');
      expect(petsIn(await clanOf(phone))).not.toContain(pet.id);
    }
    expect((await pageOf(own, pet.id)).carogotchi.resting).toBe(true);
    expect(await visits()).toEqual([]);

    await success(await bringHome(own, pet.id));
    for (const phone of [other, admin]) {
      expect(petsIn(await clanOf(phone))).toContain(pet.id);
      await pageOf(phone, pet.id);
      await visited(phone, pet.id);
    }
  });

  it('E06-REQ-13: the owner is retired between a list and its visit', async () => {
    const { world, phoneOf } = await setUp();
    const pet = await seedBaby(world.kid.id);
    const other = await phoneOf('other');
    expect(petsIn(await clanOf(other))).toEqual([pet.id]);

    await success(await retireMember(await phoneOf('tutor'), world.kid.id));

    expect(await answerOf(await visit(other, pet.id))).toBe('404 not_found');
    expect(await answerOf(await read(other, pet.id))).toBe('404 not_found');
    expect(await visits()).toEqual([]);
  });
});

describe('what a request may say', () => {
  it.each([['memberId'], ['visitorMemberId'], ['carogotchiId'], ['commandId'], ['familyId']])(
    'E06-REQ-14: a visit with `%s` is validation_failed, before the session is looked at',
    async (key) => {
      const { world, phoneOf, pets } = await fullClan();
      const before = await snapshot();

      for (const phone of [await phoneOf('kid'), newBrowser()]) {
        const sent = await visit(phone, pets.other.baby.id, { [key]: world.other.id });
        expect(await told(sent)).toEqual({
          status: 422,
          code: 'validation_failed',
          details: { fields: [key] },
        });
      }

      const { sessions: _, device_passes: __, ...after } = await snapshot();
      const { sessions: ___, device_passes: ____, ...then } = before;
      expect(after).toEqual(then);
    },
  );

  it('AD-14: a visit from another site is refused and saves nothing', async () => {
    const { phoneOf, pets } = await fullClan();
    const phone = await phoneOf('kid');
    const before = await snapshot();

    const sent = await phone.post(
      `${pagePath(pets.other.baby.id)}/visit`,
      {},
      {
        origin: 'https://example.com',
      },
    );

    expect(sent.status).toBe(403);
    expect(await snapshot()).toEqual(before);
  });

  it.each(EVERYBODY)('D-E06-13 (PINNED): a query changes nothing for %s', async (who) => {
    const { world, phoneOf, pets } = await fullClan();
    const phone = await phoneOf(who);
    const owner = who === 'other' ? 'kid' : 'other';
    const [clan, page] = [await clanOf(phone), await pageOf(phone, pets[owner].baby.id)];

    for (const query of [
      `?memberId=${world[owner].id}`,
      `?member_id=${world[owner].id}`,
      `?familyId=${world[owner].family_id}`,
      `?id=${pets[owner].resting.id}`,
      '?resting=true',
      '?all=1',
      '?memberId=nope',
      '?limit=1',
    ]) {
      expect(await clanOf(phone, query), query).toEqual(clan);
      expect(await pageOf(phone, pets[owner].baby.id, query), query).toEqual(page);
      expect(await answerOf(await phone.get(`${pagePath(pets[owner].resting.id)}${query}`))).toBe(
        '404 not_found',
      );
    }
  });

  it('E06-REQ-14: nor does one in a visit: who visits is who has entered', async () => {
    const { world, phoneOf, pets } = await fullClan();
    const phone = await phoneOf('kid');

    await success(
      await phone.post(
        `${pagePath(pets.other.baby.id)}/visit?memberId=${world.tutor.id}&id=${pets.admin.baby.id}`,
        {},
      ),
    );

    expect(await visits()).toMatchObject([
      { visitor_member_id: world.kid.id, carogotchi_id: pets.other.baby.id },
    ]);
  });

  it('E06-REQ-06: there is no other way to those of a Family', async () => {
    const { world, phoneOf } = await fullClan();
    const before = await snapshotExceptRenewal();
    for (const who of EVERYBODY) {
      const phone = await phoneOf(who);
      for (const id of [world.familyB.id, world.kid.id, AN_UNKNOWN_ID]) {
        for (const path of [`/api/clan/${id}`, `/api/clan/families/${id}`, `/api/visits/${id}`]) {
          expect(await answerOf(await phone.get(path)), path).toBe('404 not_found');
        }
      }
      expect(await answerOf(await phone.get('/api/visits'))).toBe('404 not_found');
    }
    expect((await snapshotExceptRenewal()).visits).toEqual(before.visits);
  });
});

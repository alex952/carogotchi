/** Who may call each route, and on what (INV-1, INV-7, AD-46). */
import { beforeEach, describe, expect, it } from 'vitest';
import { answer, gameRows, listed, success } from '../support/adoption';
import { newBrowser } from '../support/browser';
import {
  adopt,
  hatch,
  listMine,
  seedCarogotchi,
  seedReadyEgg,
  takeCare,
} from '../support/carogotchis';
import { TEST_NOW } from '../support/clock';
import { resetDatabase } from '../support/database';
import { testEnv } from '../support/env';
import { expectEnvelope } from '../support/envelope';
import { seedRoles, signInAs } from '../support/families';
import { snapshot, update } from '../support/inspect';
import { AN_UNKNOWN_ID, DAY } from '../support/world';

beforeEach(resetDatabase);

type World = Awaited<ReturnType<typeof seedRoles>>;
type Who = 'kid' | 'tutor' | 'admin' | 'other' | 'otherTutor';

async function phoneOf(world: World, who: Who) {
  const phone = newBrowser();
  const code = who === 'other' || who === 'otherTutor' ? world.codeB : world.codeA;
  const { session } = await signInAs(phone, world[who], code.id);
  return { phone, session };
}

/** Each command on a Carogotchi that would accept it from its owner. */
const ON_A_CAROGOTCHI = [
  ['care', (phone: ReturnType<typeof newBrowser>, id: string) => takeCare(phone, id)],
  ['hatch', (phone: ReturnType<typeof newBrowser>, id: string) => hatch(phone, id)],
] as const;

const eggFor = (name: string, memberId: string) =>
  name === 'hatch' ? seedReadyEgg(memberId) : seedCarogotchi(memberId);

const ALL = [
  ['list', (phone: ReturnType<typeof newBrowser>, _id: string) => listMine(phone)],
  ['adopt', (phone: ReturnType<typeof newBrowser>, _id: string) => adopt(phone)],
  ...ON_A_CAROGOTCHI,
] as const;

describe.each(ON_A_CAROGOTCHI)('«%s» on the Carogotchi of another', (name, send) => {
  it.each([
    ['another Member of the Family', 'tutor', 'kid'],
    ['a Member of another Family', 'other', 'kid'],
    ['the family admin of the owner', 'tutor', 'kid'],
    ['a family admin of another Family', 'otherTutor', 'kid'],
    ['the clan admin', 'admin', 'kid'],
    ['a Member without a role, on that of an admin', 'kid', 'admin'],
  ] as const)('E02-REQ-46, E02-REQ-51: is forbidden for %s', async (_case, caller, owner) => {
    const world = await seedRoles();
    const egg = await eggFor(name, world[owner].id);
    const { phone } = await phoneOf(world, caller);
    const before = await snapshot();

    await expectEnvelope(await send(phone, egg.id), 403, 'forbidden');

    expect(await snapshot()).toEqual(before);
  });

  it.each(['kid', 'tutor', 'admin', 'other'] as const)(
    'E02-REQ-46: the owner is let through, also as %s',
    async (who) => {
      const world = await seedRoles();
      const egg = await eggFor(name, world[who].id);
      const { phone } = await phoneOf(world, who);

      await success(await send(phone, egg.id));
    },
  );

  it.each([
    ['that does not exist', AN_UNKNOWN_ID],
    ['that is not a UUID', 'brote'],
    ['with characters of SQL', "x'%20OR%20'1'='1"],
    ['that is very long', 'a'.repeat(300)],
  ])('E02-REQ-48: an id %s is not_found', async (_case, id) => {
    const world = await seedRoles();
    await eggFor(name, world.kid.id);
    const { phone } = await phoneOf(world, 'kid');
    const before = await snapshot();

    await expectEnvelope(await send(phone, id), 404, 'not_found');

    expect(await snapshot()).toEqual(before);
  });

  it.each(['tutor', 'admin', 'other'] as const)(
    'E02-REQ-48: that of a retired Member is not_found, also for %s',
    async (who) => {
      const world = await seedRoles();
      const egg = await eggFor(name, world.kid.id);
      await retire(world.kid.id);
      const { phone } = await phoneOf(world, who);
      const before = await snapshot();

      await expectEnvelope(await send(phone, egg.id), 404, 'not_found');

      expect(await snapshot()).toEqual(before);
    },
  );
});

/** The state that E01 story 1.3 will leave: retired, without a PIN nor sessions. */
async function retire(memberId: string) {
  await update('members', memberId, { status: 'retired', pin_salt: null, pin_hmac: null });
  await testEnv.DB.prepare('DELETE FROM sessions WHERE member_id = ?').bind(memberId).run();
  await testEnv.DB.prepare(
    'INSERT INTO member_retirements (id, member_id, retired_at, version) VALUES (?, ?, ?, 1)',
  )
    .bind(crypto.randomUUID(), memberId, TEST_NOW)
    .run();
}

describe('the session', () => {
  it.each(ALL)(
    'E02-REQ-47, E02-REQ-51: «%s» without one is unauthenticated',
    async (name, send) => {
      const world = await seedRoles();
      const egg = await eggFor(name, world.kid.id);
      const before = await snapshot();

      await expectEnvelope(await send(newBrowser(), egg.id), 401, 'unauthenticated');

      expect(await snapshot()).toEqual(before);
    },
  );

  it.each(ALL)('E02-REQ-47: «%s» with an expired one is unauthenticated', async (name, send) => {
    const world = await seedRoles();
    const egg = await eggFor(name, world.kid.id);
    const { phone, session } = await phoneOf(world, 'kid');
    await update('sessions', session.id, { last_used_at: TEST_NOW - 91 * DAY });
    const before = await gameRows();

    await expectEnvelope(await send(phone, egg.id), 401, 'unauthenticated');

    expect(await gameRows()).toEqual(before);
  });

  it.each(ALL)(
    'E02-REQ-47, E02-REQ-51: «%s» with a temporary PIN is forbidden',
    async (name, send) => {
      const world = await seedRoles();
      const egg = await eggFor(name, world.kid.id);
      const { phone } = await phoneOf(world, 'kid');
      await update('members', world.kid.id, { pin_temporary: 1 });
      const before = await snapshot();

      await expectEnvelope(await send(phone, egg.id), 403, 'forbidden');

      expect(await snapshot()).toEqual(before);
    },
  );

  it('E02-REQ-48, E02-REQ-51: each Member lists only their own, whatever the Family', async () => {
    const world = await seedRoles();
    const mine = await seedCarogotchi(world.kid.id);
    await seedCarogotchi(world.tutor.id);

    for (const who of ['other', 'admin'] as const) {
      const { phone } = await phoneOf(world, who);
      expect((await listed(phone)).carogotchis).toEqual([]);
    }
    const { phone } = await phoneOf(world, 'kid');
    expect((await listed(phone)).carogotchis.map(({ id }) => id)).toEqual([mine.id]);
  });

  it('E02-REQ-47: an invalid body is refused before the session is looked at', async () => {
    const response = await newBrowser().post('/api/carogotchis/adopt', {});

    expect((await answer(response)).status).toBe(422);
  });
});

/** A new name for a Carogotchi: one's own and, by an administrator, that of another (story 2.4). */
import { beforeEach, describe, expect, it } from 'vitest';
import { withoutSecurityRecord } from '../support/admin';
import { expectStateChanged, listed, usageOf } from '../support/adoption';
import { MINUTE } from '../support/care';
import { DAILY_MAX, renamePet, seedBaby, seedCarogotchi, seedUsage } from '../support/carogotchis';
import { resetDatabase } from '../support/database';
import { expectEnvelope } from '../support/envelope';
import { expectEvents, seedRoles } from '../support/families';
import { rows } from '../support/inspect';
import { everything, pet as petOf, phoneFor, type Roles, stored } from './setup';

let world: Roles;

beforeEach(async () => {
  await resetDatabase();
  world = await seedRoles();
});

describe('renaming one’s own', () => {
  it('E02-REQ-97: saves the name and `version + 1`, one use, and no fact, receipt or event', async () => {
    const { phone } = await phoneFor(world, 'kid');
    const baby = await seedBaby(world.kid.id);

    const body = await petOf(await renamePet(phone, baby.id, 'Musgo'));

    expect(body.carogotchi).toMatchObject({ id: baby.id, name: 'Musgo', version: 2 });
    expect(body.carogotchi.actions).toBeDefined();
    expect(await stored(baby.id)).toEqual({ ...baby, name: 'Musgo', version: 2 });
    expect((await usageOf(world.kid.id))[0]?.count).toBe(1);
    expect(await rows('activity')).toEqual([]);
    expect(await rows('command_receipts')).toEqual([]);
    expect(await rows('security_events')).toEqual([]);
  });

  it('E02-REQ-97: after a day, answers as it is now and leaves stats and `last_updated_at`', async () => {
    const { phone } = await phoneFor(world, 'kid');
    const baby = await seedBaby(world.kid.id);
    phone.app.clock.advance(3360 * MINUTE);

    const body = await petOf(await renamePet(phone, baby.id));

    expect(body.carogotchi).toMatchObject({
      name: 'Musgo',
      wellbeing: 'sick',
      stats: { food: 0, hygiene: 480, happiness: 0, energy: 480 },
    });
    expect(await stored(baby.id)).toEqual({ ...baby, name: 'Musgo', version: 2 });
    expect(await rows('activity'), 'the pending transitions stay pending').toEqual([]);
  });

  it('E02-REQ-97: an adult can be renamed too', async () => {
    const { phone } = await phoneFor(world, 'kid');
    const adult = await seedCarogotchi(world.kid.id, { stage: 'adult' });

    expect((await petOf(await renamePet(phone, adult.id))).carogotchi.name).toBe('Musgo');
  });

  it.each(['Brote', '  Brote  '])(
    'E02-REQ-97: the name that it has, written «%s», saves nothing',
    async (name) => {
      const { phone } = await phoneFor(world, 'kid');
      const baby = await seedBaby(world.kid.id);
      const before = await everything();

      const body = await petOf(await renamePet(phone, baby.id, name));

      expect(body.carogotchi).toMatchObject({ name: 'Brote', version: 1 });
      expect(await everything()).toEqual(before);
    },
  );

  it('E02-REQ-97, E02-REQ-140: the same name also answers 200 with the day used up', async () => {
    const { phone } = await phoneFor(world, 'kid');
    const baby = await seedBaby(world.kid.id);
    await seedUsage(world.kid.id, DAILY_MAX);
    const before = await everything();

    await petOf(await renamePet(phone, baby.id, 'Brote'));

    expect(await everything()).toEqual(before);
  });

  it.each(['BROTE', 'Bróte'])('E02-REQ-97: «%s» is another name than «Brote»', async (name) => {
    const { phone } = await phoneFor(world, 'kid');
    const baby = await seedBaby(world.kid.id);

    const body = await petOf(await renamePet(phone, baby.id, name));

    expect(body.carogotchi).toMatchObject({ name, version: 2 });
  });

  it('E02-REQ-97: two Carogotchis may have the same name', async () => {
    const { phone } = await phoneFor(world, 'kid');
    const baby = await seedBaby(world.kid.id);
    await seedBaby(world.kid.id, { name: 'Musgo' });
    await seedBaby(world.other.id, { name: 'Musgo' });

    expect((await petOf(await renamePet(phone, baby.id, 'Musgo'))).carogotchi.name).toBe('Musgo');
  });

  it('E02-REQ-97: the list of one’s own shows the new name', async () => {
    const { phone } = await phoneFor(world, 'kid');
    const baby = await seedBaby(world.kid.id);
    await petOf(await renamePet(phone, baby.id));

    expect((await listed(phone)).carogotchis[0]?.name).toBe('Musgo');
  });

  it('E02-REQ-99: 12 characters are accepted', async () => {
    const { phone } = await phoneFor(world, 'kid');
    const baby = await seedBaby(world.kid.id);

    await petOf(await renamePet(phone, baby.id, 'Abcdefghijkl'));
  });

  it.each([
    ['nothing', ''],
    ['only spaces', '   '],
    ['13 characters', 'Abcdefghijklm'],
    ['a sign', 'Brote!'],
    ['a picture', 'Brote 🐣'],
    ['a number', 5],
    ['null', null],
  ])('E02-REQ-99: %s is validation_failed and changes nothing', async (_, name) => {
    const { phone } = await phoneFor(world, 'kid');
    const baby = await seedBaby(world.kid.id);
    const before = await everything();

    const { error } = await expectEnvelope(
      await renamePet(phone, baby.id, name),
      422,
      'validation_failed',
    );

    expect(error.details).toMatchObject({ fields: ['name'] });
    expect(await everything()).toEqual(before);
  });

  it.each([
    ['another key', { name: 'Musgo', ownerId: 'x' }],
    ['a commandId', { name: 'Musgo', commandId: '3f0c2c52-6f0e-4b53-9d0b-0a8f5a3f1c11' }],
    ['no name', {}],
    ['no memberId', { memberId: undefined, name: 'Musgo' }],
  ])('E02-REQ-99: a request with %s is refused', async (_, body) => {
    const { phone } = await phoneFor(world, 'kid');
    const baby = await seedBaby(world.kid.id);
    const before = await everything();

    const response = await phone.post(`/api/carogotchis/${baby.id}/rename`, {
      memberId: world.kid.id,
      ...body,
    });

    await expectEnvelope(response, 422, 'validation_failed');
    expect(await everything()).toEqual(before);
  });

  it('E02-REQ-98: an egg reads state_changed egg', async () => {
    const { phone } = await phoneFor(world, 'kid');
    const egg = await seedCarogotchi(world.kid.id);
    const before = await everything();

    await expectStateChanged(await renamePet(phone, egg.id), 'egg');

    expect(await everything()).toEqual(before);
  });
});

describe('renaming that of another', () => {
  it.each([
    ['tutor', 'kid'],
    ['tutor', 'admin'],
    ['admin', 'kid'],
    ['admin', 'other'],
    ['admin', 'otherTutor'],
    ['otherTutor', 'other'],
  ] as const)(
    'E02-REQ-100, E02-REQ-102, E02-REQ-103: %s renames that of %s and it is recorded',
    async (who, owner) => {
      const { phone, pass } = await phoneFor(world, who);
      const baby = await seedBaby(world[owner].id);

      const body = await petOf(await renamePet(phone, baby.id));

      expect(body.carogotchi).toMatchObject({ ownerId: world[owner].id, name: 'Musgo' });
      expect(body.carogotchi).not.toHaveProperty('actions');
      expect(await stored(baby.id)).toEqual({ ...baby, name: 'Musgo', version: 2 });
      await expectEvents({
        type: 'carogotchi_renamed',
        memberId: world[owner].id,
        familyId: world[owner].family_id,
        devicePassId: pass.id,
      });
      expect((await usageOf(world[who].id))[0]?.count).toBe(1);
      expect(await usageOf(world[owner].id)).toEqual([]);
      expect(await rows('activity')).toEqual([]);
      expect(await rows('command_receipts')).toEqual([]);
    },
  );

  it('E02-REQ-103: the record has no name and no id of the Carogotchi or of who acts', async () => {
    const { phone } = await phoneFor(world, 'tutor');
    const baby = await seedBaby(world.kid.id);
    await petOf(await renamePet(phone, baby.id));

    const [event] = await rows('security_events');

    expect(Object.keys(event ?? {}).sort()).toEqual([
      'device_pass_id',
      'family_id',
      'id',
      'member_id',
      'occurred_at',
      'type',
    ]);
    const values = Object.values(event ?? {}).map(String);
    for (const absent of ['Brote', 'Musgo', baby.id, world.tutor.id]) {
      expect(values.join(' ')).not.toContain(absent);
    }
  });

  it('E02-REQ-97, E02-REQ-103: the same name by an administrator saves no use and no event', async () => {
    const { phone } = await phoneFor(world, 'admin');
    const baby = await seedBaby(world.kid.id);
    const before = await everything();

    const body = await petOf(await renamePet(phone, baby.id, 'Brote'));

    expect(body.carogotchi).toMatchObject({ version: 1 });
    expect(body.carogotchi).not.toHaveProperty('actions');
    expect(await everything()).toEqual(before);
  });

  it.each(['tutor', 'admin'] as const)(
    'E02-REQ-97, E02-REQ-103: %s renames their own without a recent PIN and without an event',
    async (who) => {
      const { phone } = await phoneFor(world, who, 'stale');
      const baby = await seedBaby(world[who].id);

      const body = await petOf(await renamePet(phone, baby.id));

      expect(body.carogotchi.actions).toBeDefined();
      expect(await rows('security_events')).toEqual([]);
    },
  );

  it('E02-REQ-98: an egg of another reads egg and leaves no event', async () => {
    const { phone } = await phoneFor(world, 'admin');
    const egg = await seedCarogotchi(world.kid.id);
    const before = await everything();

    await expectStateChanged(await renamePet(phone, egg.id), 'egg');

    expect(await everything()).toEqual(before);
  });

  it('E02-REQ-103: if the record cannot be saved, neither is the name', async () => {
    const { phone } = await phoneFor(world, 'admin');
    const baby = await seedBaby(world.kid.id);
    const before = await everything();

    await withoutSecurityRecord(async () => {
      expect((await renamePet(phone, baby.id)).status).toBeGreaterThanOrEqual(400);
    });

    expect(await everything()).toEqual(before);
  });
});

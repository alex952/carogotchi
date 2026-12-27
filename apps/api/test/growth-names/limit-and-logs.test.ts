/** The limit of the day of who acts, and what the requests of story 2.4 leave in the log. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { withoutSecurityRecord } from '../support/admin';
import { everything, expectStateChanged, success, usageOf } from '../support/adoption';
import {
  DAILY_MAX,
  evolve,
  listPetsOf,
  newCommandId,
  renamePet,
  seedBaby,
  seedCarogotchi,
  seedGrownBaby,
  seedUsage,
} from '../support/carogotchis';
import { captureConsole } from '../support/console';
import { resetDatabase } from '../support/database';
import { expectEnvelope } from '../support/envelope';
import { seedRoles } from '../support/families';
import { LOG_KEYS } from '../support/seams';
import { phoneFor, type Roles } from './setup';

let world: Roles;

beforeEach(async () => {
  await resetDatabase();
  world = await seedRoles();
});
afterEach(() => vi.restoreAllMocks());

const COMMANDS = [
  ['evolving', 'kid', evolve],
  ['renaming one’s own', 'kid', renamePet],
  ['renaming as an administrator', 'tutor', renamePet],
] as const;

describe('the limit of the day', () => {
  it.each(COMMANDS)(
    'E02-REQ-140: %s with 400 commands of who acts saves nothing',
    async (_, who, send) => {
      const { phone } = await phoneFor(world, who);
      const baby = await seedGrownBaby(world.kid.id);
      await seedUsage(world[who].id, DAILY_MAX);
      const before = await everything();

      await expectEnvelope(await send(phone, baby.id), 409, 'daily_limit_reached');

      expect(await everything()).toEqual(before);
    },
  );

  it.each(COMMANDS)('E02-REQ-140: %s is still accepted with 399', async (_, who, send) => {
    const { phone } = await phoneFor(world, who);
    const baby = await seedGrownBaby(world.kid.id);
    await seedUsage(world[who].id, DAILY_MAX - 1);

    await success(await send(phone, baby.id));

    expect((await usageOf(world[who].id))[0]?.count).toBe(DAILY_MAX);
  });

  it('E02-REQ-140: the limit of the owner does not count for an administrator', async () => {
    const { phone } = await phoneFor(world, 'admin');
    const baby = await seedBaby(world.kid.id);
    await seedUsage(world.kid.id, DAILY_MAX);

    await success(await renamePet(phone, baby.id));

    expect((await usageOf(world.kid.id))[0]?.count).toBe(DAILY_MAX);
    expect((await usageOf(world.admin.id))[0]?.count).toBe(1);
  });

  it('E02-REQ-96, E02-REQ-140: the limit is the last check of «evolve»', async () => {
    const { phone } = await phoneFor(world, 'kid');
    const baby = await seedBaby(world.kid.id);
    const adult = await seedCarogotchi(world.kid.id, { stage: 'adult' });
    await seedUsage(world.kid.id, DAILY_MAX);

    await expectStateChanged(await evolve(phone, baby.id), 'not_ready');
    await expectStateChanged(await evolve(phone, adult.id), 'not_baby');
  });

  it('E02-REQ-98, E02-REQ-140: an egg reads egg also with the day used up', async () => {
    const { phone } = await phoneFor(world, 'kid');
    const egg = await seedCarogotchi(world.kid.id);
    await seedUsage(world.kid.id, DAILY_MAX);

    await expectStateChanged(await renamePet(phone, egg.id), 'egg');
  });
});

/** AD-48 and E02-REQ-50, for the three routes of this story. */
describe('the log', () => {
  const NAME = 'Zarzamora';

  it('E02-REQ-97, E02-REQ-103, E02-REQ-104: has the five fields and no name, id or commandId', async () => {
    const { phone } = await phoneFor(world, 'kid');
    const { phone: admin } = await phoneFor(world, 'tutor');
    const baby = await seedGrownBaby(world.kid.id);
    const hers = await seedBaby(world.other.id);
    const logs = captureConsole();
    const commandId = newCommandId();

    await success(await evolve(phone, baby.id, commandId));
    await success(await renamePet(phone, baby.id, NAME));
    await success(await renamePet(admin, baby.id, 'Madroño'));
    await success(await listPetsOf(phone, world.other.id));
    await renamePet(phone, hers.id, NAME);
    await renamePet(phone, baby.id, `${NAME}!!`);

    const records = logs.lines.flat() as Record<string, unknown>[];
    expect(records.length).toBeGreaterThanOrEqual(6);
    const allowed: string[] = Object.values(LOG_KEYS);
    for (const record of records) {
      expect(Object.keys(record).filter((key) => !allowed.includes(key))).toEqual([]);
    }
    const text = logs.text();
    const members = [world.kid, world.tutor, world.other];
    for (const secret of [
      NAME,
      'Madroño',
      'Brote',
      commandId,
      baby.id,
      hers.id,
      ...members.map(({ id }) => id),
      ...members.map(({ display_name }) => display_name),
    ]) {
      expect(text).not.toContain(secret);
    }
  });

  it('E02-REQ-103: a failure inside an administrator’s rename logs no name either', async () => {
    const { phone } = await phoneFor(world, 'admin');
    const baby = await seedBaby(world.kid.id);
    const logs = captureConsole();

    await withoutSecurityRecord(async () => {
      expect((await renamePet(phone, baby.id, NAME)).status).toBeGreaterThanOrEqual(400);
    });

    for (const secret of [NAME, 'Brote', baby.id]) expect(logs.text()).not.toContain(secret);
  });
});

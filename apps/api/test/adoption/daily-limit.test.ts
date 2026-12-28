/** AD-42: 400 game commands of one Member per Clan day. */
import { beforeEach, describe, expect, it } from 'vitest';
import {
  answer,
  expectStateChanged,
  gameRows,
  kidAtHome,
  success,
  usageOf,
} from '../support/adoption';
import {
  adopt,
  DAILY_MAX,
  hatch,
  newCommandId,
  seedAdoptionGrant,
  seedCarogotchi,
  seedReadyEgg,
  seedUsage,
  takeCare,
} from '../support/carogotchis';
import { TEST_NOW } from '../support/clock';
import { resetDatabase } from '../support/database';
import { expectEnvelope } from '../support/envelope';
import { startOfClanDay } from '../support/seams';
import { DAY } from '../support/world';

beforeEach(resetDatabase);

type Kid = Awaited<ReturnType<typeof kidAtHome>>;

const COMMANDS = [
  {
    name: 'adopt',
    status: 201,
    async ready({ phone }: Kid) {
      return () => adopt(phone);
    },
  },
  {
    name: 'warm',
    status: 200,
    async ready({ phone, kid }: Kid) {
      const { id } = await seedCarogotchi(kid.id);
      return () => takeCare(phone, id);
    },
  },
  {
    name: 'hatch',
    status: 200,
    async ready({ phone, kid }: Kid) {
      const { id } = await seedReadyEgg(kid.id);
      return () => hatch(phone, id);
    },
  },
];

it('E02-REQ-137: the limit is that of the content', () => {
  expect(DAILY_MAX).toBe(400);
});

describe.each(COMMANDS)('the daily limit of «$name»', ({ status, ready }) => {
  it('E02-REQ-136: the 400th command of the day is accepted and counted', async () => {
    const context = await kidAtHome();
    const send = await ready(context);
    await seedUsage(context.kid.id, DAILY_MAX - 1);

    await success(await send(), status);

    expect((await usageOf(context.kid.id)).map((row) => row.count)).toEqual([DAILY_MAX]);
  });

  it('E02-REQ-137: the next one answers daily_limit_reached and saves nothing', async () => {
    const context = await kidAtHome();
    const send = await ready(context);
    await seedUsage(context.kid.id, DAILY_MAX);
    const before = await gameRows();

    await expectEnvelope(await send(), 409, 'daily_limit_reached');

    expect(await gameRows()).toEqual(before);
  });

  it('E02-REQ-137: the next Clan day starts again', async () => {
    const context = await kidAtHome();
    const send = await ready(context);
    await seedUsage(context.kid.id, DAILY_MAX);
    context.phone.app.clock.advance(startOfClanDay('2026-01-16') - TEST_NOW);

    await success(await send(), status);

    const days = (await usageOf(context.kid.id)).sort((a, b) =>
      String(a.clan_day).localeCompare(String(b.clan_day)),
    );
    expect(days).toMatchObject([
      { clan_day: '2026-01-15', count: DAILY_MAX },
      { clan_day: '2026-01-16', count: 1 },
    ]);
  });

  it('E02-REQ-137: the use of another Member or of another day does not count', async () => {
    const context = await kidAtHome();
    const send = await ready(context);
    await seedUsage(context.world.admin.id, DAILY_MAX);
    await seedUsage(context.kid.id, DAILY_MAX, TEST_NOW - DAY);

    await success(await send(), status);
  });
});

describe('at the limit', () => {
  it('E02-REQ-137: a repetition still gets its saved answer and does not count', async () => {
    const { phone, kid } = await kidAtHome();
    const egg = await seedCarogotchi(kid.id);
    await seedUsage(kid.id, DAILY_MAX - 1);
    const commandId = newCommandId();
    const first = await success(await takeCare(phone, egg.id, 'warm', commandId));

    expect(await answer(await takeCare(phone, egg.id, 'warm', commandId))).toEqual(first);

    expect((await usageOf(kid.id))[0]?.count).toBe(DAILY_MAX);
  });

  it('E02-REQ-38, E02-REQ-137: who has already adopted reads that, not the limit', async () => {
    const { phone, kid } = await kidAtHome();
    const egg = await seedCarogotchi(kid.id);
    await seedAdoptionGrant(kid.id, egg.id);
    await seedUsage(kid.id, DAILY_MAX);

    await expectStateChanged(await adopt(phone), 'already_adopted');
  });

  it('E02-REQ-41, E02-REQ-137: the refusal of the rule comes before the limit', async () => {
    const { phone, kid } = await kidAtHome();
    const egg = await seedReadyEgg(kid.id);
    await seedUsage(kid.id, DAILY_MAX);

    await expectStateChanged(await takeCare(phone, egg.id), 'not_needed');
  });

  it.each([
    ['not_ready', 'egg'],
    ['not_egg', 'baby'],
  ] as const)(
    'E02-REQ-44, E02-REQ-137: a birth that is %s reads that, not the limit',
    async (reason, stage) => {
      const { phone, kid } = await kidAtHome();
      const { id } = await seedCarogotchi(kid.id, { stage });
      await seedUsage(kid.id, DAILY_MAX);

      await expectStateChanged(await hatch(phone, id), reason);
    },
  );

  it('E02-REQ-137: a rejected command does not count', async () => {
    const { phone, kid } = await kidAtHome();
    const egg = await seedReadyEgg(kid.id);
    await seedUsage(kid.id, DAILY_MAX - 1);

    await expectStateChanged(await takeCare(phone, egg.id), 'not_needed');

    expect((await usageOf(kid.id))[0]?.count).toBe(DAILY_MAX - 1);
    await success(await hatch(phone, egg.id));
  });
});

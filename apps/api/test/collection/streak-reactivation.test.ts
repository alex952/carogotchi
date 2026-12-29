/** A Member who is retired and comes back: the days away neither break nor grow their streak (E05-REQ-46). */
import { beforeEach, describe, expect, it } from 'vitest';
import { factTypes, success } from '../support/adoption';
import { forgetStreak, seedAdult, seedStreak, takeCare } from '../support/carogotchis';
import { resetDatabase } from '../support/database';
import { testEnv } from '../support/env';
import { rows, update } from '../support/inspect';
import { reactivateMember } from '../support/retirement';
import { clanDay } from '../support/seams';
import {
  carer,
  clockOf,
  DAY,
  eggKeys,
  expectRefusal,
  MINUTE,
  NOW,
  overtaken,
  recorded,
  setUp,
  streakOf,
  tableOf,
} from './setup';

beforeEach(resetDatabase);

const noon = (day: string) => Date.parse(`${day}T11:00:00Z`);

/** The kid, whose streak is of 5 up to `lastCare`, is retired on one day and is back on another. */
async function away(lastCare: string, retiredOn: string, backOn: string, current = 5) {
  const context = await carer();
  await context.goTo(noon(retiredOn));
  const before = await seedStreak(context.kid.id, { current, best: 5, last_day: lastCare });
  await context.retire();
  expect(await streakOf(context.kid.id), 'retiring touches nothing').toEqual(before);
  context.clock.advance(noon(backOn) - noon(retiredOn));
  await context.reactivate();
  // As if they had chosen their PIN.
  await update('members', context.kid.id, { pin_temporary: 0 });
  const phone = await context.phoneOf('kid');
  return { ...context, before, phone };
}

describe('the examples: retired on 27 March 2027 and back on 1 April', () => {
  const [RETIRED, BACK] = ['2027-03-27', '2027-04-01'];

  it.each([
    ['2027-03-27', '2027-04-01', 5],
    ['2027-03-26', '2027-03-31', 6],
    ['2027-03-20', '2027-03-25', 1],
  ])(
    'E05-REQ-46: with the last care on %s it is on %s, and a care that day makes %i',
    async (lastCare, moved, next) => {
      const { kid, pet, before, phone, refresh } = await away(lastCare, RETIRED, BACK);
      expect(await streakOf(kid.id)).toEqual({ ...before, last_day: moved, version: 2 });
      await refresh();

      await success(await takeCare(phone, pet.id, 'feed'));

      expect(await streakOf(kid.id)).toEqual({
        ...before,
        current: next,
        best: Math.max(5, next),
        last_day: BACK,
        // One who had cared on the day of the retirement has that day already.
        version: lastCare === RETIRED ? 2 : 3,
      });
    },
  );

  it('E05-REQ-46: whoever had cared on the day of the retirement goes on the day after', async () => {
    const { kid, pet, goTo } = await away(RETIRED, RETIRED, BACK);

    const phone = await goTo(noon('2027-04-02'));
    await success(await takeCare(phone, pet.id, 'feed'));

    expect(await streakOf(kid.id)).toMatchObject({ current: 6, last_day: '2027-04-02' });
  });

  it('E05-REQ-46: the egg of the 7th day comes on their 7th day, not on that of the calendar', async () => {
    const { kid, pet, before, phone, refresh } = await away('2027-03-26', RETIRED, BACK, 6);
    expect(before.current).toBe(6);
    await refresh();

    const { body } = await success(await takeCare(phone, pet.id, 'feed'));

    expect(body.granted).toMatchObject([{ kind: 'egg', reason: 'streak' }]);
    expect(await eggKeys(kid.id)).toEqual([`streak:${kid.id}:${BACK}`]);
  });

  it('E05-REQ-46: coming back gives no egg and tells nothing of the streak', async () => {
    const { kid } = await away(RETIRED, RETIRED, BACK, 6);

    expect(await eggKeys(kid.id)).toEqual([]);
    expect((await factTypes()).filter((type) => !type?.startsWith('carogotchi.became'))).toEqual(
      [],
    );
  });
});

describe('how many days', () => {
  it.each([
    ['over the 23 hours of 28 March', '2027-03-27T23:30Z', '2027-03-28T22:30Z', 1],
    ['over the 25 hours of 31 October', '2027-10-30T22:30Z', '2027-10-31T22:30Z', 0],
    ['two minutes over midnight', '2027-05-10T21:59Z', '2027-05-10T22:01Z', 1],
    ['almost a whole day', '2027-05-10T22:00Z', '2027-05-11T21:59Z', 0],
    ['over the end of a year', '2027-12-30T12:00Z', '2028-01-02T12:00Z', 3],
    ['over the 29th of February', '2028-02-28T12:00Z', '2028-03-01T12:00Z', 2],
  ])('E05-REQ-46: %s, are those of the Clan', async (_, from, to, days) => {
    const [retiredAt, backAt] = [from, to].map((at) => Date.parse(at.replace('Z', ':00Z'))) as [
      number,
      number,
    ];
    const { kid, clock, goTo, retire, reactivate } = await carer();
    await goTo(retiredAt);
    const last = clanDay(retiredAt);
    const before = await seedStreak(kid.id, { current: 5, last_day: last });
    await retire();
    clock.advance(backAt - retiredAt);

    await reactivate();

    const moved = new Date(Date.parse(`${last}T00:00:00Z`) + days * DAY).toISOString().slice(0, 10);
    expect(await streakOf(kid.id)).toEqual(
      days ? { ...before, last_day: moved, version: 2 } : before,
    );
    if (days) expect(moved).toBe(clanDay(backAt));
  });

  it('E05-REQ-46: twice away moves it twice', async () => {
    const { kid, clock, retire, reactivate } = await carer();
    await seedStreak(kid.id, { current: 4, last_day: clanDay(NOW) });
    for (const days of [3, 5]) {
      await retire();
      clock.advance(days * DAY);
      await reactivate();
    }

    expect(await streakOf(kid.id)).toMatchObject({
      current: 4,
      last_day: clanDay(NOW + 8 * DAY),
      version: 3,
    });
  });
});

describe('the batch', () => {
  async function retired(days: number) {
    const context = await setUp();
    const { kid } = context.world;
    await seedAdult(kid.id);
    await seedStreak(kid.id, { current: 5, last_day: clanDay(NOW) });
    await context.retire();
    context.clock.advance(days * DAY);
    return { ...context, kid, admin: await context.phoneOf('admin') };
  }

  const ofStreak = ({ batches }: ReturnType<typeof recorded>) => ({
    guards: batches[0]?.guards.filter((guard) => 'table' in guard && guard.table === 'streaks'),
    statements: batches[0]?.statements.map(tableOf).filter((table) => table === 'streaks'),
  });

  it('E05-REQ-46: is that of the reactivation, with the version of the streak', async () => {
    const { kid, admin } = await retired(5);
    await testEnv.DB.prepare('UPDATE streaks SET version = 7').run();
    const seen = recorded(admin);

    await success(await reactivateMember(seen.phone, kid.id));

    expect(seen.batches).toHaveLength(1);
    expect(ofStreak(seen)).toEqual({
      guards: [{ name: 'versionIs', table: 'streaks', id: kid.id, version: 7 }],
      statements: ['streaks'],
    });
    expect(await streakOf(kid.id)).toMatchObject({ version: 8, last_day: clanDay(NOW + 5 * DAY) });
  });

  it('E05-REQ-46: has nothing of the streak on the same Clan day', async () => {
    const { kid, admin } = await retired(0);
    const before = await streakOf(kid.id);
    const seen = recorded(admin);

    await success(await reactivateMember(seen.phone, kid.id));

    expect(ofStreak(seen)).toEqual({ guards: [], statements: [] });
    expect(await streakOf(kid.id)).toEqual(before);
  });

  it('E05-REQ-46: nor without a row', async () => {
    const { kid, admin } = await retired(5);
    await forgetStreak(kid.id);
    const seen = recorded(admin);

    await success(await reactivateMember(seen.phone, kid.id));

    expect(ofStreak(seen)).toEqual({ guards: [], statements: [] });
    expect(await rows('streaks')).toEqual([]);
  });

  it('E05-REQ-46: nor when the clock of who reactivates is behind the retirement', async () => {
    const { kid, admin } = await retired(0);
    const before = await streakOf(kid.id);
    await testEnv.DB.prepare('UPDATE member_retirements SET retired_at = ?')
      .bind(NOW + 2 * DAY)
      .run();
    const seen = recorded(clockOf(admin, MINUTE));

    await success(await reactivateMember(seen.phone, kid.id));

    expect(ofStreak(seen)).toEqual({ guards: [], statements: [] });
    expect(await streakOf(kid.id)).toEqual(before);
  });

  it('E05-REQ-46: a row without a last day is left as it was, and is not in the batch', async () => {
    const { kid, admin } = await retired(5);
    await seedStreak(kid.id, { current: 0, last_day: null });
    const before = await streakOf(kid.id);
    expect(before).toMatchObject({ current: 0, best: 0, last_day: null });
    const seen = recorded(admin);

    await success(await reactivateMember(seen.phone, kid.id));

    expect(ofStreak(seen)).toEqual({ guards: [], statements: [] });
    expect(await streakOf(kid.id)).toEqual(before);
  });

  it('E05-REQ-46: goes after the Carogotchis, in the guards and in the statements', async () => {
    const { kid, admin } = await retired(5);
    await seedAdult(kid.id);
    const seen = recorded(admin);

    await success(await reactivateMember(seen.phone, kid.id));

    const [batch] = seen.batches;
    const versions = batch?.guards.flatMap((guard) =>
      guard.name === 'versionIs' ? [guard.table] : [],
    );
    expect(versions?.slice(-3)).toEqual(['carogotchis', 'carogotchis', 'streaks']);
    const tables = batch?.statements.map(tableOf) ?? [];
    expect(tables.filter((table) => table === 'streaks')).toHaveLength(1);
    expect(tables.lastIndexOf('carogotchis')).toBeGreaterThanOrEqual(0);
    expect(tables.indexOf('streaks')).toBeGreaterThan(tables.lastIndexOf('carogotchis'));
  });

  it('E05-REQ-46: a streak that changes before it is read again, and moved once', async () => {
    const { kid, admin } = await retired(5);
    const slow = overtaken(admin, () =>
      testEnv.DB.prepare('UPDATE streaks SET last_day = ?, version = 2 WHERE member_id = ?')
        .bind(clanDay(NOW - DAY), kid.id)
        .run(),
    );

    await success(await reactivateMember(slow.phone, kid.id));

    expect(slow.guardedBatches()).toBe(2);
    expect(await streakOf(kid.id)).toMatchObject({ last_day: clanDay(NOW + 4 * DAY), version: 3 });
  });

  it('E05-REQ-46: moves that of nobody else, and one refused moves none', async () => {
    const { kid, admin, world, phoneOf } = await retired(5);
    await seedStreak(world.other.id, { current: 2, last_day: clanDay(NOW) });
    const theirs = await streakOf(world.other.id);
    await success(await reactivateMember(admin, kid.id));
    const moved = await streakOf(kid.id);
    expect(moved).toMatchObject({ version: 2 });

    // Already active: nothing to do.
    expect((await reactivateMember(admin, kid.id)).status).toBe(409);

    expect(await streakOf(kid.id)).toEqual(moved);
    expect(await streakOf(world.other.id)).toEqual(theirs);
    // Their next refusal does not count either.
    const full = await seedAdult(world.other.id);
    const phone = await phoneOf('other');
    await update('carogotchis', full.id, { last_updated_at: NOW + 5 * DAY });
    await expectRefusal(() => takeCare(phone, full.id, 'feed'), 'not_needed');
  });
});

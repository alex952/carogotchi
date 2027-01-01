/**
 * «Who may read it» of CONTRACTS-8.3.md (R387 to R389), what a Member learns (R401, R402) and the log
 * (AD-16).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { success } from '../support/adoption';
import { newBrowser } from '../support/browser';
import { expectOnlyRead, REFUSED, refusedPhone } from '../support/carodex';
import { captureConsole } from '../support/console';
import { resetDatabase } from '../support/database';
import { signInAs } from '../support/families';
import { snapshot, snapshotExceptRenewal } from '../support/inspect';
import { LOG_KEYS } from '../support/seams';
import { told as refusal } from '../support/social';
import { RANKING, rankingOf, seedJoined, seedPlayed } from '../support/wall';
import {
  at,
  clanOf,
  MON,
  NEXT_MON,
  playedBy,
  readOn,
  rolesAt,
  SAT,
  SUN,
  THU,
  TUE,
  told,
  WED,
  WEEK,
} from './ranking-setup';
import { EVERYBODY } from './setup';

beforeEach(resetDatabase);
afterEach(() => vi.restoreAllMocks());

/** The kid has played on Monday and `other`, on Monday and Tuesday. It is Thursday. */
async function played(today = THU) {
  const context = await rolesAt(today);
  await seedPlayed(context.world.kid, [MON]);
  await seedPlayed(context.world.other, [MON, TUE]);
  return context;
}

describe('whoever may not (R387)', () => {
  it.each(REFUSED)('E08-REQ-55: %s: %i %s', async (who, status, code) => {
    const { world } = await played();
    const phone = await refusedPhone(world, who);
    const before = await snapshot();

    for (const path of [RANKING, `${RANKING}?week=2026-12-28`]) {
      expect(await refusal(await phone.get(path))).toEqual({ status, code });
    }

    expect(await snapshot()).toEqual(before);
  });

  it('E08-REQ-55: whoever is retired has no session left', async () => {
    const { world, phoneOf, retire } = await played();
    const phone = await phoneOf('other');
    await rankingOf(phone);
    await retire(world.other.id);

    expect(await refusal(await phone.get(RANKING))).toEqual({
      status: 401,
      code: 'unauthenticated',
    });
  });
});

describe('whoever may (R387)', () => {
  it.each([THU, NEXT_MON])(
    'E08-REQ-54, E08-REQ-55: on %s: the same for everybody but `memberId` and `own`',
    async (today) => {
      const { world, phoneOf } = await played(today);
      const usual = await rankingOf(await phoneOf('admin'));
      expect(usual.families, 'control').toHaveLength(2);

      for (const who of EVERYBODY) {
        const read = await rankingOf(await phoneOf(who));
        expect(read, who).toStrictEqual({
          ...usual,
          memberId: world[who].id,
          families: usual.families.map((family) => ({
            ...family,
            own: family.id === world[who].family_id,
          })),
        });
      }
    },
  );

  it.each(['kid', 'admin'] as const)('E08-REQ-55: %s does not need a recent PIN', async (who) => {
    const { world } = await played();
    const phone = newBrowser();
    await signInAs(phone, world[who], world.codeA.id, 'stale');

    expect((await rankingOf(phone)).memberId).toBe(world[who].id);
  });
});

describe('what is asked and what is written (R388)', () => {
  it('E08-REQ-54, E08-REQ-56: no other week nor Family can be asked for', async () => {
    const { world, phoneOf } = await played();
    await seedPlayed(world.kid, ['2026-12-28', '2026-12-29']);
    const phone = await phoneOf('kid');
    const usual = await rankingOf(phone);

    for (const query of [
      'week=2026-12-28',
      'firstDay=2026-12-28&lastDay=2027-01-03',
      'kind=previous',
      'week=0',
      `familyId=${world.familyB.id}`,
      `memberId=${world.other.id}`,
      'scope=clan&cursor=x',
      '=',
    ]) {
      const { body } = await success(await phone.get(`${RANKING}?${query}`));
      expect(body, query).toStrictEqual(usual);
    }
  });

  it.each([THU, NEXT_MON])(
    'E08-REQ-54 (R388, R400): on %s it only reads, with and without `X-Refresh: auto`',
    async (today) => {
      const { phoneOf } = await played(today);
      await expectOnlyRead(await phoneOf('kid'), RANKING);
    },
  );

  it('E08-REQ-54 (R400): nothing is kept of an answer: the next one counts again', async () => {
    const { world, phoneOf } = await played();
    const phone = await phoneOf('kid');
    const before = await snapshotExceptRenewal();
    await rankingOf(phone);
    const after = await snapshotExceptRenewal();
    expect(after.activity).toEqual(before.activity);

    await seedPlayed(world.kid, [WED]);
    expect(told(await rankingOf(phone))).toEqual([
      ['Olivo Dos', 35, 1],
      ['Olivo Uno', 20, 2],
    ]);
  });
});

describe('the answer (R389)', () => {
  it.each([
    [THU, 'current', 3],
    [NEXT_MON, 'previous', 7],
  ])('E08-REQ-54: on %s: as it was sent, and nothing more', async (today, kind, finishedDays) => {
    const { world, phoneOf } = await played(today);

    const sent = JSON.parse(await (await (await phoneOf('kid')).get(RANKING)).text());

    expect(sent).toStrictEqual({
      serverNow: at(today),
      memberId: world.kid.id,
      week: { kind, firstDay: MON, lastDay: SUN, finishedDays },
      families: [
        {
          id: world.familyB.id,
          name: 'Olivo Dos',
          own: false,
          // 2 of 6 and 2 of 14, and 1 of 9 and 1 of 21.
          score: today === THU ? 35 : 15,
          position: 1,
        },
        {
          id: world.familyA.id,
          name: 'Olivo Uno',
          own: true,
          score: today === THU ? 10 : 5,
          position: 2,
        },
      ],
    });
  });
});

describe('what a Member learns (R401, R402)', () => {
  it('E08-REQ-54 (INV-1, D-E08-62): nothing of today: it is the same all day, whatever anybody does', async () => {
    const world = await clanOf(1, 1, 2);
    await playedBy(world.families[1], [[MON]]);
    const early = await readOn(world, THU, 0);

    for (const member of world.members) {
      for (const type of ['care.performed', 'interaction.emote', 'visit.made'] as const) {
        await seedPlayed(member, [THU], type);
      }
    }

    for (const hours of [9, 12.1, 23.99]) {
      const { serverNow: _now, ...read } = await readOn(world, THU, hours);
      const { serverNow: _early, ...usual } = early;
      expect(read).toStrictEqual(usual);
    }
  });

  it('E08-REQ-54 (INV-6): not who has played, nor when, nor what they did', async () => {
    const same = async (seed: (world: Awaited<ReturnType<typeof clanOf>>) => Promise<unknown>) => {
      await resetDatabase();
      const world = await clanOf(1, 3);
      await seed(world);
      const { week, families } = await readOn(world, THU);
      return { week, families: families.map(({ id: _, ...family }) => family) };
    };

    const usual = await same(({ families }) => playedBy(families[1], [[MON, TUE], [WED], []]));
    for (const [what, days] of [
      ['other people', [[], [MON, TUE], [WED]]],
      ['only one', [[MON, TUE, WED], [], []]],
      ['all on one day', [[WED], [WED], [WED]]],
    ] as const) {
      expect(await same(({ families }) => playedBy(families[1], days)), what).toStrictEqual(usual);
    }
    const byEmotes = await same(async ({ families }) => {
      for (const member of families[1]?.members ?? []) {
        await seedPlayed(member, [TUE, TUE, TUE], 'interaction.emote');
      }
    });
    expect(byEmotes, 'something else, many times').toStrictEqual(usual);
  });

  it('E08-REQ-54: nobody by their name or id, nor an instant, nor that there is anybody retired', async () => {
    const { world, everybody, phoneOf, retire } = await played();
    await seedJoined(world.tutor, TUE);
    await seedJoined(world.otherTutor, WED);
    await retire(world.other.id);

    const text = await (await (await phoneOf('kid')).get(RANKING)).text();

    for (const { id, display_name: name } of [...everybody, world.retired]) {
      if (id !== world.kid.id) expect(text).not.toContain(id);
      expect(text).not.toContain(name);
    }
    // Neither the day on which somebody arrived nor one that somebody played: only both ends of the week.
    expect([...new Set(text.match(/\d{4}-\d{2}-\d{2}/g))].sort()).toEqual([MON, SUN]);
    expect(text.match(/\d{13}/g)).toEqual([String(at(THU))]);
  });

  it('E08-REQ-54 (R401): a 0 says that nobody of that Family has played, and anything else, that somebody has', async () => {
    const world = await clanOf(12, 12);
    await playedBy(world.families[1], [[SAT]]);

    // 1 of 84.
    expect(told(await readOn(world, NEXT_MON))).toEqual([
      ['Olivo Dos', 5, 1],
      ['Olivo Uno', 0, 2],
    ]);
    expect(WEEK, 'control').toContain(SAT);
  });
});

it('AD-16 (R402): the log has the route, and nothing of the answer', async () => {
  const { world, everybody, phoneOf } = await played();
  const phone = await phoneOf('kid');
  const logs = captureConsole();

  const { families } = await rankingOf(phone);
  await phone.get(`${RANKING}?week=2026-12-28`);
  await newBrowser().get(RANKING);

  const records = logs.lines.flat() as Record<string, unknown>[];
  expect(records.map((record) => record[LOG_KEYS.status])).toEqual([200, 200, 401]);
  const allowed: string[] = Object.values(LOG_KEYS);
  for (const record of records) {
    expect(Object.keys(record).filter((key) => !allowed.includes(key))).toEqual([]);
    expect(String(record[LOG_KEYS.route])).toMatch(/^(GET )?\/api\/ranking$/);
  }
  expect(families, 'control').toHaveLength(2);
  for (const secret of [
    ...[MON, SUN, '2026-12-28', 'finishedDays', 'score', 'position'],
    ...[world.familyA, world.familyB].flatMap(({ id, name }) => [id, name]),
    ...everybody.flatMap(({ id, display_name: name }) => [id, name]),
  ]) {
    expect(logs.text(), secret).not.toContain(secret);
  }
});

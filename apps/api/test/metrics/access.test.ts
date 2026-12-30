/** Who may read the figures, in which order they are refused, and what a read leaves behind. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { newBrowser } from '../support/browser';
import { captureConsole } from '../support/console';
import { resetDatabase } from '../support/database';
import { expectCode, expectInvalid } from '../support/entry-and-me';
import { testEnv } from '../support/env';
import { expectEnvelope } from '../support/envelope';
import { snapshot, snapshotExceptRenewal, update } from '../support/inspect';
import {
  answered,
  clanOf,
  clockAt,
  during,
  endOf,
  phoneAt,
  readMetrics,
  seedCareOn,
  seedNeglectedPet,
  startOf,
} from '../support/metrics';
import { MINUTE } from '../support/pin-session';
import { createD1Store, LOG_KEYS, type Store } from '../support/seams';
import { seedMember } from '../support/seed';
import { withPass } from '../support/world';

beforeEach(resetDatabase);
afterEach(() => vi.restoreAllMocks());

/** When these read: week 3 is the latest closed one. */
const NOW = during(4, 0);

const CALLERS = [
  'without a session',
  'with only a pass',
  'a Member',
  'a family admin',
  'a Member with a temporary PIN',
  'the clan admin with a temporary PIN',
  'the clan admin',
  'the clan admin with an old PIN',
] as const;
type Caller = (typeof CALLERS)[number];

async function phoneOf(caller: Caller) {
  const world = await clanOf(3);
  const [admin, member, tutor] = world.members;
  if (!admin || !member || !tutor) throw new Error('three Members are needed');
  await update('members', tutor.id, { role: 'family_admin' });
  if (caller === 'without a session') return newBrowser({ clock: clockAt(NOW) });
  if (caller === 'with only a pass') {
    const phone = newBrowser({ clock: clockAt(NOW) });
    await withPass(phone, admin.family_id, world.codeId);
    return phone;
  }
  const who = caller === 'a family admin' ? tutor : caller.startsWith('a Member') ? member : admin;
  if (caller.endsWith('temporary PIN')) await update('members', who.id, { pin_temporary: 1 });
  const pinVerifiedAt = caller.endsWith('old PIN') ? NOW - 30 * MINUTE : NOW;
  return phoneAt(NOW, who, world.codeId, { pinVerifiedAt });
}

const NOBODY: Caller[] = ['without a session', 'with only a pass'];
const ADMINS: Caller[] = ['the clan admin', 'the clan admin with an old PIN'];
const OTHERS = CALLERS.filter((caller) => !NOBODY.includes(caller) && !ADMINS.includes(caller));

/** No week, one that is closed and one that is not. */
const QUERIES = ['', '?week=1', '?week=99'];

describe.each(QUERIES)('asked with «%s»', (query) => {
  it.each(NOBODY)('E02-REQ-130: %s is unauthenticated', async (caller) => {
    const response = await readMetrics(await phoneOf(caller), query);

    await expectCode(response, 401, 'unauthenticated');
  });

  it.each(OTHERS)('E02-REQ-130: %s is forbidden', async (caller) => {
    const response = await readMetrics(await phoneOf(caller), query);

    await expectCode(response, 403, 'forbidden');
  });

  it.each(ADMINS)('E02-REQ-130, E02-REQ-124: %s is answered, without any PIN', async (caller) => {
    const response = await readMetrics(await phoneOf(caller), query);

    if (query === '?week=99') await expectInvalid(response, ['week']);
    else expect(await answered(response)).toMatchObject({ latestClosedWeek: 3 });
  });
});

describe('a query of the wrong shape', () => {
  it.each(CALLERS)('E02-REQ-124, E02-REQ-130: is refused first, also %s', async (caller) => {
    const phone = await phoneOf(caller);

    await expectInvalid(await readMetrics(phone, '?week=abc'), ['week']);
    await expectInvalid(await readMetrics(phone, '?clan=1'), ['clan']);
  });
});

/** A Clan with something of everything, and a Carogotchi with changes that nobody saved. */
async function busyClan() {
  const world = await clanOf(2, 1);
  const [, kid, other] = world.members;
  if (!kid || !other) throw new Error('two Members are needed');
  await seedCareOn(other, 1, [0, 1, 2]);
  const pet = await seedNeglectedPet(kid.id, startOf(1) + MINUTE);
  return { world, pet };
}

describe('a read', () => {
  it('E02-REQ-131: with `X-Refresh: auto` writes nothing at all', async () => {
    const { world } = await busyClan();
    const admin = await world.adminAt(NOW);
    const before = await snapshot();

    for (const query of ['', '?week=1']) {
      await answered(await readMetrics(admin, query, { 'x-refresh': 'auto' }));
    }

    expect(await snapshot()).toEqual(before);
  });

  it('E02-REQ-131: without it, only renews the session', async () => {
    const { world } = await busyClan();
    const admin = await world.adminAt(NOW - MINUTE);
    admin.app.clock.advance(MINUTE);
    const before = await snapshotExceptRenewal();

    await answered(await readMetrics(admin, '?week=1'));

    const after = await snapshotExceptRenewal();
    const unused = ({ last_used_at: _, ...row }: Record<string, unknown>) => row;
    const comparable = (all: typeof before) => ({
      ...all,
      sessions: all.sessions?.map(unused),
      device_passes: all.device_passes?.map(unused),
    });
    expect(comparable(after)).toEqual(comparable(before));
  });

  it('E02-REQ-131: asks the same number of queries for any week, with a LIMIT on what grows', async () => {
    const { world } = await busyClan();
    const real = createD1Store(testEnv.DB);
    let asked: string[] = [];
    const store: Store = {
      ping: (() => real.ping()) as Store['ping'],
      commitBatch: ((...args) => real.commitBatch(...args)) as Store['commitBatch'],
      query: ((...args) => {
        asked.push(args[0]);
        return real.query(...args);
      }) as Store['query'],
    };
    const admin = await world.adminAt(during(30, 0), { store });
    const count = async (week: number) => {
      asked = [];
      await answered(await readMetrics(admin, `?week=${week}`, { 'x-refresh': 'auto' }));
      return asked.length;
    };

    expect(await count(29)).toBe(await count(1));

    const growing = asked.filter((sql) => /\bFROM\s+(activity|carogotchis)\b/i.test(sql));
    expect(growing.length).toBeGreaterThan(0);
    for (const sql of growing) expect(sql).toMatch(/\bLIMIT\b/i);
  });

  it('E02-REQ-130, E02-REQ-131: nothing personal reaches the console, also when it fails', async () => {
    const { world, pet } = await busyClan();
    const real = createD1Store(testEnv.DB);
    const broken: Store = {
      ping: (() => real.ping()) as Store['ping'],
      commitBatch: ((...args) => real.commitBatch(...args)) as Store['commitBatch'],
      query: ((...args) =>
        /\bFROM\s+activity\b/i.test(args[0])
          ? Promise.reject(new Error('refused by the test'))
          : real.query(...args)) as Store['query'],
    };
    const admin = await world.adminAt(NOW);
    const failing = await world.adminAt(NOW, { store: broken });
    const kid = await phoneAt(
      NOW,
      world.members[1] as { id: string; family_id: string },
      world.codeId,
    );
    const logs = captureConsole();

    await answered(await readMetrics(admin, '?week=1'));
    await expectCode(await readMetrics(kid, '?week=1'), 403, 'forbidden');
    await expectInvalid(await readMetrics(admin, '?week=99'), ['week']);
    await expectEnvelope(await readMetrics(failing, '?week=1'), 500, 'internal');

    const records = logs.lines.flat() as Record<string, unknown>[];
    expect(records.length).toBeGreaterThanOrEqual(4);
    const allowed: string[] = Object.values(LOG_KEYS);
    for (const record of records) {
      if (typeof record !== 'object') continue;
      expect(Object.keys(record).filter((key) => !allowed.includes(key))).toEqual([]);
    }
    const secrets = [pet.id, pet.name as string, 'Olivo', 'Los Olivos', 'week='];
    for (const member of world.members) {
      secrets.push(member.id, member.family_id, member.display_name);
    }
    for (const secret of secrets) expect(logs.text()).not.toContain(secret);
  });

  it('E02-REQ-131: tells only counts, though the Clan has names and ids', async () => {
    const { world } = await busyClan();
    await seedMember(world.families[0]?.id as string, { name: 'Zarzamora' });

    const body = await answered(await readMetrics(await world.adminAt(endOf(1)), '?week=1'));

    const leaves = (value: unknown): unknown[] =>
      value && typeof value === 'object' ? Object.values(value).flatMap(leaves) : [value];
    for (const leaf of leaves(body)) {
      if (typeof leaf === 'string') expect(leaf).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      else if (typeof leaf === 'number') expect(Number.isInteger(leaf)).toBe(true);
      else expect(typeof leaf).toBe('boolean');
    }
    expect(Object.keys(body as object).sort()).toEqual(
      [
        'counters',
        'firstDay',
        'lastDay',
        'latestClosedWeek',
        'okr1',
        'okr2',
        'okr3',
        'okr4',
        'week',
      ].sort(),
    );
  });
});

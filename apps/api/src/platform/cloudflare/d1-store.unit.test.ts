import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  DAILY_MAX,
  facts,
  seedAdult,
  seedBaby,
  seedCarogotchi,
  seedPendingEgg,
  seedResting,
  seedStreak,
  seedUsage,
} from '../../../test/support/carogotchis';
import { TEST_NOW } from '../../../test/support/clock';
import { resetDatabase } from '../../../test/support/database';
import { fillFamily, MAX_ACTIVE_MEMBERS, seedClanWith } from '../../../test/support/families';
import { seedStack } from '../../../test/support/items';
import { seedClan, seedFamily, seedFamilyCode, seedMember } from '../../../test/support/seed';
import { clanDay } from '../../features/activity/clan-day';
import { newFact } from '../../features/activity/facts';
import { type Guard, type ItemQuantityAtLeast, RetryableStoreError } from '../../store/store';
import { createD1Store } from './d1-store';

it('leaves a CHECK failure other than the guard one as it is', async () => {
  await env.DB.exec('CREATE TABLE things (total INTEGER NOT NULL CHECK (total >= 0))');

  const failure = createD1Store(env.DB).commitBatch({
    guards: [],
    statements: [{ sql: 'INSERT INTO things VALUES (-1)', params: [] }],
  });

  await expect(failure).rejects.toThrow('CHECK constraint failed');
  await expect(failure).rejects.not.toBeInstanceOf(RetryableStoreError);
});

describe('domain guards', () => {
  const commit = (guard: Guard) =>
    createD1Store(env.DB).commitBatch({ guards: [guard], statements: [] });

  beforeEach(resetDatabase);

  it('statusIs holds only for an existing row with that status', async () => {
    const family = await seedFamily((await seedClan()).id);
    const { id } = await seedFamilyCode(family.id, '7K3MQ9XW2T');
    const guard = { name: 'statusIs', table: 'family_codes', id, status: 'active' } as const;

    await expect(commit(guard)).resolves.toEqual({ facts: [] });
    for (const stale of [{ status: 'annulled' }, { id: 'nobody' }]) {
      await expect(commit({ ...guard, ...stale })).rejects.toBeInstanceOf(RetryableStoreError);
    }
  });

  it('credentialIs holds only for an active Member with that PIN', async () => {
    const family = await seedFamily((await seedClan()).id);
    const { id: memberId, pin_hmac } = await seedMember(family.id);
    const guard = { name: 'credentialIs', memberId, pinHmac: String(pin_hmac) } as const;

    await expect(commit(guard)).resolves.toEqual({ facts: [] });
    await expect(commit({ ...guard, pinHmac: 'ff' })).rejects.toBeInstanceOf(RetryableStoreError);

    await env.DB.prepare(
      "UPDATE members SET status = 'retired', pin_hmac = NULL, pin_salt = NULL WHERE id = ?",
    )
      .bind(memberId)
      .run();
    await expect(commit(guard)).rejects.toBeInstanceOf(RetryableStoreError);
  });

  it('versionIs holds only for the version that was read', async () => {
    const { id, version } = await seedFamily((await seedClan()).id);
    const guard = { name: 'versionIs', table: 'families', id, version } as const;

    await expect(commit(guard)).resolves.toEqual({ facts: [] });
    await expect(commit({ ...guard, version: 9 })).rejects.toBeInstanceOf(RetryableStoreError);
  });

  it('memberActive holds only for an active Member, with that role if one is given', async () => {
    const family = await seedFamily((await seedClan()).id);
    const { id: memberId } = await seedMember(family.id, { name: 'Tutora', role: 'family_admin' });
    const { id: retired } = await seedMember(family.id, { name: 'Retirada', retired: true });
    const guard = { name: 'memberActive', memberId } as const;

    await expect(commit(guard)).resolves.toEqual({ facts: [] });
    await expect(commit({ ...guard, role: 'family_admin' })).resolves.toEqual({ facts: [] });
    for (const stale of [
      { role: 'member' as const },
      { memberId: 'nobody' },
      { memberId: retired },
      { memberId: retired, role: 'member' as const },
    ]) {
      await expect(commit({ ...guard, ...stale })).rejects.toBeInstanceOf(RetryableStoreError);
    }
  });

  it('activeMembersBelow counts the active Members of that Family only', async () => {
    const { families } = await seedClanWith([
      { name: 'Olivo Uno', members: [{ name: 'Alba' }, { name: 'Retirada', retired: true }] },
      { name: 'Olivo Dos', members: [{ name: 'Clara' }] },
    ]);
    const familyId = families[0]?.family.id ?? '';
    const guard = { name: 'activeMembersBelow', familyId, max: MAX_ACTIVE_MEMBERS } as const;

    await fillFamily(familyId, MAX_ACTIVE_MEMBERS - 1);
    await expect(commit(guard)).resolves.toEqual({ facts: [] });

    await fillFamily(familyId);
    await expect(commit(guard)).rejects.toBeInstanceOf(RetryableStoreError);
  });
});

describe('the guards of the game', () => {
  const commit = (guard: Guard) =>
    createD1Store(env.DB).commitBatch({ guards: [guard], statements: [] });
  const newMember = async () => seedMember((await seedFamily((await seedClan()).id)).id);

  beforeEach(resetDatabase);

  it('versionIs reaches a Carogotchi', async () => {
    const { id, version } = await seedCarogotchi((await newMember()).id);
    const guard = { name: 'versionIs', table: 'carogotchis', id, version } as const;

    await expect(commit(guard)).resolves.toEqual({ facts: [] });
    await expect(commit({ ...guard, version: 9 })).rejects.toBeInstanceOf(RetryableStoreError);
  });

  it('usageBelow counts the uses of that Member on that day, and none without a row', async () => {
    const { id: memberId } = await newMember();
    const guard = {
      name: 'usageBelow',
      memberId,
      usageType: 'command',
      clanDay: clanDay(TEST_NOW),
      max: DAILY_MAX,
    } as const;
    await expect(commit(guard)).resolves.toEqual({ facts: [] });

    await seedUsage(memberId, DAILY_MAX - 1);
    await expect(commit(guard)).resolves.toEqual({ facts: [] });

    await env.DB.prepare('UPDATE daily_usage SET count = count + 1').run();
    await expect(commit(guard)).rejects.toBeInstanceOf(RetryableStoreError);
    await expect(commit({ ...guard, clanDay: '2026-01-16' })).resolves.toEqual({ facts: [] });
  });
});

describe('itemQuantityAtLeast', () => {
  beforeEach(resetDatabase);

  it('counts the units of that Member and that item, and does not hold without a row', async () => {
    const family = await seedFamily((await seedClan()).id);
    const { id: memberId } = await seedMember(family.id);
    const { id: another } = await seedMember(family.id, { name: 'Clara' });
    const guard: ItemQuantityAtLeast = {
      name: 'itemQuantityAtLeast',
      memberId,
      itemId: 'one',
      min: 2,
    };
    const commit = (changes: Partial<ItemQuantityAtLeast>) =>
      createD1Store(env.DB).commitBatch({ guards: [{ ...guard, ...changes }], statements: [] });
    await seedStack(memberId, 'one', 2);
    await seedStack(memberId, 'used-up', 0);

    await expect(commit({})).resolves.toEqual({ facts: [] });
    await expect(commit({ itemId: 'used-up', min: 0 })).resolves.toEqual({ facts: [] });
    for (const lacking of [
      { min: 3 },
      { itemId: 'used-up', min: 1 },
      { itemId: 'none', min: 0 },
      { memberId: another, min: 0 },
    ]) {
      await expect(commit(lacking)).rejects.toBeInstanceOf(RetryableStoreError);
    }
  });
});

describe('the guards of who is at home', () => {
  beforeEach(resetDatabase);

  it('count those of that Member that do not rest, and only one of them counts the eggs', async () => {
    const family = await seedFamily((await seedClan()).id);
    const { id: memberId } = await seedMember(family.id);
    const { id: another } = await seedMember(family.id, { name: 'Clara' });
    const holds = async (guard: Guard) => {
      const batch = createD1Store(env.DB).commitBatch({ guards: [guard], statements: [] });
      return batch.then(
        () => true,
        (error) => {
          expect(error).toBeInstanceOf(RetryableStoreError);
          return false;
        },
      );
    };
    const below = (max: number) => holds({ name: 'carogotchisAtHomeBelow', memberId, max });
    const atLeast = (min: number) => holds({ name: 'nonEggAtHomeAtLeast', memberId, min });
    await seedAdult(another);
    expect([await below(1), await atLeast(1)]).toEqual([true, false]);

    await seedCarogotchi(memberId);
    await seedBaby(memberId);
    await seedAdult(memberId);
    await seedResting(memberId);

    expect([await below(3), await below(4)]).toEqual([false, true]);
    expect([await atLeast(2), await atLeast(3)]).toEqual([true, false]);
  });
});

describe('the guards of the streak and of an egg that waits', () => {
  beforeEach(resetDatabase);

  it('find the streak by its Member, and the egg by its grant', async () => {
    const family = await seedFamily((await seedClan()).id);
    const { id: memberId } = await seedMember(family.id);
    const store = createD1Store(env.DB);
    const commit = (guard: Guard) => store.commitBatch({ guards: [guard], statements: [] });
    const streak = { name: 'versionIs', table: 'streaks', id: memberId, version: 1 } as const;
    // Without a row there is no version to have.
    await expect(commit(streak)).rejects.toBeInstanceOf(RetryableStoreError);

    await seedStreak(memberId, { current: 2, last_day: '2026-01-14' });
    const egg = await seedPendingEgg(memberId);
    const waits = { name: 'statusIs', table: 'grants', id: egg.id, status: 'pending' } as const;

    await expect(commit(streak)).resolves.toEqual({ facts: [] });
    await expect(commit(waits)).resolves.toEqual({ facts: [] });
    for (const stale of [
      { ...streak, version: 2 },
      { ...waits, status: 'delivered' },
    ]) {
      await expect(commit(stale)).rejects.toBeInstanceOf(RetryableStoreError);
    }
  });
});

describe('the facts of a batch', () => {
  beforeEach(resetDatabase);

  async function egg() {
    const member = await seedMember((await seedFamily((await seedClan()).id)).id);
    const { id: carogotchiId } = await seedCarogotchi(member.id);
    const person = { memberId: member.id, familyId: member.family_id };
    const common = { carogotchiId, owner: person, occurredAt: TEST_NOW, recordedAt: TEST_NOW };
    const warmed = () =>
      newFact({ ...common, type: 'care.performed', actor: person, payload: { action: 'warm' } });
    return { common, person, warmed };
  }

  it('come back with a seq that grows, and are stored with ids and their Clan day', async () => {
    const { common, person, warmed } = await egg();
    const store = createD1Store(env.DB);
    const [one, two, three] = [warmed(), warmed(), warmed()];

    const first = await store.commitBatch({ guards: [], statements: [], facts: [one, two] });
    const second = await store.commitBatch({ guards: [], statements: [], facts: [three] });

    expect(first).toEqual({
      facts: [
        { ...one, seq: 1 },
        { ...two, seq: 2 },
      ],
    });
    expect(second).toEqual({ facts: [{ ...three, seq: 3 }] });
    expect((await facts())[0]).toEqual({
      seq: 1,
      id: one.id,
      type: 'care.performed',
      actor_member_id: person.memberId,
      actor_family_id: person.familyId,
      carogotchi_id: common.carogotchiId,
      other_carogotchi_id: null,
      owner_member_id: person.memberId,
      owner_family_id: person.familyId,
      origin: null,
      clan_day: clanDay(TEST_NOW),
      occurred_at: TEST_NOW,
      recorded_at: TEST_NOW,
      payload: { action: 'warm' },
    });
  });

  it('are saved with everything else or not at all', async () => {
    const { warmed } = await egg();
    const store = createD1Store(env.DB);
    const fact = warmed();
    await store.commitBatch({ guards: [], statements: [], facts: [fact] });

    const repeated = store.commitBatch({
      guards: [],
      statements: [{ sql: 'UPDATE carogotchis SET warmth = warmth + 1', params: [] }],
      facts: [warmed(), fact],
    });

    await expect(repeated).rejects.toBeInstanceOf(RetryableStoreError);
    expect(await facts()).toHaveLength(1);
    expect(await env.DB.prepare('SELECT warmth FROM carogotchis').first('warmth')).toBe(0);
  });

  it('cannot be changed or deleted, also after the tests empty the tables', async () => {
    const { warmed } = await egg();
    await createD1Store(env.DB).commitBatch({ guards: [], statements: [], facts: [warmed()] });

    for (const sql of ["UPDATE activity SET type = 'other'", 'DELETE FROM activity']) {
      await expect(env.DB.prepare(sql).run()).rejects.toThrow('activity is append only');
    }
    expect(await facts()).toHaveLength(1);
  });
});

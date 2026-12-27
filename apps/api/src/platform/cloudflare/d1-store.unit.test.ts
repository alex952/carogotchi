import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { resetDatabase } from '../../../test/support/database';
import { fillFamily, MAX_ACTIVE_MEMBERS, seedClanWith } from '../../../test/support/families';
import { seedClan, seedFamily, seedFamilyCode, seedMember } from '../../../test/support/seed';
import { type Guard, RetryableStoreError } from '../../store/store';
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

    await expect(commit(guard)).resolves.toBeUndefined();
    for (const stale of [{ status: 'annulled' }, { id: 'nobody' }]) {
      await expect(commit({ ...guard, ...stale })).rejects.toBeInstanceOf(RetryableStoreError);
    }
  });

  it('credentialIs holds only for an active Member with that PIN', async () => {
    const family = await seedFamily((await seedClan()).id);
    const { id: memberId, pin_hmac } = await seedMember(family.id);
    const guard = { name: 'credentialIs', memberId, pinHmac: String(pin_hmac) } as const;

    await expect(commit(guard)).resolves.toBeUndefined();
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

    await expect(commit(guard)).resolves.toBeUndefined();
    await expect(commit({ ...guard, version: 9 })).rejects.toBeInstanceOf(RetryableStoreError);
  });

  it('memberActive holds only for an active Member, with that role if one is given', async () => {
    const family = await seedFamily((await seedClan()).id);
    const { id: memberId } = await seedMember(family.id, { name: 'Tutora', role: 'family_admin' });
    const { id: retired } = await seedMember(family.id, { name: 'Retirada', retired: true });
    const guard = { name: 'memberActive', memberId } as const;

    await expect(commit(guard)).resolves.toBeUndefined();
    await expect(commit({ ...guard, role: 'family_admin' })).resolves.toBeUndefined();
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
    await expect(commit(guard)).resolves.toBeUndefined();

    await fillFamily(familyId);
    await expect(commit(guard)).rejects.toBeInstanceOf(RetryableStoreError);
  });
});

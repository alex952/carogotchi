import { env } from 'cloudflare:workers';
import { beforeEach, expect, it } from 'vitest';
import { TEST_NOW } from '../../../test/support/clock';
import { resetDatabase } from '../../../test/support/database';
import { closeSession, sessionPast } from '../../../test/support/entry-notices';
import { update } from '../../../test/support/inspect';
import { DAY, signedIn } from '../../../test/support/world';
import { createD1Store } from '../../platform/cloudflare/d1-store';
import { type AccessTokens, resolveAccess } from './access';

beforeEach(resetDatabase);

const resolve = (tokens: AccessTokens, now = TEST_NOW) =>
  resolveAccess(createD1Store(env.DB), tokens, now);

it.each(['unused', 'age', 'shared'] as const)(
  'tells that a session is past its limit: %s',
  async (limit) => {
    const { session, pass } = await sessionPast(limit);

    expect(await resolve({ session: session.token, device: pass.token })).toEqual({
      sessionExpired: true,
      pass: { id: pass.id, familyId: pass.family_id },
    });
  },
);

it('says nothing about a session that is still good', async () => {
  const { session } = await signedIn();

  const access = await resolve({ session: session.token });

  expect(access.session?.id).toBe(session.id);
  expect(access.sessionExpired).toBeUndefined();
});

it('does not tell a closed session from one that never existed', async () => {
  const { session } = await sessionPast('unused');
  await closeSession(session.id);

  expect(await resolve({ session: session.token })).toEqual({});
  expect(await resolve({ session: 'A'.repeat(43) })).toEqual({});
  expect(await resolve({})).toEqual({});
});

it('does not explain an expired session of a retired Member', async () => {
  const { world, session } = await signedIn();
  await update('members', world.kid.id, { status: 'retired', pin_hmac: null, pin_salt: null });

  expect(await resolve({ session: session.token }, TEST_NOW + 91 * DAY)).toEqual({});
});

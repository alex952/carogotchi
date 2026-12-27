import { env } from 'cloudflare:workers';
import { beforeEach, expect, it } from 'vitest';
import { resetDatabase } from '../../../test/support/database';
import { expectEvents } from '../../../test/support/families';
import { createD1Store } from '../../platform/cloudflare/d1-store';
import { recordSecurityEvent } from './security-log';

beforeEach(resetDatabase);

it('records ids, type and instant, and nothing else', async () => {
  const event = {
    type: 'clan_bootstrapped',
    memberId: 'm',
    familyId: 'f',
    devicePassId: null,
  } as const;

  await createD1Store(env.DB).commitBatch({
    guards: [],
    statements: [recordSecurityEvent(event, 7)],
  });

  const { results } = await env.DB.prepare('SELECT * FROM security_events').all();
  expect(results).toEqual([
    {
      id: expect.stringMatching(/^[0-9a-f-]{36}$/),
      type: 'clan_bootstrapped',
      member_id: 'm',
      family_id: 'f',
      device_pass_id: null,
      occurred_at: 7,
    },
  ]);
});

it('leaves the Member and the Family of `clan_renamed` empty (AD-31)', async () => {
  const event = {
    type: 'clan_renamed',
    memberId: null,
    familyId: null,
    devicePassId: 'p',
  } as const;

  await createD1Store(env.DB).commitBatch({
    guards: [],
    statements: [recordSecurityEvent(event, 7)],
  });

  await expectEvents({ type: 'clan_renamed', devicePassId: 'p', at: 7 });
});

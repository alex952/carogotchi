/** The server refuses exactly what the shared rule calls weak: one function decides (E01-REQ-158). */
import { emptySchema } from '@caromagotchi/contracts/clan';
import { beforeEach, describe, expect, it } from 'vitest';
import { newBrowser } from '../support/browser';
import { resetDatabase } from '../support/database';
import { expectBare } from '../support/entry-notices';
import { testEnv } from '../support/env';
import { isWeakPin } from '../support/seams';
import { expectOk, seedWorld, withSession } from '../support/world';

beforeEach(resetDatabase);

/** A kid's phone with a session and a temporary PIN. */
async function choosing() {
  const world = await seedWorld();
  const phone = newBrowser();
  await withSession(phone, world.kid, world.codeA.id);
  const makeTemporary = () =>
    testEnv.DB.prepare('UPDATE members SET pin_temporary = 1 WHERE id = ?')
      .bind(world.kid.id)
      .run();
  await makeTemporary();
  return { phone, makeTemporary };
}

describe('the weak PIN rule of the server', () => {
  it.each(Array.from({ length: 10 }, (_, thousand) => thousand))(
    'E01-REQ-158: of the PINs that start with %i, me.choosePin refuses exactly those of the shared rule',
    async (thousand) => {
      const { phone, makeTemporary } = await choosing();
      const pins = Array.from(
        { length: 1000 },
        (_, i) => `${thousand}${String(i).padStart(3, '0')}`,
      );
      const refused: string[] = [];

      for (const pin of pins) {
        const response = await phone.post('/api/me/pin/choose', { newPin: pin });
        if (response.status === 200) {
          await makeTemporary();
          continue;
        }
        expect(response.status, pin).toBe(422);
        refused.push(pin);
      }

      expect(refused).toEqual(pins.filter(isWeakPin));
    },
    120_000,
  );

  it('E01-REQ-158, E01-REQ-157: a weak PIN sent directly answers pin_too_weak without details', async () => {
    const { phone } = await choosing();

    await expectBare(
      await phone.post('/api/me/pin/choose', { newPin: '1234' }),
      422,
      'pin_too_weak',
    );
    await expectOk(await phone.post('/api/me/pin/choose', { newPin: '2468' }), emptySchema);
  });
});

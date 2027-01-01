/** A cursor is only what the server gave (R378): nobody asks with an instant or an id of their own. */
import { beforeEach, describe, expect, it } from 'vitest';
import { success } from '../support/adoption';
import type { Browser } from '../support/browser';
import { watched } from '../support/carodex';
import { takeCare } from '../support/carogotchis';
import { resetDatabase } from '../support/database';
import { MINUTE, seedNeglectedPet } from '../support/metrics';
import { retiredByAdmin } from '../support/retirement';
import { told } from '../support/social';
import { seedWallFact, WALL, wallOf } from '../support/wall';
import { AN_UNKNOWN_ID, DAY } from '../support/world';
import { idsOf, NOW, neighbours, SCOPES, SECOND, sickIdOf } from './setup';

beforeEach(resetDatabase);

const INVALID = { status: 422, code: 'validation_failed', details: { fields: ['cursor'] } };

const ask = async (phone: Browser, cursor: string, scope = 'clan') =>
  told(await phone.get(`${WALL}?${new URLSearchParams({ scope, cursor })}`));

describe('no question about an instant is answered (R378)', () => {
  it.each([26, 200])(
    'D-E08-03: a binary search of the visit of somebody else learns nothing in %i questions',
    async (questions) => {
      const { kid, other, pet, phoneOf } = await neighbours();
      const secret = NOW - 9 * DAY - 5_432_109;
      await seedWallFact('visit.made', { actor: kid, owner: other, pet, at: secret });
      const spy = await phoneOf('otherTutor');

      const answers = new Set<string>();
      let [low, high] = [secret - 12 * 60 * MINUTE, secret + 13 * 60 * MINUTE];
      for (let asked = 0; asked < questions; asked += 1) {
        const middle = Math.floor((low + high) / 2);
        const owner = asked % 2 ? pet : { id: AN_UNKNOWN_ID };
        answers.add(JSON.stringify(await ask(spy, sickIdOf(owner, middle))));
        // It goes to the very instant and, once there, looks at both sides of it.
        if (high - low > 1) [low, high] = middle < secret ? [middle, high] : [low, middle];
        else [low, high] = [secret - questions + asked, secret + questions - asked];
      }

      expect([...answers]).toEqual([JSON.stringify(INVALID)]);
    },
  );

  it('D-E08-03: nor does a cursor that was given take another instant or another id', async () => {
    const { other, phone, seedVisits } = await neighbours();
    await seedVisits(30);
    const at = NOW - 18.5 * SECOND;
    const sick = await seedNeglectedPet(other.id, at);
    const cursor = (await wallOf(phone, { scope: 'clan' })).nextCursor as string;
    expect(cursor.startsWith(sickIdOf(sick, at)), 'control').toBe(true);
    await wallOf(phone, { scope: 'clan', cursor });

    const signature = cursor.slice(sickIdOf(sick, at).length);
    const last = cursor.at(-1) === 'A' ? 'B' : 'A';
    for (const invented of [
      sickIdOf(sick, at),
      `${sickIdOf(sick, at + 1)}${signature}`,
      `${sickIdOf({ id: AN_UNKNOWN_ID }, at)}${signature}`,
      `${AN_UNKNOWN_ID}${signature}`,
      cursor.slice(0, -1),
      `${cursor}A`,
      `${cursor.slice(0, -1)}${last}`,
      signature,
      signature.slice(1),
    ]) {
      expect(await ask(phone, invented), invented).toEqual(INVALID);
    }
  });
});

describe('what the Muro does not show is not confirmed (R378)', () => {
  it('E08-REQ-09: a stored fact and one that is not get the same answer, as quickly', async () => {
    const { kid, other, pet, phoneOf } = await neighbours();
    const at = NOW - 300 * MINUTE;
    const sadId = (instant: number) => `carogotchi.became_sad:${pet.id}:${instant}`;
    await seedWallFact('carogotchi.became_sad', { owner: other, pet, at, id: sadId(at) });
    // Healed since: there is no history of sickness (D-E08-16).
    await seedWallFact('carogotchi.became_sick', { owner: other, pet, at });
    const care = await seedWallFact('care.performed', { actor: other, pet, at });
    const old = await seedWallFact('visit.made', {
      actor: kid,
      owner: other,
      pet,
      at: NOW - 40 * DAY,
    });
    const { phone, asked } = watched(await phoneOf('otherTutor'));

    for (const scope of SCOPES) {
      const costs = new Set<number>();
      for (const cursor of [
        sadId(at),
        sadId(at + 1),
        sickIdOf(pet, at),
        sickIdOf(pet, at + 1),
        care.id,
        old.id,
        AN_UNKNOWN_ID,
        'abc',
      ]) {
        asked.length = 0;
        expect(await ask(phone, cursor, scope), cursor).toEqual(INVALID);
        costs.add(asked.length);
      }
      expect(costs.size, 'the same queries for all of them').toBe(1);
    }
  });
});

describe('one that was given always serves (R271, R286)', () => {
  it.each(['saved', 'healed', 'of a retired owner, unsaved'])(
    'E08-REQ-08: that of a sickness, once %s',
    async (what) => {
      const { world, other, phone, phoneOf, seedVisits } = await neighbours();
      const seeded = (await seedVisits(30)).map(({ id }) => id);
      const sick = await seedNeglectedPet(other.id, NOW - 18.5 * SECOND);
      const cursor = (await wallOf(phone, { scope: 'clan' })).nextCursor as string;

      if (what.startsWith('of a retired')) await retiredByAdmin(world, other.id);
      else {
        const owner = await phoneOf('other');
        await success(await takeCare(owner, sick.id, 'feed'));
        if (what === 'healed') {
          for (const action of ['heal', 'clean', 'play'] as const) {
            await takeCare(owner, sick.id, action);
          }
        }
      }

      const { entries } = await wallOf(phone, { scope: 'clan', cursor });
      expect(idsOf(entries).filter((id) => seeded.includes(id))).toEqual(seeded.slice(19));
    },
  );
});

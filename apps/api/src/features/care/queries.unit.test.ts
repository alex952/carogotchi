import { env } from 'cloudflare:workers';
import { transitionId } from '@caromagotchi/rules/care';
import { beforeEach, describe, expect, it } from 'vitest';
import { newBrowser } from '../../../test/support/browser';
import {
  EMPTY,
  facts,
  seedBaby,
  seedCarogotchi,
  takeCare,
} from '../../../test/support/carogotchis';
import { TEST_NOW } from '../../../test/support/clock';
import { resetDatabase } from '../../../test/support/database';
import { seedRoles, signInAs } from '../../../test/support/families';
import { snapshot } from '../../../test/support/inspect';
import { createD1Store } from '../../platform/cloudflare/d1-store';
import { listCarogotchisForMetrics, listCarogotchisOf, readCarogotchi } from './queries';

beforeEach(resetDatabase);

const MINUTE = 60_000;
const DAYS_ALONE = TEST_NOW + 3 * 24 * 60 * MINUTE;
const store = createD1Store(env.DB);

describe('the reads for other modules', () => {
  it('give it as it is then, with what nobody has saved, and write nothing', async () => {
    const { other } = await seedRoles();
    const { id } = await seedBaby(other.id, { version: 4 });
    const before = await snapshot();

    const reading = await readCarogotchi(store, id, DAYS_ALONE);

    expect(reading).toMatchObject({
      carogotchi: { id, ownerId: other.id, version: 4, stats: EMPTY, wellbeing: 'sick' },
      pendingTransitions: [
        {
          type: 'carogotchi.became_sad',
          occurredAt: TEST_NOW + 1920 * MINUTE,
          stats: ['food', 'happiness'],
        },
        { type: 'carogotchi.became_sick', occurredAt: TEST_NOW + 3360 * MINUTE },
      ],
    });
    expect(reading?.carogotchi).not.toHaveProperty('actions');
    expect(await listCarogotchisOf(store, other.id, DAYS_ALONE)).toEqual([reading]);
    expect(await snapshot()).toEqual(before);
  });

  it('list those of that Member only, from the oldest to the newest', async () => {
    const { other, kid } = await seedRoles();
    // Enough of them for the order of their random ids not to be this one by chance.
    const expected: string[] = [];
    for (let age = 0; age < 8; age += 1) {
      const { id } = await seedCarogotchi(other.id, { created_at: TEST_NOW - age });
      expected.unshift(id);
    }
    await seedBaby(kid.id);

    const found = await listCarogotchisOf(store, other.id, DAYS_ALONE);

    expect(found.map(({ carogotchi }) => carogotchi.id)).toEqual(expected);
    expect(found.flatMap(({ pendingTransitions }) => pendingTransitions)).toEqual([]);
  });

  it('find nothing of a retired Member nor of an id that is not one', async () => {
    const { retired } = await seedRoles();
    const { id } = await seedBaby(retired.id);

    expect(await listCarogotchisOf(store, retired.id, TEST_NOW)).toEqual([]);
    for (const unknown of [id, crypto.randomUUID(), 'not-an-id', '']) {
      expect(await readCarogotchi(store, unknown, TEST_NOW)).toBeNull();
    }
  });

  it('stop giving a transition once a command has saved it, with the same id', async () => {
    const world = await seedRoles();
    const { id } = await seedBaby(world.other.id);
    const phone = newBrowser();
    await signInAs(phone, world.other, world.codeB.id);
    phone.app.clock.advance(DAYS_ALONE - TEST_NOW);
    const pending = (await readCarogotchi(store, id, DAYS_ALONE))?.pendingTransitions ?? [];

    expect((await takeCare(phone, id, 'heal')).status).toBe(200);

    expect((await readCarogotchi(store, id, DAYS_ALONE))?.pendingTransitions).toEqual([]);
    const stored = (await facts()).map((fact) => (fact as { id?: unknown }).id);
    expect(stored).toEqual(expect.arrayContaining(pending.map((one) => transitionId(id, one))));
    expect(pending).toHaveLength(2);
  });

  it('E02-REQ-129: give `metrics` every one, retired owners too, without its name', async () => {
    const { other, retired, kid } = await seedRoles();
    const baby = await seedBaby(retired.id);
    const egg = await seedCarogotchi(other.id);
    await seedBaby(kid.id);
    const before = await snapshot();
    const until = TEST_NOW + 3360 * MINUTE;

    const found = await listCarogotchisForMetrics(store, [other.id, retired.id], until);

    expect(found).toHaveLength(2);
    expect(found).toContainEqual({
      id: egg.id,
      ownerId: other.id,
      hatchedAt: null,
      pendingTransitions: [],
    });
    expect(found).toContainEqual({
      id: baby.id,
      ownerId: retired.id,
      hatchedAt: TEST_NOW,
      pendingTransitions: [
        expect.objectContaining({ type: 'carogotchi.became_sad' }),
        { type: 'carogotchi.became_sick', occurredAt: until },
      ],
    });
    expect(await listCarogotchisForMetrics(store, [], until)).toEqual([]);
    expect(await snapshot()).toEqual(before);
  });
});

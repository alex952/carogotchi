/** What the batch of `member.retire` saves of the Carogotchis. */

import { beforeEach, describe, expect, it } from 'vitest';
import { stored } from '../support/adoption';
import { factLines, idsOf, NEGLECT } from '../support/care';
import { facts, seedBaby, seedCarogotchi, seedReadyEgg } from '../support/carogotchis';
import { TEST_NOW } from '../support/clock';
import { resetDatabase } from '../support/database';
import { rows } from '../support/inspect';
import { retireMember } from '../support/retirement';
import { clanDay } from '../support/seams';
import { MINUTE, setUp, stats } from './setup';

beforeEach(resetDatabase);

/** One falls sick before the retirement, the other was last saved ten minutes before it. */
async function twoPets() {
  const context = await setUp();
  const from = TEST_NOW - 3400 * MINUTE;
  const kid = context.world.kid.id;
  const neglected = await seedBaby(kid, { last_updated_at: from, created_at: from });
  const fresh = await seedBaby(kid, { last_updated_at: TEST_NOW - 10 * MINUTE });
  return { ...context, from, neglected, fresh };
}

describe('retiring a Member with two Carogotchis', () => {
  const AT = TEST_NOW + 30_000;

  it('E02-REQ-112: saves both as they are at `retired_at`, each with `version + 1`', async () => {
    const { clock, retire, neglected, fresh } = await twoPets();
    clock.advance(30_000);

    await retire();

    expect(await stored(neglected.id)).toEqual({
      ...neglected,
      ...stats(0, 400, 0, 400),
      wellbeing: 'sick',
      sad_since: null,
      growth_minutes: expect.any(Number),
      last_updated_at: TEST_NOW,
      version: 2,
    });
    expect(await stored(fresh.id)).toEqual({
      ...fresh,
      ...stats(7170, 7180, 7170, 7180),
      growth_minutes: 10,
      last_updated_at: TEST_NOW,
      version: 2,
    });
  });

  it('E02-REQ-112: saves the pending changes as facts at their minute, without an author', async () => {
    const { world, clock, retire, neglected, from } = await twoPets();
    clock.advance(30_000);
    const [sad, sick] = [NEGLECT.sad(from), NEGLECT.sick(from)];

    await retire();

    expect(await factLines()).toEqual([
      {
        type: sad.type,
        actor: null,
        at: sad.occurredAt,
        recorded: AT,
        payload: { stats: ['food', 'happiness'] },
      },
      { type: sick.type, actor: null, at: sick.occurredAt, recorded: AT, payload: {} },
    ]);
    const saved = await facts();
    expect(saved.map((fact) => (fact as { id?: string }).id)).toEqual(
      idsOf(neglected.id, [sad, sick]),
    );
    for (const fact of saved) {
      expect(fact).toMatchObject({
        carogotchi_id: neglected.id,
        owner_member_id: world.kid.id,
        owner_family_id: world.familyA.id,
        actor_family_id: null,
      });
    }
    expect(saved.map((fact) => (fact as { clan_day?: string }).clan_day)).toEqual(
      [sad.occurredAt, sick.occurredAt].map((at) => clanDay(at)),
    );
  });

  it('E02-REQ-112: is not a command of the day: no receipt, no use and no grant', async () => {
    const { retire } = await twoPets();
    const grants = await rows('grants');

    await retire();

    expect(await rows('command_receipts')).toEqual([]);
    expect(await rows('daily_usage')).toEqual([]);
    expect(await rows('grants')).toEqual(grants);
  });

  it('E02-REQ-112, E02-REQ-113: leaves the Carogotchis of everybody else as they were', async () => {
    const { world, retire } = await twoPets();
    const theirs = await seedBaby(world.other.id, { last_updated_at: TEST_NOW - 3400 * MINUTE });

    await retire();

    expect(await stored(theirs.id)).toEqual(theirs);
  });
});

it('E02-REQ-112: an egg changes only `version`, and `last_updated_at` by whole minutes', async () => {
  const { world, clock, retire } = await setUp();
  const egg = await seedReadyEgg(world.kid.id, { last_warmed_at: TEST_NOW - 5000 });
  const cold = await seedCarogotchi(world.kid.id);
  clock.advance(90_000);

  await retire();

  for (const before of [egg, cold]) {
    expect(await stored(before.id)).toMatchObject({
      name: null,
      stage: 'egg',
      warmth: before.warmth,
      last_warmed_at: before.last_warmed_at,
      hatched_at: null,
      evolved_at: null,
      created_at: TEST_NOW,
      last_updated_at: TEST_NOW + MINUTE,
      version: 2,
    });
  }
});

it('E02-REQ-112: one saved later than `retired_at` keeps its state, with `version + 1`', async () => {
  const { world, retire } = await setUp();
  const later = await seedBaby(world.kid.id, { last_updated_at: TEST_NOW + 5 * MINUTE });

  await retire();

  expect(await stored(later.id)).toEqual({ ...later, version: 2 });
  expect(await facts()).toEqual([]);
});

it('E02-REQ-112, E02-REQ-113: reaches every Carogotchi, also past the 50 of a list', async () => {
  const { world, retire, reactivate } = await setUp();
  for (let number = 0; number < 51; number += 1) await seedBaby(world.kid.id);
  const versions = async () => (await rows('carogotchis')).map(({ version }) => version);

  await retire();

  expect(await versions()).toEqual(Array(51).fill(2));
  await reactivate();
  expect(await versions()).toEqual(Array(51).fill(3));
});

it('E02-REQ-112: a retirement that is refused saves nothing of the Carogotchis', async () => {
  const { world, clock, phoneOf } = await setUp();
  const pet = await seedBaby(world.kid.id, { last_updated_at: TEST_NOW - 3400 * MINUTE });
  clock.advance(MINUTE);

  const response = await retireMember(await phoneOf('otherTutor'), world.kid.id);

  expect(response.status).toBeGreaterThanOrEqual(400);
  expect(await stored(pet.id)).toEqual(pet);
  expect(await facts()).toEqual([]);
});

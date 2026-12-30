/** What `care` gives to `metrics`: `listCarogotchisForMetrics` (E02-REQ-129, AD-46). */
import { beforeEach, describe, expect, it } from 'vitest';
import { seedBaby, seedCarogotchi } from '../support/carogotchis';
import { resetDatabase } from '../support/database';
import { testEnv } from '../support/env';
import { clanOf, endOf, MINUTE, SICK_AFTER, seedNeglectedPet } from '../support/metrics';
import { createD1Store, listCarogotchisForMetrics } from '../support/seams';
import { seedMember, seedRetirement } from '../support/seed';

beforeEach(resetDatabase);

const UNTIL = endOf(2);

const list = (memberIds: string[], until = UNTIL) =>
  listCarogotchisForMetrics(createD1Store(testEnv.DB), memberIds, until);

async function setUp() {
  const world = await clanOf(3);
  const [admin, kid, other] = world.members;
  if (!admin || !kid || !other) throw new Error('three Members are needed');
  return { world, admin, kid, other };
}

describe('listCarogotchisForMetrics', () => {
  it('E02-REQ-129: gives each one with its owner, its hatching and no name', async () => {
    const { kid } = await setUp();
    const pet = await seedBaby(kid.id, { name: 'Zarzamora', last_updated_at: UNTIL });

    const found = await list([kid.id]);

    expect(found).toEqual([
      {
        id: pet.id,
        ownerId: kid.id,
        hatchedAt: pet.hatched_at,
        restedAt: null,
        pendingTransitions: [],
      },
    ]);
    expect(JSON.stringify(found)).not.toContain('Zarzamora');
  });

  it('E02-REQ-129: has eggs, retired owners and every one of a Member, and only of those asked', async () => {
    const { admin, kid, other } = await setUp();
    const egg = await seedCarogotchi(kid.id);
    const own = [egg.id];
    for (let index = 0; index < 4; index += 1) {
      own.push((await seedBaby(kid.id, { last_updated_at: UNTIL })).id);
    }
    await seedRetirement(kid.id, UNTIL + MINUTE);
    const gone = await seedBaby(other.id, { last_updated_at: UNTIL });
    await seedRetirement(other.id, UNTIL + MINUTE);
    await seedBaby(admin.id);

    const found = await list([kid.id, other.id]);

    expect(found.map(({ id }) => id).sort()).toEqual([...own, gone.id].sort());
    expect(found.find(({ id }) => id === egg.id)?.hatchedAt).toBeNull();
  });

  it('E02-REQ-129: advances up to `until`, and no further', async () => {
    const { kid } = await setUp();
    const sickAt = UNTIL - MINUTE;
    const pet = await seedNeglectedPet(kid.id, sickAt);
    const types = async (until: number) =>
      (await list([kid.id], until))[0]?.pendingTransitions.map(({ type, occurredAt }) => ({
        type,
        occurredAt,
      }));
    const sad = {
      type: 'carogotchi.became_sad',
      occurredAt: expect.any(Number),
    };

    expect(await types(UNTIL)).toEqual([
      sad,
      { type: 'carogotchi.became_sick', occurredAt: sickAt },
    ]);
    expect(await types(sickAt - MINUTE)).toEqual([sad]);
    expect(await types(sickAt - SICK_AFTER)).toEqual([]);
    const after = await testEnv.DB.prepare('SELECT * FROM carogotchis WHERE id = ?')
      .bind(pet.id)
      .first();
    expect(after, 'it saves nothing').toEqual(pet);
  });

  it('E02-REQ-129, E02-REQ-131: takes more than 90 Members, and none', async () => {
    const { kid } = await setUp();
    const ids: string[] = [];
    for (let index = 0; index < 95; index += 1) {
      const member = await seedMember(kid.family_id, { name: `Relleno ${index}` });
      await seedBaby(member.id, { last_updated_at: UNTIL });
      ids.push(member.id);
    }

    expect((await list(ids)).map(({ ownerId }) => ownerId).sort()).toEqual([...ids].sort());
    expect(await list([])).toEqual([]);
  });
});

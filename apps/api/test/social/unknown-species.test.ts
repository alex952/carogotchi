/**
 * A Carogotchi whose Species the content does not know (D-E06-46). A published id is never removed,
 * so there is none unless something has gone wrong: it is left out, as the Carodex does, and one row
 * never leaves everybody without the Clan.
 */
import { beforeEach, expect, it } from 'vitest';
import { setUp } from '../collection/setup';
import { EMPTY, seedBaby, seedCarogotchi } from '../support/carogotchis';
import { resetDatabase } from '../support/database';
import { snapshotExceptRenewal } from '../support/inspect';
import { CLAN, clanOf, pageOf, pagePath, petsIn, told, visit, visited } from '../support/social';
import { AN_UNKNOWN_ID } from '../support/world';

beforeEach(resetDatabase);

const SICK = { wellbeing: 'sick', ...EMPTY } as const;
const LOST = { species_id: 'no-such-species' } as const;

it('E06-REQ-01 (D-E06-46): it is in no list, and everybody still reads the Clan', async () => {
  const { world, phoneOf } = await setUp();
  const known = await seedBaby(world.other.id, { ...SICK, name: 'Musgo' });
  await seedBaby(world.other.id, { ...SICK, ...LOST, name: 'Perdido' });
  await seedCarogotchi(world.tutor.id, LOST);

  for (const who of ['kid', 'tutor', 'admin', 'other', 'otherTutor'] as const) {
    const phone = await phoneOf(who);
    const seen = await clanOf(phone);

    expect(petsIn(seen), who).toEqual([known.id]);
    expect(
      seen.needHelp.map(({ carogotchi }) => carogotchi.name),
      who,
    ).toEqual(who === 'other' ? [] : ['Musgo']);
    // Its owner is there, as one without that one.
    expect(seen.families.flatMap(({ members }) => members)).toHaveLength(5);
    expect(await (await phone.get(CLAN)).text()).not.toContain('no-such-species');
  }
});

it('E06-REQ-07, E06-REQ-13 (D-E06-46): nobody visits it, and it looks as one that never was', async () => {
  const { world, phoneOf } = await setUp();
  const lost = await seedBaby(world.other.id, LOST);
  const known = await seedBaby(world.other.id);

  for (const who of ['kid', 'admin', 'otherTutor'] as const) {
    const phone = await phoneOf(who);
    const before = await snapshotExceptRenewal();

    expect(await told(await phone.get(pagePath(lost.id))), who).toEqual(
      await told(await phone.get(pagePath(AN_UNKNOWN_ID))),
    );
    const refused = await told(await visit(phone, lost.id));
    expect(refused, who).toEqual(await told(await visit(phone, AN_UNKNOWN_ID)));
    expect(refused).toMatchObject({ status: 404, code: 'not_found' });
    expect(await snapshotExceptRenewal(), 'nothing is written down').toEqual(before);
  }
  const phone = await phoneOf('kid');
  expect((await pageOf(phone, known.id)).carogotchi.id).toBe(known.id);
  await visited(phone, known.id);
});

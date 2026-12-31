/** «Who may read it» of CONTRACTS-8.1.md (R260 to R263), INV-1 (R292) and the log (R294). */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setUp } from '../collection/setup';
import { newBrowser } from '../support/browser';
import { expectOnlyRead, REFUSED, refusedPhone } from '../support/carodex';
import { seedBaby } from '../support/carogotchis';
import { captureConsole } from '../support/console';
import { resetDatabase } from '../support/database';
import { signInAs } from '../support/families';
import { snapshot } from '../support/inspect';
import { MINUTE, seedNeglectedPet } from '../support/metrics';
import { LOG_KEYS } from '../support/seams';
import { told } from '../support/social';
import { cursorAt, seedWallFact, WALL, wallOf } from '../support/wall';
import { AN_UNKNOWN_ID } from '../support/world';
import { EVERYBODY, idsOf, NOW, neighbours, SCOPES, sickIdOf } from './setup';

beforeEach(resetDatabase);
afterEach(() => vi.restoreAllMocks());

const UNAUTHENTICATED = { status: 401, code: 'unauthenticated' };
const invalid = (...fields: string[]) => ({
  status: 422,
  code: 'validation_failed',
  details: { fields },
});

/** Something from each Family, and one that is sick without anybody having saved it. */
async function busyClan() {
  const context = await setUp();
  const { world } = context;
  const pets = {
    kid: await seedBaby(world.kid.id, { name: 'Musgo' }),
    tutor: await seedBaby(world.tutor.id, { name: 'Brote' }),
    other: await seedBaby(world.other.id, { name: 'Brisa' }),
    otherTutor: await seedBaby(world.otherTutor.id, { name: 'Junco' }),
  };
  const [first, second, third, fourth] = [
    await seedWallFact('visit.made', { actor: world.kid, owner: world.other, pet: pets.other }),
    await seedWallFact('interaction.help', { actor: world.tutor, owner: world.kid, pet: pets.kid }),
    await seedWallFact('carogotchi.evolved', { actor: world.otherTutor, pet: pets.otherTutor }),
    await seedWallFact('carogotchi.hatched', { actor: world.tutor, pet: pets.tutor }),
  ];
  const sick = await seedNeglectedPet(world.other.id, NOW - 5 * MINUTE);
  const sickId = sickIdOf(sick, NOW - 5 * MINUTE);
  return {
    ...context,
    pets,
    sick,
    seen: {
      clan: [first.id, second.id, third.id, fourth.id, sickId].sort(),
      familyA: [first.id, second.id, fourth.id].sort(),
      familyB: [first.id, third.id, sickId].sort(),
    },
  };
}

describe('whoever has not entered (R260, R292)', () => {
  it.each(REFUSED)('E08-REQ-02 (INV-1): %s: %i %s', async (who, status, code) => {
    const { world } = await busyClan();
    const phone = await refusedPhone(world, who);
    const before = await snapshot();

    for (const scope of SCOPES) {
      // Whether there is such an entry is not told either.
      for (const cursor of ['', `&cursor=${AN_UNKNOWN_ID}`]) {
        expect(await told(await phone.get(`${WALL}?scope=${scope}${cursor}`))).toEqual({
          status,
          code,
        });
      }
    }

    expect(await snapshot()).toEqual(before);
  });

  it('E08-REQ-02: whoever is retired has no session left', async () => {
    const { phoneOf, retire } = await busyClan();
    const phone = await phoneOf('kid');
    await retire();

    for (const scope of SCOPES) {
      expect(await told(await phone.get(`${WALL}?scope=${scope}`))).toEqual(UNAUTHENTICATED);
    }
  });
});

describe('whoever has entered (R260, R261)', () => {
  it.each(EVERYBODY)('E08-REQ-01, E08-REQ-02: %s: their Family and the Clan', async (who) => {
    const { world, phoneOf, seen } = await busyClan();
    const phone = await phoneOf(who);
    const own = world[who].family_id === world.familyA.id ? seen.familyA : seen.familyB;

    const family = await wallOf(phone, { scope: 'family' });
    const clan = await wallOf(phone, { scope: 'clan' });

    expect(idsOf(family.entries).sort()).toEqual(own);
    expect(idsOf(clan.entries).sort()).toEqual(seen.clan);
    for (const { serverNow, memberId, today } of [family, clan]) {
      expect({ serverNow, memberId, today }).toEqual({
        serverNow: NOW,
        memberId: world[who].id,
        today: '2026-01-15',
      });
    }
  });

  it('E08-REQ-02 (R261): it is the same for everybody but `visitable` and `memberId`', async () => {
    const { phoneOf } = await busyClan();
    const readBy = async (who: (typeof EVERYBODY)[number], scope: (typeof SCOPES)[number]) => {
      const { memberId: _, entries, ...rest } = await wallOf(await phoneOf(who), { scope });
      return { ...rest, entries: entries.map(({ visitable: _own, ...entry }) => entry) };
    };

    const clan = await readBy('kid', 'clan');
    for (const who of EVERYBODY) expect(await readBy(who, 'clan'), who).toEqual(clan);
    const family = await readBy('kid', 'family');
    for (const who of ['tutor', 'admin'] as const) {
      expect(await readBy(who, 'family'), who).toEqual(family);
    }
    expect(await readBy('otherTutor', 'family')).toEqual(await readBy('other', 'family'));
  });

  it.each(['kid', 'tutor', 'admin'] as const)(
    'E08-REQ-02: %s does not need a recent PIN',
    async (who) => {
      const { world, seen } = await busyClan();
      const phone = newBrowser();
      await signInAs(phone, world[who], world.codeA.id, 'stale');

      expect(idsOf((await wallOf(phone, { scope: 'family' })).entries).sort()).toEqual(
        seen.familyA,
      );
      expect(idsOf((await wallOf(phone, { scope: 'clan' })).entries).sort()).toEqual(seen.clan);
    },
  );
});

describe('what the query says (R262)', () => {
  it.each<[string, string, string[]]>([
    ['nothing', '', ['scope']],
    ['an empty scope', '?scope=', ['scope']],
    ['another scope', '?scope=otro', ['scope']],
    ['that of story 8.3', '?scope=ranking', ['scope']],
    ['a scope in capitals', '?scope=CLAN', ['scope']],
    ['the scope twice', '?scope=family&scope=clan', ['scope']],
    ['the same scope twice', '?scope=clan&scope=clan', ['scope']],
    ['only a cursor', `?cursor=${AN_UNKNOWN_ID}`, ['scope']],
    ['an empty cursor', '?scope=clan&cursor=', ['cursor']],
    ['a cursor of 101 characters', `?scope=clan&cursor=${'a'.repeat(101)}`, ['cursor']],
    ['the cursor twice', `?scope=clan&cursor=${AN_UNKNOWN_ID}&cursor=${AN_UNKNOWN_ID}`, ['cursor']],
    ['the id of a Family', `?scope=family&familyId=${AN_UNKNOWN_ID}`, ['familyId']],
    ['the id of a Member', `?scope=family&memberId=${AN_UNKNOWN_ID}`, ['memberId']],
    ['a limit', '?scope=clan&limit=100', ['limit']],
  ])('E08-REQ-03, E08-REQ-09: %s: refused before the session', async (_, query, fields) => {
    const { world, phoneOf } = await busyClan();
    const phones = [
      newBrowser(),
      await refusedPhone(world, 'a Member with a temporary PIN'),
      await phoneOf('kid'),
      await phoneOf('admin'),
    ];
    const before = await snapshot();

    for (const phone of phones) {
      expect(await told(await phone.get(`${WALL}${query}`))).toEqual(invalid(...fields));
    }

    expect(await snapshot(), 'not even the session is renewed').toEqual(before);
  });

  it('E08-REQ-09: with a session, a cursor of nothing', async () => {
    const { phoneOf } = await busyClan();
    for (const who of EVERYBODY) {
      const phone = await phoneOf(who);
      for (const scope of SCOPES) {
        for (const cursor of ['abc', AN_UNKNOWN_ID, 'a'.repeat(100)]) {
          const sent = await phone.get(`${WALL}?scope=${scope}&cursor=${cursor}`);
          expect(await told(sent), `${who} ${cursor}`).toEqual(invalid('cursor'));
        }
      }
    }
  });
});

describe('it never writes (R263)', () => {
  it.each(SCOPES)('E08-REQ-28: %s, with a sickness that nobody has saved', async (scope) => {
    const { phoneOf, sick, seen } = await busyClan();
    const phone = await phoneOf('other');
    const id = sickIdOf(sick, NOW - 5 * MINUTE);
    expect(seen.clan, 'control').toContain(id);
    expect(idsOf((await wallOf(phone, { scope })).entries)).toContain(id);

    await expectOnlyRead(phone, `${WALL}?scope=${scope}`);
    await expectOnlyRead(phone, `${WALL}?scope=${scope}&cursor=${await cursorAt(id)}`);
  });

  it('E08-REQ-28: a refusal does not write either', async () => {
    const { phoneOf } = await busyClan();
    const phone = await phoneOf('kid');
    const before = await snapshot();

    const headers = { 'x-refresh': 'auto' };
    const sent = await phone.get(`${WALL}?scope=clan&cursor=abc`, headers);

    expect(sent.status).toBe(422);
    expect(await snapshot()).toEqual(before);
  });
});

it('AD-16 (R294): the log has the route without its query, whatever it answers', async () => {
  const { phone, seedVisits, kid, other, pet } = await neighbours();
  const [fact] = await seedVisits(21);
  const cursor = await cursorAt(fact?.id as string);
  const logs = captureConsole();

  await wallOf(phone, { scope: 'clan' });
  await wallOf(phone, { scope: 'family', cursor });
  await phone.get(`${WALL}?scope=clan&cursor=abc-${AN_UNKNOWN_ID}`);
  await phone.get(`${WALL}?scope=otro`);
  await newBrowser().get(`${WALL}?scope=clan&cursor=${cursor}`);

  const records = logs.lines.flat() as Record<string, unknown>[];
  expect(records).toHaveLength(5);
  const allowed: string[] = Object.values(LOG_KEYS);
  for (const record of records) {
    expect(Object.keys(record).filter((key) => !allowed.includes(key))).toEqual([]);
    expect(String(record[LOG_KEYS.route])).toMatch(/^(GET )?\/api\/wall$/);
  }
  expect(records.map((record) => record[LOG_KEYS.status])).toEqual([200, 200, 422, 422, 401]);
  const secrets = [cursor, AN_UNKNOWN_ID, 'scope', 'cursor', 'abc-', 'otro', pet.name, pet.id];
  for (const secret of [...secrets, kid.display_name, other.display_name, kid.id]) {
    expect(logs.text(), String(secret)).not.toContain(secret);
  }
});

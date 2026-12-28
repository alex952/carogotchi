/** Who may rename whose Carogotchi, and in which order a request is refused (story 2.4). */

import { beforeEach, describe, expect, it } from 'vitest';
import { answerOf } from '../support/admin';
import { everything } from '../support/adoption';
import { newBrowser } from '../support/browser';
import { renamePet, seedBaby, seedCarogotchi } from '../support/carogotchis';
import { resetDatabase } from '../support/database';
import { seedRoles, signInAs } from '../support/families';
import { seedMember } from '../support/seed';
import { AN_UNKNOWN_ID } from '../support/world';
import { phoneFor, type Roles, type Who } from './setup';

let world: Roles;

beforeEach(async () => {
  await resetDatabase();
  world = await seedRoles();
});

const PEOPLE: Who[] = ['kid', 'tutor', 'admin', 'other', 'otherTutor'];
/** `admin`, `tutor` and `kid` are of the first Family; the others, of the second. */
const FIRST: Who[] = ['kid', 'tutor', 'admin'];

function expected(who: Who, owner: Who, pin: 'recent' | 'stale'): string {
  if (who === owner) return '200';
  const sameFamily = FIRST.includes(who) === FIRST.includes(owner);
  const familyAdmin = who === 'tutor' || who === 'otherTutor';
  if (who !== 'admin' && !(familyAdmin && sameFamily)) return '403 forbidden';
  return pin === 'recent' ? '200' : '403 pin_required';
}

const MATRIX = PEOPLE.flatMap((who) =>
  PEOPLE.flatMap((owner) =>
    (['recent', 'stale'] as const).map(
      (pin) => [who, owner, pin, expected(who, owner, pin)] as const,
    ),
  ),
);

describe('the matrix of role, reach and PIN', () => {
  it.each(MATRIX)(
    'E02-REQ-97, E02-REQ-100, E02-REQ-101, E02-REQ-102: %s on that of %s with a %s PIN: %s',
    async (who, owner, pin, answered) => {
      const { phone } = await phoneFor(world, who, pin);
      const baby = await seedBaby(world[owner].id);
      const before = await everything();

      expect(await answerOf(await renamePet(phone, baby.id))).toBe(answered);

      if (answered !== '200') expect(await everything()).toEqual(before);
    },
  );
});

describe('the screen of another profile', () => {
  it.each([
    ['their own', 'kid', 'kid'],
    ['that of another, as an administrator', 'tutor', 'kid'],
  ] as const)('INV-10: renaming %s is forbidden and saves nothing', async (_, who, owner) => {
    const { phone } = await phoneFor(world, who);
    const baby = await seedBaby(world[owner].id, { name: 'Brote' });
    const egg = await seedCarogotchi(world[owner].id);
    const before = await everything();

    // The session of the browser is of `who`; the screen still shows somebody else.
    for (const shown of [world.admin.id, world.other.id, AN_UNKNOWN_ID]) {
      expect(await answerOf(await renamePet(phone, baby.id, 'Musgo', shown))).toBe('403 forbidden');
      // Before the name and the stage are looked at.
      expect(await answerOf(await renamePet(phone, baby.id, 'Brote', shown))).toBe('403 forbidden');
      expect(await answerOf(await renamePet(phone, egg.id, 'Musgo', shown))).toBe('403 forbidden');
    }

    expect(await everything()).toEqual(before);
    expect(await answerOf(await renamePet(phone, baby.id))).toBe('200');
  });

  it('INV-10: the id and the PIN are refused before it', async () => {
    const { phone } = await phoneFor(world, 'tutor', 'stale');
    const baby = await seedBaby(world.kid.id);
    const as = world.admin.id;

    expect(await answerOf(await renamePet(phone, AN_UNKNOWN_ID, 'Musgo', as))).toBe(
      '404 not_found',
    );
    expect(await answerOf(await renamePet(phone, baby.id, 'Musgo', as))).toBe('403 pin_required');
  });
});

describe('the order of the refusals', () => {
  it('E02-REQ-101: without a session it is unauthenticated, whatever the id', async () => {
    const baby = await seedBaby(world.kid.id);

    for (const id of [baby.id, AN_UNKNOWN_ID]) {
      expect(await answerOf(await renamePet(newBrowser(), id))).toBe('401 unauthenticated');
    }
  });

  it('E02-REQ-101: a temporary PIN is forbidden before anything is looked for', async () => {
    const fresh = await seedMember(world.familyA.id, {
      name: 'Nuevo',
      role: 'family_admin',
      temporaryPin: true,
    });
    const phone = newBrowser();
    await signInAs(phone, fresh, world.codeA.id, 'stale');
    const own = await seedBaby(fresh.id);
    const another = await seedBaby(world.kid.id);

    for (const id of [own.id, another.id, AN_UNKNOWN_ID]) {
      expect(await answerOf(await renamePet(phone, id))).toBe('403 forbidden');
    }
  });

  it.each(['kid', 'otherTutor', 'admin'] as const)(
    'E02-REQ-101, E02-REQ-102: for %s an unknown or malformed id, or one of a retired Member, is not_found',
    async (who) => {
      const { phone } = await phoneFor(world, who, 'stale');
      const retired = await seedBaby(world.retired.id);
      const retiredEgg = await seedCarogotchi(world.retired.id);
      const before = await everything();

      for (const id of [AN_UNKNOWN_ID, 'nope', retired.id, retiredEgg.id]) {
        expect(await answerOf(await renamePet(phone, id)), id).toBe('404 not_found');
      }
      expect(await everything()).toEqual(before);
    },
  );

  it('E02-REQ-101: reach is refused before the egg is looked at', async () => {
    const { phone } = await phoneFor(world, 'kid');
    const egg = await seedCarogotchi(world.other.id);

    expect(await answerOf(await renamePet(phone, egg.id))).toBe('403 forbidden');
  });

  it('E02-REQ-100: the PIN is asked for before the egg is looked at', async () => {
    const { phone } = await phoneFor(world, 'tutor', 'stale');
    const egg = await seedCarogotchi(world.kid.id);

    expect(await answerOf(await renamePet(phone, egg.id))).toBe('403 pin_required');
  });
});

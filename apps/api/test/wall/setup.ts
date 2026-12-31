/** What the tests of the Muro share. Its seeds and reads are in `../support/wall`. */
import type { WallEntry, WallScope } from '@caromagotchi/contracts/wall';
import { setUp } from '../collection/setup';
import type { Browser } from '../support/browser';
import { seedBaby } from '../support/carogotchis';
import { TEST_NOW } from '../support/clock';
import { clanDay } from '../support/seams';
import { personOf } from '../support/social';
import { everyPage, seedWallFact, wallOf } from '../support/wall';

export const NOW = TEST_NOW;
export const SECOND = 1000;
export const SCOPES = ['family', 'clan'] as const satisfies readonly WallScope[];
export const EVERYBODY = ['kid', 'tutor', 'admin', 'other', 'otherTutor'] as const;

type Pet = { id: string; name: string | null; species_id: string; stage: string };

/** All that the Muro says of a Carogotchi. */
export const wallPet = (pet: Pet, changes: object = {}) => ({
  id: pet.id,
  name: pet.name,
  speciesId: pet.species_id,
  stage: pet.stage,
  ...changes,
});

type Member = Parameters<typeof personOf>[0];

/** A whole entry: what is not given is null, `{}` or false. */
export const entryOf = (
  { id, type, clanDay: day }: { id: string; type: string; clanDay: string },
  who: {
    actor?: Member;
    owner?: Member;
    pet?: Pet;
    other?: Pet;
    detail?: object;
    visitable?: boolean;
  },
) => ({
  id,
  type,
  clanDay: day,
  actor: who.actor ? personOf(who.actor) : null,
  carogotchi: who.pet ? wallPet(who.pet) : null,
  other: who.other ? wallPet(who.other) : null,
  owner: who.owner ? personOf(who.owner) : null,
  detail: who.detail ?? {},
  visitable: who.visitable ?? false,
});

export const idsOf = (entries: readonly WallEntry[]) => entries.map(({ id }) => id);

/** The ids of every page, one after another. */
export const everyId = async (phone: Browser, scope: WallScope) =>
  idsOf((await everyPage(phone, scope)).flat());

/** The first page, by its ids. */
export const firstIds = async (phone: Browser, scope: WallScope = 'clan') =>
  idsOf((await wallOf(phone, { scope })).entries);

/** The entry of that id in the first page, or nothing. */
export const entryWith = async (phone: Browser, id: string, scope: WallScope = 'clan') =>
  (await wallOf(phone, { scope })).entries.find((entry) => entry.id === id);

export const SICK = 'carogotchi.became_sick';
export const sickIdOf = (pet: { id: string }, at: number) => `${SICK}:${pet.id}:${at}`;

/** That of a sickness, which nobody has made. */
export const sickEntry = (
  pet: Pet,
  owner: Member,
  at: number,
  { visitable = true, name = pet.name }: { visitable?: boolean; name?: string | null } = {},
) =>
  entryOf(
    { id: sickIdOf(pet, at), type: SICK, clanDay: clanDay(at) },
    { owner, pet: { ...pet, name }, visitable },
  );

/** The order of R270, written again: by instant and then by id, both from the highest. */
export const inOrder = (facts: readonly { id: string; at: number }[]) =>
  [...facts]
    .sort((one, other) => other.at - one.at || (one.id < other.id ? 1 : -1))
    .map(({ id }) => id);

/** The kid of the first Family with somebody of the second one, who has a baby called Brisa. */
export async function neighbours() {
  const context = await setUp();
  const { kid, other } = context.world;
  const mine = await seedBaby(kid.id, { name: 'Musgo' });
  const pet = await seedBaby(other.id, { name: 'Brisa' });
  /** `count` visits of the kid to Brisa, one second apart, from the newest, which is at `newest`. */
  const seedVisits = async (count: number, newest = NOW) => {
    const seeded = [];
    for (let index = 0; index < count; index += 1) {
      seeded.push(
        await seedWallFact('visit.made', {
          actor: kid,
          owner: other,
          pet,
          at: newest - index * SECOND,
        }),
      );
    }
    return seeded;
  };
  return { ...context, kid, other, mine, pet, seedVisits, phone: await context.phoneOf('kid') };
}

/** An id with that first letter: which one goes first of two of the same instant. */
export const idFrom = (start: string) =>
  `${start.padEnd(8, '0')}-0000-4000-8000-${Math.random().toString().slice(2, 14).padEnd(12, '0')}`;

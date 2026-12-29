/**
 * What the web says of the Species: their names and rarity come from the content (D-E05-24). The
 * pure part of the Carodex.
 */
import { findSpecies, species } from '@caromagotchi/content/species';
import type { Species } from '@caromagotchi/content/species-schema';

export type { Species };

/** Those that have a card: without the retired ones, in the order of the content. */
export const CATALOGUE: readonly Species[] = species.filter(({ retired }) => !retired);

/** `undefined` for one that is retired or that this web does not know (D-E05-62). */
export const cardOf = (id: string): Species | undefined => {
  const found = findSpecies(id);
  return found?.retired ? undefined : found;
};

export type Sign = 'common' | 'rare' | 'very_rare' | 'friendship';

/** One of friendship is never drawn: it has its own sign in the place of the rarity. */
export const signOf = (one: Species): Sign =>
  one.origin === 'friendship' ? 'friendship' : one.rarity;

export const SIGN_WORDS: Readonly<Record<Sign, string>> = {
  common: 'Común',
  rare: 'Rara',
  very_rare: 'Muy rara',
  friendship: 'De amistad',
};

export const BORN_OF_FRIENDSHIP = 'Nace de una amistad';
export const NOT_DISCOVERED = 'Aún no la has descubierto';
export const NOBODY_HAS_IT = 'Aún no la tiene nadie';

/** «La tiene Leo», «La tienen Leo, Marta y Sara» (D-E05-57). */
export const whoHasIt = (names: readonly string[]): string =>
  names.length === 1
    ? `La tiene ${names[0]}`
    : `La tienen ${names.slice(0, -1).join(', ')} y ${names.at(-1)}`;

/** The name of the button of a card. That of one to be discovered never says the Species. */
export const cardName = (one: Species, discovered: boolean): string => {
  const rarity = SIGN_WORDS[signOf(one)].toLowerCase();
  return discovered ? `${one.name}, ${rarity}, descubierta` : `Por descubrir, ${rarity}`;
};

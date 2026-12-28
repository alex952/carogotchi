/** E05 only adds ids to `clan.json`: the draw must already work with more than one. */
import { clan, species } from '@caromagotchi/content/data';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { adopted, kidAtHome } from '../support/adoption';
import { adopt, SPECIES } from '../support/carogotchis';
import { TestSeed } from '../support/clock';
import { resetDatabase } from '../support/database';
import { rows } from '../support/inspect';

const INVENTED = ['invented-one', 'invented-two'];
const published = [...clan.adoptionSpeciesIds];
const catalogue = [...species];

beforeEach(async () => {
  await resetDatabase();
  // The content that the app reads too: it is the same module.
  species.push(...INVENTED.map((id) => ({ ...SPECIES, id })));
  clan.adoptionSpeciesIds.splice(0, Number.POSITIVE_INFINITY, SPECIES.id, ...INVENTED);
});
afterEach(() => {
  species.splice(0, Number.POSITIVE_INFINITY, ...catalogue);
  clan.adoptionSpeciesIds.splice(0, Number.POSITIVE_INFINITY, ...published);
});

describe('adopting with three Species to choose from', () => {
  it.each([
    [0, SPECIES.id],
    [1, 'invented-one'],
    [2, 'invented-two'],
    [3, SPECIES.id],
    [4_294_967_294, 'invented-two'],
  ])('E02-REQ-39: the seed %i gives %s, in the egg and in its grant', async (value, expected) => {
    const seed = new TestSeed();
    seed.value = value;
    const { phone } = await kidAtHome({ seed });

    const { carogotchi } = await adopted(await adopt(phone));

    expect(carogotchi.speciesId).toBe(expected);
    expect((await rows('carogotchis')).map((row) => row.species_id)).toEqual([expected]);
    expect((await rows('grants')).map((row) => row.content_id)).toEqual([expected]);
  });
});

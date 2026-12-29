/** What rarity changes of an egg: how long it takes the next «Calor» (E05-REQ-31, E05-REQ-32). */
import { species } from '@caromagotchi/content/data';
import { beforeEach, describe, expect, it } from 'vitest';
import { listed, stored, success } from '../support/adoption';
import {
  claimEgg,
  hatch,
  seedCarogotchi,
  seedPendingEgg,
  seedResting,
  takeCare,
} from '../support/carogotchis';
import { resetDatabase } from '../support/database';
import { DAY, expectRefusal, MINUTE, NOW, setUp } from './setup';

beforeEach(resetDatabase);

/** Minutes from one touch to the next: by rarity, and 240 for one of a friendship (D-E05-06). */
const waitOf = (one: (typeof species)[number]) =>
  one.origin === 'friendship' ? 240 : { common: 0, rare: 240, very_rare: 480 }[one.rarity];

const EVERY = species.map((one) => [one.id, waitOf(one)] as const);
const SLOW = EVERY.filter(([, minutes]) => minutes > 0);

describe('«Calor»', () => {
  it.each(SLOW)(
    'E05-REQ-31: `%s` is cooling until %i minutes have gone by',
    async (id, minutes) => {
      const { world, clock, phoneOf } = await setUp();
      const egg = await seedCarogotchi(world.kid.id, { species_id: id });
      const phone = await phoneOf('kid');
      await success(await takeCare(phone, egg.id, 'warm'));

      await expectRefusal(() => takeCare(phone, egg.id, 'warm'), 'cooling');
      clock.advance(minutes * MINUTE - 1);
      await expectRefusal(() => takeCare(phone, egg.id, 'warm'), 'cooling');
      expect((await listed(phone)).carogotchis[0]?.actions?.warm).toBe('cooling');
      clock.advance(1);
      expect((await listed(phone)).carogotchis[0]?.actions?.warm).toBe('ok');
      await success(await takeCare(phone, egg.id, 'warm'));

      expect(await stored(egg.id)).toMatchObject({
        warmth: 2,
        last_warmed_at: NOW + minutes * MINUTE,
      });
    },
  );

  it.each(EVERY)(
    'E05-REQ-31: `%s` is born after five touches, %i minutes apart',
    async (id, minutes) => {
      const { world, clock, phoneOf } = await setUp();
      const waits = await seedPendingEgg(world.kid.id, { content_id: id });
      const { body } = await success(await claimEgg(await phoneOf('kid'), waits.id), 201);
      const egg = body.carogotchi as { id: string };

      for (let touch = 1; touch <= 5; touch += 1) {
        const phone = await phoneOf('kid');
        await expectRefusal(() => hatch(phone, egg.id), 'not_ready');
        const warmed = await success(await takeCare(phone, egg.id, 'warm'));
        expect(warmed.body.carogotchi).toMatchObject({
          egg: { warmth: touch, warmthToHatch: 5 },
          hatchReady: touch === 5,
        });
        clock.advance(minutes * MINUTE);
      }

      const { body: born } = await success(await hatch(await phoneOf('kid'), egg.id));
      expect(born.carogotchi).toMatchObject({ speciesId: id, stage: 'baby' });
    },
  );
});

it('E05-REQ-32 (D-E05-05): two days later one of each Species is as the first one', async () => {
  const { world, clock, phoneOf } = await setUp();
  const { kid } = world;
  for (const stage of ['baby', 'adult'] as const) {
    for (const { id } of species) await seedCarogotchi(kid.id, { species_id: id, stage });
  }
  await seedResting(kid.id, NOW, { species_id: species[5]?.id });
  clock.advance(2 * DAY);

  const { carogotchis } = await listed(await phoneOf('kid'));

  for (const stage of ['baby', 'adult'] as const) {
    const found = carogotchis.filter((one) => one.stage === stage && !one.resting);
    expect(found).toHaveLength(species.length);
    expect(
      new Set(found.map(({ stats, wellbeing }) => JSON.stringify({ stats, wellbeing }))).size,
    ).toBe(1);
  }
});

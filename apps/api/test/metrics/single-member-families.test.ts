/** The counter-metric of OKR-1: active Families that are so because of one Member (E02-REQ-128). */
import { beforeEach, describe, expect, it } from 'vitest';
import { resetDatabase } from '../support/database';
import { clanOf, during, readWeek, seedCareOn, seedFact } from '../support/metrics';

beforeEach(resetDatabase);

/** Families that are active because of one Member, and of two. There is also one that is not. */
const CASES: [single: number, several: number, alarm: boolean][] = [
  [0, 0, false],
  [1, 0, true],
  [1, 1, false],
  [2, 1, true],
  [2, 2, false],
  [3, 2, true],
];

describe('one Member moving a Family', () => {
  it.each(CASES)(
    'E02-REQ-128: %i Families of one and %i of two: alarm %s',
    async (single, several, alarm) => {
      const world = await clanOf(...Array.from({ length: single + several + 1 }, () => 2));
      for (const [index, { members }] of world.families.slice(0, single + several).entries()) {
        const [one, two] = members;
        if (!one || !two) throw new Error('two Members are needed');
        // However much the first one does, it is one Member.
        await seedCareOn(one, 1, [0, 1, 2, 3]);
        await seedFact({ type: 'interaction.emote', at: during(1, 5), actor: one });
        if (index >= single) {
          await seedFact({ type: 'interaction.gift', at: during(1, 6), actor: two });
        }
      }

      const found = await readWeek(world, 1);

      expect(found.counters.okr1SingleMemberFamilies).toEqual({
        count: single,
        activeFamilies: single + several,
        alarm,
      });
      expect(found.okr1.activeFamilies).toBe(single + several);
    },
  );
});

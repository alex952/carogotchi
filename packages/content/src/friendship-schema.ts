import { z } from 'zod';

const points = z.int().positive();

/** `friendship.json`: what a date gives, and what the points of a pair are worth (AD-100, AD-103). */
export const friendshipSchema = z
  .strictObject({
    /** The points of a date, by whether the one that is visited is well. */
    pointsWell: points,
    pointsUnwell: points,
    /** Never raised once the game is open: it would take hearts away (D-E07-08). */
    pointsPerLevel: points,
    /** Hearts. The table of friendships admits no more than 5. */
    maxLevel: points.max(5),
    firstEggAt: points,
    eggEvery: points,
    /** What a date adds to each of the two, which never fills the meter (D-E07-12). */
    dateHappiness: points,
  })
  // So that no date goes past two hearts or two eggs at once.
  .refine(
    ({ pointsWell, pointsUnwell, pointsPerLevel, firstEggAt, eggEvery }) =>
      Math.max(pointsWell, pointsUnwell) <= Math.min(pointsPerLevel, firstEggAt, eggEvery),
    'one date is worth more than a heart or an egg',
  );
export type FriendshipContent = z.infer<typeof friendshipSchema>;

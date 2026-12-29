/** Steps of the browser tests of story 5.3. Screens: `apps/api/test/CONTRACTS-5.3.md`. */
import { localRow, localSql, SPECIES } from './database';

/** The Family that these tests create and remove, with its invented code and Members. */
export const FAMILY = { name: 'Olivo Veintitrés', code: '2323CARD23' };
export const NOA = 'Noa 23';
export const GIL = 'Gil 23';
export const PIN = '4071';

export const MINE = '/api/carodex';
export const OF_FAMILY = '/api/carodex/family';

const idOf = (member: string) => `(SELECT id FROM members WHERE display_name = '${member}')`;

/**
 * The only egg of that Member that waits brings that Species. No browser test chooses the seed of the
 * server, so this is how it knows what hatches.
 */
export const setWaitingSpecies = (member: string, speciesId: string) =>
  localSql(
    `UPDATE grants SET content_id = '${speciesId}' WHERE member_id = ${idOf(member)} ` +
      "AND kind = 'egg' AND status = 'pending'",
  );

/** The eggs of that Member at home have all their warmth: they are about to hatch. */
export const warmUp = (member: string) =>
  localSql(
    `UPDATE carogotchis SET warmth = ${SPECIES.egg.warmthToHatch}, version = version + 1 ` +
      `WHERE member_id = ${idOf(member)} AND stage = 'egg'`,
  );

/** How many of that Species have hatched for that Member, as the server counts them. */
export const hatchedOf = (member: string, speciesId: string) =>
  Number(
    localRow(
      `SELECT COUNT(*) AS n FROM carogotchis WHERE member_id = ${idOf(member)} ` +
        `AND species_id = '${speciesId}' AND hatched_at IS NOT NULL`,
    )?.n,
  );

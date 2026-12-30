/** «Clan»: every Family with its Carogotchis, and who needs help. It never writes (AD-95). */
import type { ClanView, NeedHelp } from '@caromagotchi/contracts/clan-view';
import type { Store } from '../../store/store';
import { type ClanCarogotchi, listClanCarogotchis } from '../care/queries';
import { listRoster, type RosterFamily } from '../clan/roster';

interface Services {
  readonly store: Store;
  readonly now: number;
}

/** Whoever asks. Both ids are those of the session. */
export interface Reader {
  readonly memberId: string;
  readonly familyId: string;
}

/** Two queries, whatever the size of the Clan: `listRoster` and `listClanCarogotchis`. */
export async function readClan(services: Services, reader: Reader): Promise<ClanView> {
  const { roster, carogotchis } = await readAll(services);
  const minisOf = Map.groupBy(carogotchis, ({ ownerId }) => ownerId);
  const families = roster.map(({ id, name, members }) => ({
    id,
    name,
    own: id === reader.familyId,
    members: members.map((member) => ({
      ...member,
      carogotchis: (minisOf.get(member.id) ?? []).map(({ mini }) => mini),
    })),
  }));
  return {
    serverNow: services.now,
    memberId: reader.memberId,
    needHelp: whoNeedHelp(roster, carogotchis, reader),
    families: [...families.filter(({ own }) => own), ...families.filter(({ own }) => !own)],
  };
}

/** The `needHelp` of `readClan` alone, for the Muro of E08. */
export async function needHelp(services: Services, reader: Reader): Promise<readonly NeedHelp[]> {
  const { roster, carogotchis } = await readAll(services);
  return whoNeedHelp(roster, carogotchis, reader);
}

async function readAll({ store, now }: Services) {
  const [roster, carogotchis] = await Promise.all([
    listRoster(store),
    listClanCarogotchis(store, now),
  ]);
  return { roster, carogotchis };
}

const MAX_NEED_HELP = 20;

const byName = new Intl.Collator('es');

/** Those of the others that are not well: the sick ones first and, within each group, by name. */
function whoNeedHelp(
  roster: readonly RosterFamily[],
  carogotchis: readonly ClanCarogotchi[],
  { memberId }: Reader,
): NeedHelp[] {
  const owners = new Map(
    roster.flatMap(({ id: familyId, members }) =>
      members.map((member) => [member.id, { ...member, familyId }] as const),
    ),
  );
  return carogotchis
    .flatMap(({ ownerId, mini }) => {
      // Without an owner when they were retired or came back between the two queries.
      const owner = owners.get(ownerId);
      const needsHelp = ownerId !== memberId && mini.wellbeing !== 'well';
      return owner && needsHelp ? [{ carogotchi: mini, owner }] : [];
    })
    .sort(
      ({ carogotchi: one }, { carogotchi: other }) =>
        Number(other.wellbeing === 'sick') - Number(one.wellbeing === 'sick') ||
        byName.compare(one.name ?? '', other.name ?? '') ||
        (one.id < other.id ? -1 : 1),
    )
    .slice(0, MAX_NEED_HELP);
}

/** Renaming the Clan (E01-REQ-164, 166 and 168). */
import { meSchema } from '@caromagotchi/contracts/auth';
import { renameClanResponseSchema } from '@caromagotchi/contracts/clan';
import { beforeEach, describe, expect, it } from 'vitest';
import { asClanAdmin, NEW_CLAN_NAME, phoneOf, renameClan } from '../support/admin';
import { TEST_NOW } from '../support/clock';
import { resetDatabase } from '../support/database';
import { expectInvalid, rawMe } from '../support/entry-and-me';
import { expectEvents } from '../support/families';
import { onlyRow, rows, snapshotExceptRenewal } from '../support/inspect';
import { MINUTE } from '../support/pin-session';
import { expectOk } from '../support/world';

beforeEach(resetDatabase);

describe('renaming the Clan', () => {
  it('E01-REQ-168: stores the name, answers it and raises the version of the Clan', async () => {
    const { world, admin } = await asClanAdmin();
    const families = await rows('families');

    const response = await renameClan(admin, NEW_CLAN_NAME);

    expect(await expectOk(response, renameClanResponseSchema)).toEqual({
      clanName: NEW_CLAN_NAME,
    });
    expect(await onlyRow('clans')).toMatchObject({
      id: world.clan.id,
      name: NEW_CLAN_NAME,
      version: Number(world.clan.version) + 1,
    });
    expect(await rows('families')).toEqual(families);
  });

  it('E01-REQ-164, E01-REQ-168: Me shows the new name at once, to every signed-in Member', async () => {
    const { world, admin } = await asClanAdmin();
    const { phone } = await phoneOf(admin, world.other, world.codeB.id);

    await renameClan(admin, NEW_CLAN_NAME);

    for (const browser of [admin, phone]) {
      expect((await expectOk(await browser.get('/api/me'), meSchema)).clanName).toBe(NEW_CLAN_NAME);
    }
  });

  it.each([
    ['spaces around and doubled', '  Los   Almendros ', 'Los Almendros'],
    ['a typographic apostrophe', 'Clan d’Oro', "Clan d'Oro"],
    ['a decomposed accent', 'Los Limone\u0301s', 'Los Limonés'],
    ['24 characters', 'C'.repeat(24), 'C'.repeat(24)],
    ['24 code points outside the BMP', '𝔸'.repeat(24), '𝔸'.repeat(24)],
    ['one character', 'C', 'C'],
  ])('E01-REQ-166, E01-REQ-168: takes %s as normalised', async (_name, typed, stored) => {
    const { admin } = await asClanAdmin();

    const response = await renameClan(admin, typed);

    expect(await response.clone().json()).toEqual({ clanName: stored });
    expect(response.status).toBe(200);
    expect((await onlyRow('clans')).name).toBe(stored);
    expect((await rawMe(await admin.get('/api/me'))).clanName).toBe(stored);
  });

  it.each([
    ['an empty name', ''],
    ['only spaces', '   '],
    ['25 characters', 'C'.repeat(25)],
    ['an emoji', 'Clan 🌳'],
    ['markup', '<b>Clan</b>'],
    ['a tab inside', 'Los\tOlivos'],
    ['an invisible letter', 'Clan\u3164'],
    ['a number instead of text', 7],
    ['no name', undefined],
  ])('E01-REQ-166, E01-REQ-168: rejects %s and writes nothing', async (_name, name) => {
    const { admin } = await asClanAdmin();
    const before = await snapshotExceptRenewal();

    await expectInvalid(await renameClan(admin, name), ['clanName']);

    expect(await snapshotExceptRenewal()).toEqual(before);
  });

  it('E01-REQ-168: records clan_renamed, without Member or Family, also for the same name', async () => {
    const { world, admin, adminPass } = await asClanAdmin();

    await renameClan(admin, NEW_CLAN_NAME);
    admin.app.clock.advance(MINUTE);
    expect((await renameClan(admin, NEW_CLAN_NAME)).status).toBe(200);

    expect((await onlyRow('clans')).name).toBe(NEW_CLAN_NAME);
    await expectEvents(
      { type: 'clan_renamed', devicePassId: adminPass.id },
      { type: 'clan_renamed', devicePassId: adminPass.id, at: TEST_NOW + MINUTE },
    );
    expect(world.clan.name).not.toBe(NEW_CLAN_NAME);
  });
});

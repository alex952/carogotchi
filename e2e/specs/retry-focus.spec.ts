/**
 * «Reintentar» goes away when it is touched. Wherever it is, the focus ends on something that is
 * there to be seen, and not on the message that its answer has emptied.
 */

import { ADOPT, enterAs, expectEgg, home, FAMILY as NESTS, retry, SARA } from '../support/adoption';
import { type Credentials, freshClanAdmin } from '../support/clan';
import { openClan } from '../support/clan-admin';
import { useOwnAddress } from '../support/client';
import {
  addFamily,
  addMembers,
  localRow,
  makeFamilyAdmin,
  removeFamily,
} from '../support/database';
import { button, chooseTwice, reachPinPad, typePin } from '../support/entry';
import { expectFocusOn, meButton } from '../support/families';
import { enterFamily, FAMILY, PIN, TUTOR } from '../support/growth-names';
import { LABELS } from '../support/labels';
import { memberItem } from '../support/members';
import { retiredToggle } from '../support/retirement';
import { expect, type Page, test } from '../support/test';

test.skip(!!process.env.E2E_BASE_URL, 'needs the local operator secret and a local database');
test.beforeEach(({ context, baseURL }) => useOwnAddress(context, baseURL as string));

const cleanUp = () => {
  removeFamily(FAMILY.name);
  removeFamily(NESTS.name);
};
let credentials: Credentials;
test.beforeEach(async ({ request, baseURL }) => {
  cleanUp();
  credentials = await freshClanAdmin(request, baseURL as string);
});
test.afterEach(cleanUp);

const failOnce = (page: Page, path: string) =>
  page.route(path, (route) => route.abort(), { times: 1 });

async function retryByKeyboard(page: Page) {
  await expect(retry(page)).toBeVisible();
  await retry(page).focus();
  await page.keyboard.press('Enter');
  await expect(retry(page)).toHaveCount(0);
}

async function atCasaOfClanAdmin(page: Page) {
  await reachPinPad(page, credentials);
  await typePin(page, credentials.temporaryPin);
  await chooseTwice(page, PIN);
  await expect(home(page)).toBeVisible();
  return String(localRow('SELECT name FROM clans')?.name);
}

test('the list of Families', { tag: '@desktop' }, async ({ page }) => {
  const clanName = await atCasaOfClanAdmin(page);
  await failOnce(page, '**/api/admin/families');
  await openClan(page, clanName);

  await retryByKeyboard(page);

  await expect(page.getByText(LABELS.loading)).toHaveCount(0);
  await expectFocusOn(page, LABELS.retiredMembers);
});

test('«Miembros retirados»', { tag: '@desktop' }, async ({ page }) => {
  await openClan(page, await atCasaOfClanAdmin(page));
  await failOnce(page, '**/api/members/retired');
  await retiredToggle(page).click();

  await retryByKeyboard(page);

  await expect(page.getByText(LABELS.loading)).toHaveCount(0);
  await expectFocusOn(page, LABELS.retiredMembers);
});

test('the Members of «Mi Familia»', { tag: '@desktop' }, async ({ page }) => {
  addFamily(FAMILY.name, FAMILY.code);
  addMembers(FAMILY.name, [TUTOR], PIN);
  makeFamilyAdmin(TUTOR);
  await enterFamily(page, TUTOR);
  await failOnce(page, '**/api/families/*/members');
  await meButton(page).click();
  await button(page, LABELS.myFamily).click();

  await retryByKeyboard(page);

  await expect(memberItem(page, TUTOR)).toBeVisible();
  await expectFocusOn(page, LABELS.addMember);
});

test('adopting in Casa', { tag: '@desktop' }, async ({ page }) => {
  addFamily(NESTS.name, NESTS.code);
  addMembers(NESTS.name, [SARA], PIN);
  await enterAs(page, SARA);
  await failOnce(page, `**${ADOPT}`);
  await button(page, LABELS.adopt).click();

  await retryByKeyboard(page);

  await expectEgg(page, 0);
  await expectFocusOn(page, LABELS.warmth);
});

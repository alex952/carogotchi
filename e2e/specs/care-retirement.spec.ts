/**
 * Story 2.5: retiring a Member freezes their Carogotchis and reactivating restores them. Screens in
 * `apps/api/test/CONTRACTS-2.5.md`; texts in `support/labels.ts`.
 */
import { type Browser, expect, type Page, test } from '@playwright/test';
import { adoptButton, expectEgg, nest } from '../support/adoption';
import { expectMeters, petImage } from '../support/care';
import {
  ageRetirement,
  comeBack,
  FAMILY,
  KID,
  PET,
  PIN,
  reactivate,
  readMeters,
  retire,
  seeCard,
  TUTOR,
} from '../support/care-retirement';
import { type Credentials, freshClanAdmin } from '../support/clan';
import { dialogButton, openClan, unfoldMembers } from '../support/clan-admin';
import { useOwnAddress } from '../support/client';
import {
  addFamily,
  addMembers,
  givePet,
  localRow,
  makeFamilyAdmin,
  removeFamily,
  retireProfile,
} from '../support/database';
import {
  backButton,
  button,
  chooseTwice,
  heading,
  home,
  profile,
  reachPinPad,
  typePin,
} from '../support/entry';
import { enter, headingOne } from '../support/families';
import { headerName, petRow, petsHeading } from '../support/growth-names';
import { LABELS } from '../support/labels';
import { memberItem, openMyFamily, phoneOfFamily } from '../support/members';
import { comeBackToTheApp } from '../support/pin-session';
import { openRetired, seeMembers } from '../support/retirement';

test.skip(!!process.env.E2E_BASE_URL, 'needs the local operator secret and a local database');
test.beforeEach(({ context, baseURL }) => useOwnAddress(context, baseURL as string));

let credentials: Credentials;
let clanName: string;

test.beforeEach(async ({ request, baseURL }) => {
  removeFamily(FAMILY.name);
  credentials = await freshClanAdmin(request, baseURL as string);
  clanName = String(localRow('SELECT name FROM clans')?.name);
  addFamily(FAMILY.name, FAMILY.code);
  addMembers(FAMILY.name, [TUTOR, KID], PIN);
  makeFamilyAdmin(TUTOR);
});
test.afterEach(() => removeFamily(FAMILY.name));

/** The clan admin, signed in, on Clan (administración). */
async function atClan(page: Page) {
  await reachPinPad(page, credentials);
  await typePin(page, credentials.temporaryPin);
  await chooseTwice(page, PIN);
  await expect(home(page)).toBeVisible();
  await openClan(page, clanName);
}

/** The phone of the kid, on Casa. */
async function kidAtCasa(browser: Browser, baseURL: string) {
  const phone = await phoneOfFamily(browser, baseURL, FAMILY.code);
  await enter(phone, KID, PIN);
  return phone;
}

/** A phone that never saw the kid: the one on which they come back. */
async function newPhone(browser: Browser, baseURL: string) {
  const context = await browser.newContext({ baseURL });
  await useOwnAddress(context, baseURL);
  return context.newPage();
}

/** Figures far from the edges of a segment, each with its own. */
const STATS = { food: 4000, hygiene: 5500, happiness: 2000, energy: 7000 };

test('E02-REQ-118, E02-REQ-119: retired and reactivated by the screens, the Carogotchi is as it was', {
  tag: '@ci',
}, async ({ page, browser, baseURL }) => {
  givePet(KID, { name: PET, stage: 'adult', stats: STATS });
  const before = await kidAtCasa(browser, baseURL as string);
  await expect(petImage(before, 'está bien', 'adulto')).toBeVisible();
  const meters = await readMeters(before);
  await before.context().close();

  await atClan(page);
  await unfoldMembers(page, FAMILY.name);
  await retire(page, KID);
  await dialogButton(page, LABELS.notNow).click();
  await seeMembers(page, FAMILY.name);
  await expect(memberItem(page, KID)).toHaveCount(0);
  // Three days: without the freeze it would be hungry and sick by now.
  ageRetirement(KID, 3);
  await openRetired(page);
  const temporary = await reactivate(page, KID);

  const phone = await newPhone(browser, baseURL as string);
  await comeBack(phone, KID, temporary);
  await expect(headerName(phone, PET)).toBeVisible();
  await expect(petImage(phone, 'está bien', 'adulto')).toBeVisible();
  await expectMeters(phone, meters);
  await expect(nest(phone)).toHaveCount(0);
  await phone.context().close();
});

test('E02-REQ-116: the open Casa goes to «Elegir perfil», without the Carogotchi', async ({
  browser,
  baseURL,
}) => {
  givePet(KID, { name: PET });
  const phone = await kidAtCasa(browser, baseURL as string);
  await expect(petImage(phone, 'está bien')).toBeVisible();
  const own = await phoneOfFamily(browser, baseURL as string, FAMILY.code);
  await enter(own, TUTOR, PIN);
  await openMyFamily(own);
  await retire(own, KID);
  await expect(own.getByText(LABELS.tellClanAdmin)).toBeVisible();
  await expect(memberItem(own, KID)).toHaveCount(0);

  await comeBackToTheApp(phone);

  await expect(heading(phone, LABELS.chooseProfile)).toBeVisible();
  await expect(profile(phone, TUTOR)).toBeVisible();
  await expect(profile(phone, KID)).toHaveCount(0);
  await expect(petImage(phone, 'está bien')).toHaveCount(0);
  await expect(phone.getByText(PET, { exact: true })).toHaveCount(0);
  await expect(phone.getByText(LABELS.expiredSession)).toHaveCount(0);
  await own.context().close();
  await phone.context().close();
});

test('E02-REQ-114, E02-REQ-115: the card leaves and comes back with «Sus Carogotchis»', async ({
  page,
}) => {
  givePet(KID, { name: PET });
  await atClan(page);
  await unfoldMembers(page, FAMILY.name);
  const card = await seeCard(page, KID);
  await expect(petsHeading(card)).toBeVisible();
  await expect(petRow(card, PET)).toHaveCount(1);
  await button(card, KID).click();

  await retire(page, KID);
  await dialogButton(page, LABELS.notNow).click();

  await seeMembers(page, FAMILY.name);
  await expect(memberItem(page, TUTOR)).toBeVisible();
  await expect(memberItem(page, KID)).toHaveCount(0);
  await expect(page.getByText(PET, { exact: true })).toHaveCount(0);
  await openRetired(page);
  await expect(page.getByText(PET, { exact: true })).toHaveCount(0);
  await reactivate(page, KID);
  await backButton(page).click();
  await expect(headingOne(page, clanName)).toBeVisible();
  await seeMembers(page, FAMILY.name);
  const back = await seeCard(page, KID);
  await expect(petsHeading(back)).toBeVisible();
  await expect(petRow(back, PET)).toHaveCount(1);
});

for (const where of ['«Mi Familia»', 'Clan (administración)'] as const) {
  test(`E02-REQ-115: in ${where}, the Carogotchis of whoever is retired are not asked for`, async ({
    page,
    browser,
    baseURL,
  }) => {
    givePet(KID, { name: PET });
    const isClan = where !== '«Mi Familia»';
    const phone = isClan ? page : await phoneOfFamily(browser, baseURL as string, FAMILY.code);
    if (isClan) {
      await atClan(phone);
      await unfoldMembers(phone, FAMILY.name);
    } else {
      await enter(phone, TUTOR, PIN);
      await openMyFamily(phone);
    }
    const wrong: string[] = [];
    phone.on('console', (line) => line.type() === 'error' && wrong.push(line.text()));
    phone.on('requestfailed', (request) => wrong.push(request.url()));
    phone.on('response', (answer) => {
      if (answer.status() >= 400) wrong.push(`${answer.status()} ${answer.url()}`);
    });

    await retire(phone, KID);

    if (isClan) await dialogButton(phone, LABELS.notNow).click();
    await expect(memberItem(phone, TUTOR)).toBeVisible();
    await expect(memberItem(phone, KID)).toHaveCount(0);
    await phone.waitForLoadState('networkidle');
    expect(wrong).toEqual([]);
    if (!isClan) await phone.context().close();
  });
}

test('E02-REQ-119, E02-REQ-120: an egg comes back as an egg, not as the nest', async ({
  page,
  browser,
  baseURL,
}) => {
  givePet(KID, { warmth: 3 });
  // Retired straight in D1, as before this story: nothing of the egg was saved then.
  retireProfile(KID);
  ageRetirement(KID, 10);
  await atClan(page);
  await openRetired(page);
  const temporary = await reactivate(page, KID);

  const phone = await newPhone(browser, baseURL as string);
  await comeBack(phone, KID, temporary);

  await expectEgg(phone, 3);
  await expect(nest(phone)).toHaveCount(0);
  await expect(adoptButton(phone)).toHaveCount(0);
  await phone.context().close();
});

/**
 * Slice B of story 1.3: an administrator retires a Member and the clan admin reactivates them.
 * Contracts in `apps/api/test/CONTRACTS-1.3.md`.
 */
import { type Browser, expect, type Page, test } from '@playwright/test';
import { type Credentials, freshClanAdmin } from '../support/clan';
import {
  dialog,
  dialogButton,
  expectDialog,
  findFamily,
  openClan,
  shownCode,
  unfoldMembers,
} from '../support/clan-admin';
import { useOwnAddress } from '../support/client';
import {
  addFamily,
  addMembers,
  localRow,
  makeClanAdminPinStale,
  makeFamilyAdmin,
  makePinStale,
  removeFamily,
  removeProfiles,
  retireProfile,
} from '../support/database';
import {
  backButton,
  button,
  chooseTwice,
  doubleTextSize,
  heading,
  home,
  profile,
  reachPinPad,
  redeemCode,
  typePin,
} from '../support/entry';
import {
  enter,
  expectFitsInside,
  expectUncut,
  headingOne,
  notice,
  sidewaysScroll,
} from '../support/families';
import { LABELS } from '../support/labels';
import {
  expectNoPin,
  expectPinNotKept,
  memberItem,
  memberName,
  openCard,
  openMyFamily,
  shownPin,
} from '../support/members';
import { comeBackToTheApp } from '../support/pin-session';
import {
  annulFamilyCode,
  december,
  openRetired,
  reactivateProfile,
  retiredItem,
  retiredToggle,
  retireOn,
  seeMembers,
} from '../support/retirement';

const PIN = '4071';
const NEW_PIN = '6284';
/** Not a Family of the other specs. */
const FAMILY = { name: 'Olivo Ocho', code: '8888HCH088' };
/** The family admin of these tests, another one of the same Family and two members. */
const TUTOR = 'Ines';
const OTHER_TUTOR = 'Gael';
const KID = 'Pia';
const SECOND_KID = 'Hugo';
const RENAMED = 'Piluca';
/** One word each, as long and as wide as a name can be. */
const LONG_FAMILY = { name: `${'W'.repeat(23)}M`, code: '2424MMMM24' };
const WIDEST_WORD = `${'W'.repeat(11)}M`;
/** Of the clan admin's own Family. */
const RELATIVE = 'Nerea';

test.skip(!!process.env.E2E_BASE_URL, 'needs the local operator secret and a local database');
test.beforeEach(({ context, baseURL }) => useOwnAddress(context, baseURL as string));

let credentials: Credentials;
let clanName: string;

const cleanUp = () => {
  removeFamily(FAMILY.name);
  removeFamily(LONG_FAMILY.name);
  removeProfiles([RELATIVE]);
};

test.beforeEach(async ({ request, baseURL }) => {
  cleanUp();
  credentials = await freshClanAdmin(request, baseURL as string);
  clanName = String(localRow('SELECT name FROM clans')?.name);
  addFamily(FAMILY.name, FAMILY.code);
  addMembers(FAMILY.name, [TUTOR, OTHER_TUTOR, KID, SECOND_KID], PIN);
  makeFamilyAdmin(TUTOR);
  makeFamilyAdmin(OTHER_TUTOR);
});
test.afterEach(cleanUp);

const memberRow = (name: string) =>
  localRow(
    `SELECT status, role, pin_temporary, pin_hmac FROM members WHERE display_name = '${name}'`,
  );

const codes = () =>
  localRow(
    "SELECT SUM(status = 'active') AS active, SUM(status = 'annulled') AS annulled " +
      'FROM family_codes JOIN families ON families.id = family_codes.family_id ' +
      `WHERE families.name_key = '${FAMILY.name.toLowerCase()}'`,
  );

async function signInToFamily(page: Page, name = TUTOR) {
  await page.goto('/');
  await redeemCode(page, FAMILY.code);
  await enter(page, name, PIN);
}

async function atMyFamily(page: Page) {
  await signInToFamily(page);
  await openMyFamily(page);
}

/** A second phone, at «Elegir perfil» of the Family. */
async function phoneOfFamily(browser: Browser, baseURL: string) {
  const context = await browser.newContext({ baseURL });
  await useOwnAddress(context, baseURL);
  const page = await context.newPage();
  await page.goto('/');
  await redeemCode(page, FAMILY.code);
  await expect(heading(page, LABELS.chooseProfile)).toBeVisible();
  return page;
}

/** The clan admin, signed in, on Clan (administración). */
async function atClan(page: Page) {
  await reachPinPad(page, credentials);
  await typePin(page, credentials.temporaryPin);
  await chooseTwice(page, PIN);
  await expect(home(page)).toBeVisible();
  await openClan(page, clanName);
}

async function atRetired(page: Page) {
  await atClan(page);
  await openRetired(page);
}

async function askRetire(page: Page, name: string) {
  const card = await openCard(page, name);
  await button(card, LABELS.retire).click();
  await expectDialog(page, LABELS.retireQuestion(name), LABELS.retire);
}

async function retire(page: Page, name: string) {
  await askRetire(page, name);
  await dialogButton(page, LABELS.retire).click();
}

/** The question about the code, a dialog with «Ahora no» focused. */
async function expectCodeQuestion(page: Page) {
  await expect(dialog(page)).toContainText(LABELS.changeCodeQuestion);
  await expect(dialog(page).getByRole('button')).toHaveCount(2);
  await expect(dialogButton(page, LABELS.annulAndIssue)).toBeVisible();
  await expect(dialogButton(page, LABELS.notNow)).toBeFocused();
}

async function askReactivate(page: Page, name: string) {
  await button(retiredItem(page, name), LABELS.reactivate).click();
  await expectDialog(page, LABELS.reactivateQuestion(name), LABELS.reactivate);
}

async function reactivate(page: Page, name: string) {
  await askReactivate(page, name);
  await dialogButton(page, LABELS.reactivate).click();
}

/** The list of Members has arrived, and the retired one is not in it. */
async function expectGone(page: Page) {
  await expect(memberItem(page, SECOND_KID)).toBeVisible();
  await expect(memberItem(page, KID)).toHaveCount(0);
}

test.describe('a family admin retires', () => {
  test('E01-REQ-69, E01-REQ-114, E01-REQ-68: the Member leaves the list and the notice shows', {
    tag: '@ci',
  }, async ({ page, browser, baseURL }) => {
    await atMyFamily(page);

    await retire(page, KID);

    await expect(page.getByText(LABELS.tellClanAdmin)).toBeVisible();
    await expectGone(page);
    // The code is a matter of the clan admin.
    await expect(page.getByText(LABELS.changeCodeQuestion)).toHaveCount(0);
    expect(memberRow(KID)).toMatchObject({ status: 'retired', pin_hmac: null });
    const phone = await phoneOfFamily(browser, baseURL as string);
    await expect(profile(phone, SECOND_KID)).toBeVisible();
    await expect(profile(phone, KID)).toHaveCount(0);
    await phone.context().close();
  });

  test('E01-REQ-137: the open device of the Member returns to «Elegir perfil», without them', {
    tag: '@ci',
  }, async ({ page, browser, baseURL }) => {
    const phone = await phoneOfFamily(browser, baseURL as string);
    await enter(phone, KID, PIN);
    await atMyFamily(page);
    await retire(page, KID);
    await expect(page.getByText(LABELS.tellClanAdmin)).toBeVisible();

    await comeBackToTheApp(phone);

    await expect(heading(phone, LABELS.chooseProfile)).toBeVisible();
    await expect(profile(phone, SECOND_KID)).toBeVisible();
    await expect(profile(phone, KID)).toHaveCount(0);
    await expect(phone.getByText(LABELS.expiredSession)).toHaveCount(0);
    await phone.context().close();
  });

  test('E01-REQ-68: asks first, and «No», Esc and Enter change nothing', async ({ page }) => {
    await atMyFamily(page);
    const card = await openCard(page, KID);
    const trigger = button(card, LABELS.retire);
    const sent: string[] = [];
    page.on('request', (r) => {
      if (r.url().endsWith('/retire')) sent.push(r.url());
    });

    for (const leave of [
      () => dialogButton(page, LABELS.no).click(),
      () => page.keyboard.press('Escape'),
      () => page.keyboard.press('Enter'),
    ]) {
      await trigger.click();
      await expectDialog(page, LABELS.retireQuestion(KID), LABELS.retire);
      await leave();
      await expect(dialog(page)).toHaveCount(0);
      await expect(trigger).toBeFocused();
    }

    expect(sent).toEqual([]);
    expect(memberRow(KID)?.status).toBe('active');
  });

  test('E01-REQ-138, E01-REQ-66: another administrator has no «Retirar», nor has one’s own row', async ({
    page,
  }) => {
    await atMyFamily(page);

    const card = await openCard(page, OTHER_TUTOR);

    await expect(card.getByText(LABELS.resetByClanAdmin, { exact: true })).toBeVisible();
    await expect(button(page, LABELS.retire)).toHaveCount(0);
    await expect(memberItem(page, TUTOR).getByRole('button')).toHaveCount(0);
  });

  test('E01-REQ-72: has no way to «Miembros retirados»', async ({ page }) => {
    await atMyFamily(page);
    await expect(memberItem(page, KID)).toBeVisible();
    await expect(retiredToggle(page)).toHaveCount(0);

    await backButton(page).click();

    await expect(headingOne(page, LABELS.me)).toBeVisible();
    await expect(retiredToggle(page)).toHaveCount(0);
    await expect(button(page, LABELS.administerClan)).toHaveCount(0);
  });

  test('E01-REQ-109: retiring somebody who is already retired reads the list again', async ({
    page,
  }) => {
    await atMyFamily(page);
    await askRetire(page, KID);
    retireProfile(KID);

    await dialogButton(page, LABELS.retire).click();

    // As if this tap had retired them: somebody still has to tell the clan admin.
    await expect(page.getByText(LABELS.tellClanAdmin)).toBeVisible();
    await expect(notice(page, LABELS.done)).toHaveCount(0);
    await expectGone(page);
    await expect(page.getByText(LABELS.actionFailed)).toHaveCount(0);
  });

  test('E01-REQ-102, E01-REQ-69: with a stale PIN, a confirmed retirement goes on after it', async ({
    page,
  }) => {
    await atMyFamily(page);
    makePinStale(TUTOR);

    await retire(page, KID);

    await expect(headingOne(page, LABELS.writePinToGoOn)).toBeVisible();
    expect(memberRow(KID)?.status).toBe('active');
    await typePin(page, PIN);
    await expect(page.getByText(LABELS.tellClanAdmin)).toBeVisible();
    expect(memberRow(KID)?.status).toBe('retired');
  });
});

test.describe('where the focus goes when a Member leaves the list', () => {
  test('E01-REQ-96: to the next one or, after the last, to the one before', async ({ page }) => {
    addMembers(FAMILY.name, ['Queta', 'Rufo'], PIN);
    await atMyFamily(page);

    await retire(page, KID);
    await expect(memberItem(page, KID)).toHaveCount(0);
    await expect(button(memberItem(page, 'Queta'), 'Queta')).toBeFocused();

    await retire(page, 'Rufo');
    await expect(memberItem(page, 'Rufo')).toHaveCount(0);
    await expect(button(memberItem(page, 'Queta'), 'Queta')).toBeFocused();
  });

  test('E01-REQ-96, E01-REQ-109: among the retired, to the next one and then to «Miembros retirados»', async ({
    page,
  }) => {
    retireOn(FAMILY.name, SECOND_KID, december(3));
    retireOn(FAMILY.name, KID, december(5));
    retireOn(FAMILY.name, OTHER_TUTOR, december(7));
    await atRetired(page);
    await askReactivate(page, KID);
    reactivateProfile(KID);

    await dialogButton(page, LABELS.reactivate).click();

    await expect(retiredItem(page, KID)).toHaveCount(0);
    await expect(button(retiredItem(page, SECOND_KID), LABELS.reactivate)).toBeFocused();

    await reactivate(page, SECOND_KID);
    await shownPin(page, SECOND_KID);
    await backButton(page).click();
    await expect(button(retiredItem(page, OTHER_TUTOR), LABELS.reactivate)).toBeFocused();

    await reactivate(page, OTHER_TUTOR);
    await shownPin(page, OTHER_TUTOR);
    await page.goBack();
    await expect(retiredToggle(page)).toBeFocused();
  });
});

test.describe('the clan admin retires', () => {
  async function retireKid(page: Page) {
    await atClan(page);
    await unfoldMembers(page, FAMILY.name);
    await retire(page, KID);
  }

  test('E01-REQ-70, E01-REQ-67: «Anular y emitir otro» gives a new code and the old one stops', {
    tag: '@ci',
  }, async ({ page, browser, baseURL }) => {
    await retireKid(page);
    await expectCodeQuestion(page);
    await expect(dialog(page)).not.toContainText(LABELS.ownCodeReplacedWarning);
    await expect(page.getByText(LABELS.tellClanAdmin)).toHaveCount(0);

    await dialogButton(page, LABELS.annulAndIssue).click();

    const code = await shownCode(page);
    expect(codes()).toMatchObject({ active: 1, annulled: 1 });
    await backButton(page).click();
    await expect(headingOne(page, clanName)).toBeVisible();
    await seeMembers(page, FAMILY.name);
    await expectGone(page);

    const context = await browser.newContext({ baseURL: baseURL as string });
    await useOwnAddress(context, baseURL as string);
    const phone = await context.newPage();
    await phone.goto('/');
    await redeemCode(phone, FAMILY.code);
    await expect(phone.getByText(LABELS.invalidCode)).toBeVisible();
    await phone.goto('/');
    await redeemCode(phone, code);
    await expect(heading(phone, LABELS.chooseProfile)).toBeVisible();
    await expect(profile(phone, KID)).toHaveCount(0);
    await context.close();
  });

  const familyName = (page: Page) => button(page, FAMILY.name);

  for (const [how, leave] of [
    ['«Ahora no»', (page: Page) => dialogButton(page, LABELS.notNow).click()],
    ['Esc', (page: Page) => page.keyboard.press('Escape')],
    ['the back of the browser', (page: Page) => page.goBack()],
  ] as const) {
    test(`E01-REQ-96, E01-REQ-70: after ${how}, the focus is on the name of the Family`, async ({
      page,
    }) => {
      await retireKid(page);
      await expectCodeQuestion(page);

      await leave(page);

      await expect(dialog(page)).toHaveCount(0);
      await expectGone(page);
      await expect(familyName(page)).toBeFocused();
    });
  }

  test('E01-REQ-96, E01-REQ-70: after the new code, the focus is on the name of the Family', async ({
    page,
  }) => {
    await retireKid(page);
    await dialogButton(page, LABELS.annulAndIssue).click();
    await shownCode(page);

    await backButton(page).click();

    await expect(headingOne(page, clanName)).toBeVisible();
    await expect(familyName(page)).toBeFocused();
  });

  test('E01-REQ-70: «Ahora no» keeps the code', async ({ page }) => {
    await retireKid(page);
    await expectCodeQuestion(page);
    await expect(notice(page, LABELS.done)).toBeVisible();

    await dialogButton(page, LABELS.notNow).click();

    await expect(dialog(page)).toHaveCount(0);
    await expect(notice(page, LABELS.done)).toBeVisible();
    await seeMembers(page, FAMILY.name);
    await expectGone(page);
    expect(codes()).toMatchObject({ active: 1, annulled: 0 });
  });

  test('E01-REQ-70: in their own Family, warns that the new code will be needed', async ({
    page,
  }) => {
    const own = String(
      localRow(
        'SELECT families.name FROM families JOIN members ON members.family_id = families.id ' +
          "WHERE members.role = 'clan_admin'",
      )?.name,
    );
    addMembers(own, [RELATIVE], PIN);
    await atClan(page);
    await unfoldMembers(page, own);

    await retire(page, RELATIVE);

    await expectCodeQuestion(page);
    await expect(dialog(page)).toContainText(LABELS.ownCodeReplacedWarning);
  });

  test('E01-REQ-109, E01-REQ-70: somebody already retired is asked about all the same', async ({
    page,
  }) => {
    await atClan(page);
    await unfoldMembers(page, FAMILY.name);
    await askRetire(page, KID);
    retireProfile(KID);

    await dialogButton(page, LABELS.retire).click();

    await expectCodeQuestion(page);
    await dialogButton(page, LABELS.notNow).click();
    await expect(notice(page, LABELS.done)).toBeVisible();
    await expectGone(page);
  });

  test('E01-REQ-70: a Family without an active code is not asked about it', async ({ page }) => {
    await atClan(page);
    await unfoldMembers(page, FAMILY.name);
    annulFamilyCode(FAMILY.name);

    await retire(page, KID);

    await expect(notice(page, LABELS.done)).toBeVisible();
    await expectGone(page);
    await expect(page.getByText(LABELS.changeCodeQuestion)).toHaveCount(0);
    await expect(button(page, LABELS.annulAndIssue)).toHaveCount(0);
    expect(memberRow(KID)?.status).toBe('retired');
  });

  test('E01-REQ-70: if only issuing fails, the Family offers «Emitir código»', async ({ page }) => {
    await retireKid(page);
    await page.route('**/api/families/*/code/issue', (route) => route.abort());

    await dialogButton(page, LABELS.annulAndIssue).click();

    await expect(page.getByText(LABELS.actionFailed)).toBeVisible();
    const family = await findFamily(page, FAMILY.name);
    await expect(button(family, LABELS.issueCode)).toBeVisible();
    await expect(familyName(page)).toBeFocused();
    expect(codes()).toMatchObject({ active: 0, annulled: 1 });
  });
});

test.describe('«Miembros retirados»', () => {
  test('E01-REQ-113: each with name, Family, role, date and «Reactivar», newest first', async ({
    page,
  }) => {
    retireOn(FAMILY.name, SECOND_KID, december(1));
    retireOn(FAMILY.name, KID, december(3));

    await atRetired(page);

    const item = retiredItem(page, KID);
    await expect(item).toContainText(FAMILY.name);
    await expect(item).toContainText(LABELS.roles.member);
    // The day and the month, without the year.
    await expect(item.getByText('3 dic', { exact: true })).toBeVisible();
    await expect(item.getByText(LABELS.codeUnchanged)).toBeVisible();
    // Its only action.
    await expect(item.getByRole('button')).toHaveCount(1);
    await expect(retiredItem(page, SECOND_KID).getByText('1 dic', { exact: true })).toBeVisible();
    const newer = await retiredItem(page, KID).boundingBox();
    const older = await retiredItem(page, SECOND_KID).boundingBox();
    expect(newer?.y).toBeLessThan(older?.y as number);
  });

  test('E01-REQ-113: «Código sin cambiar» goes once the code is annulled', async ({ page }) => {
    retireOn(FAMILY.name, KID, december(3));
    await atRetired(page);
    await expect(retiredItem(page, KID).getByText(LABELS.codeUnchanged)).toBeVisible();

    annulFamilyCode(FAMILY.name);
    await retiredToggle(page).click();
    await expect(retiredToggle(page)).toHaveAttribute('aria-expanded', 'false');
    await openRetired(page);

    await expect(retiredItem(page, KID)).toBeVisible();
    await expect(retiredItem(page, KID).getByText(LABELS.codeUnchanged)).toHaveCount(0);
  });

  test('E01-REQ-102, E01-REQ-113: with a stale PIN, asks for it before the list', async ({
    page,
  }) => {
    retireProfile(KID);
    await atClan(page);
    makeClanAdminPinStale();

    await retiredToggle(page).click();

    await expect(headingOne(page, LABELS.writePinToGoOn)).toBeVisible();
    await expect(page.getByText(KID, { exact: true })).toHaveCount(0);
    await typePin(page, PIN);
    await expect(retiredItem(page, KID)).toBeVisible();
  });

  test('E01-REQ-102, E01-REQ-113: leaving that PIN screen folds the list again', async ({
    page,
  }) => {
    retireProfile(KID);
    await atClan(page);
    makeClanAdminPinStale();
    await retiredToggle(page).click();
    await expect(headingOne(page, LABELS.writePinToGoOn)).toBeVisible();

    await backButton(page).click();

    await expect(headingOne(page, clanName)).toBeVisible();
    await expect(retiredToggle(page)).toHaveAttribute('aria-expanded', 'false');
    await expect(page.getByText(KID, { exact: true })).toHaveCount(0);
  });

  test('E01-REQ-113: with nobody retired it says nothing', async ({ page }) => {
    await atClan(page);
    // The Families have arrived.
    await findFamily(page, FAMILY.name);
    const folded = await page.getByRole('main').innerText();
    // Other specs may leave somebody retired in this database.
    await page.route('**/api/members/retired', (route) => route.fulfill({ json: { members: [] } }));
    const answered = page.waitForResponse('**/api/members/retired');

    await openRetired(page);
    await answered;

    await expect.poll(() => page.getByRole('main').innerText()).toBe(folded);
  });
});

test.describe('reactivating', () => {
  test('E01-REQ-71, E01-REQ-106, E01-REQ-140: the Member enters with the temporary PIN', {
    tag: '@ci',
  }, async ({ page, browser, baseURL }) => {
    retireProfile(KID);
    await atRetired(page);
    await askReactivate(page, KID);
    await expect(dialog(page)).not.toContainText(LABELS.backAsAdmin);
    expect(memberRow(KID)?.status).toBe('retired');

    await dialogButton(page, LABELS.reactivate).click();

    const temporary = await shownPin(page, KID);
    await expectPinNotKept(page, temporary);
    expect(memberRow(KID)).toMatchObject({ status: 'active', role: 'member', pin_temporary: 1 });
    await backButton(page).click();
    await expect(headingOne(page, clanName)).toBeVisible();
    await expectNoPin(page, temporary);
    await expect(retiredItem(page, KID)).toHaveCount(0);

    const phone = await phoneOfFamily(browser, baseURL as string);
    await profile(phone, KID).click();
    await typePin(phone, temporary);
    await chooseTwice(phone, temporary === NEW_PIN ? PIN : NEW_PIN);
    await expect(home(phone)).toBeVisible();
    await phone.context().close();
  });

  test('E01-REQ-71, E01-REQ-140: a former family admin is told so, and is one again', async ({
    page,
  }) => {
    retireProfile(OTHER_TUTOR);
    await atRetired(page);
    await expect(retiredItem(page, OTHER_TUTOR)).toContainText(LABELS.roles.family_admin);
    await askReactivate(page, OTHER_TUTOR);
    await expect(dialog(page)).toContainText(LABELS.backAsAdmin);

    await dialogButton(page, LABELS.reactivate).click();

    await shownPin(page, OTHER_TUTOR);
    expect(memberRow(OTHER_TUTOR)).toMatchObject({ status: 'active', role: 'family_admin' });
  });

  test('E01-REQ-71, E01-REQ-42: into a Family without a code, says that it needs one', async ({
    page,
  }) => {
    retireProfile(KID);
    annulFamilyCode(FAMILY.name);
    await atRetired(page);

    await reactivate(page, KID);

    await shownPin(page, KID);
    await expect(page.getByText(LABELS.needsCode)).toBeHidden();
    await backButton(page).click();
    const family = await findFamily(page, FAMILY.name);
    await expect(notice(family, LABELS.needsCode)).toBeInViewport({ ratio: 1 });
    await button(family, LABELS.issueCode).click();
    await shownCode(page);
    await backButton(page).click();
    await expect(page.getByText(LABELS.needsCode)).toHaveCount(0);
  });

  test('E01-REQ-71: into a Family with a code, says nothing about it', async ({ page }) => {
    retireProfile(KID);
    await atRetired(page);
    await reactivate(page, KID);
    await shownPin(page, KID);

    await backButton(page).click();

    await expect(retiredItem(page, KID)).toHaveCount(0);
    await expect(page.getByText(LABELS.needsCode)).toHaveCount(0);
  });

  test('E01-REQ-140: «No», Esc and Enter send nothing', async ({ page }) => {
    retireProfile(KID);
    await atRetired(page);
    const trigger = button(retiredItem(page, KID), LABELS.reactivate);
    const sent: string[] = [];
    page.on('request', (r) => {
      if (r.url().endsWith('/reactivate')) sent.push(r.url());
    });

    for (const leave of [
      () => dialogButton(page, LABELS.no).click(),
      () => page.keyboard.press('Escape'),
      () => page.keyboard.press('Enter'),
    ]) {
      await askReactivate(page, KID);
      await leave();
      await expect(dialog(page)).toHaveCount(0);
      await expect(trigger).toBeFocused();
    }

    expect(sent).toEqual([]);
    expect(memberRow(KID)?.status).toBe('retired');
  });

  test('E01-REQ-73, E01-REQ-141: a full Family says «No caben más en la familia»', async ({
    page,
  }) => {
    retireProfile(KID);
    addMembers(
      FAMILY.name,
      Array.from({ length: 9 }, (_, index) => `Sitio ${index + 1}`),
      PIN,
    );
    await atRetired(page);

    await reactivate(page, KID);

    await expect(notice(page, LABELS.noRoomToReactivate)).toBeVisible();
    await expect(page.getByText(LABELS.codeSeenOnce)).toHaveCount(0);
    await expect(retiredItem(page, KID)).toBeVisible();
    expect(memberRow(KID)?.status).toBe('retired');
  });

  test('E01-REQ-108, E01-REQ-141: a taken name asks for another and reactivates with it', async ({
    page,
  }) => {
    retireProfile(KID);
    addMembers(FAMILY.name, [KID], PIN);
    await atRetired(page);
    await expect(retiredItem(page, KID)).toBeVisible();
    await expect(memberName(retiredItem(page, KID))).toHaveCount(0);

    await reactivate(page, KID);

    await expect(notice(page, LABELS.nameTakenPickAnother)).toBeVisible();
    await expect(page.getByText(LABELS.codeSeenOnce)).toHaveCount(0);
    const item = retiredItem(page, KID);
    await memberName(item).fill(RENAMED);
    await button(item, LABELS.reactivate).click();
    // It asks again, now with the new name.
    await expectDialog(page, LABELS.reactivateQuestion(RENAMED), LABELS.reactivate);
    expect(memberRow(RENAMED)).toBeUndefined();
    await dialogButton(page, LABELS.reactivate).click();

    await shownPin(page, RENAMED);
    expect(memberRow(RENAMED)?.status).toBe('active');
  });

  test('E01-REQ-109: somebody reactivated meanwhile leaves the list, with «Hecho» and no PIN', async ({
    page,
  }) => {
    retireProfile(SECOND_KID);
    retireProfile(KID);
    await atRetired(page);
    await askReactivate(page, KID);
    reactivateProfile(KID);

    await dialogButton(page, LABELS.reactivate).click();

    await expect(notice(page, LABELS.done)).toBeVisible();
    await expect(retiredItem(page, SECOND_KID)).toBeVisible();
    await expect(retiredItem(page, KID)).toHaveCount(0);
    await expect(page.getByText(LABELS.codeSeenOnce)).toHaveCount(0);
  });
});

test.describe('how the retirement screens behave', () => {
  test('E01-REQ-96, E01-REQ-167: at 320 px with text at 200 % nothing is cut or scrolls sideways', async ({
    page,
  }) => {
    retireProfile(KID);
    await page.setViewportSize({ width: 320, height: 640 });
    await doubleTextSize(page);
    await atRetired(page);
    const fits = async () =>
      expect(await sidewaysScroll(page), 'horizontal scroll at 320 px').toBeLessThanOrEqual(0);
    await expectUncut(retiredItem(page, KID).getByText(KID, { exact: true }));
    await fits();

    await askReactivate(page, KID);
    await fits();
    await dialogButton(page, LABELS.reactivate).click();

    await shownPin(page, KID);
    await fits();
  });

  for (const width of [320, 360]) {
    test(`E01-REQ-96, E01-REQ-167: at ${width} px with text at 200 %, names that are one long word break`, async ({
      page,
    }) => {
      addFamily(LONG_FAMILY.name, LONG_FAMILY.code);
      addMembers(LONG_FAMILY.name, [WIDEST_WORD], PIN);
      retireProfile(WIDEST_WORD);
      await page.setViewportSize({ width, height: 640 });
      await doubleTextSize(page);
      await atRetired(page);
      const item = retiredItem(page, WIDEST_WORD);
      await expectUncut(item.getByText(WIDEST_WORD, { exact: true }));
      await expectUncut(item.getByText(LONG_FAMILY.name, { exact: true }));

      await askReactivate(page, WIDEST_WORD);

      await expectFitsInside(dialog(page));
      expect(await sidewaysScroll(page)).toBeLessThanOrEqual(0);
    });
  }

  test('E01-REQ-103: a list answered `forbidden` says «Aquí no se puede pasar»', async ({
    page,
  }) => {
    await atClan(page);
    await page.route('**/api/members/retired', (route) =>
      route.fulfill({ status: 403, json: { error: { code: 'forbidden', requestId: 'invented' } } }),
    );

    await retiredToggle(page).click();

    await expect(page.getByText(LABELS.noEntry)).toBeVisible();
    await button(page, LABELS.home).click();
    await expect(home(page)).toBeVisible();
  });
});

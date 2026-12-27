/**
 * Slice A of story 1.3: an administrator adds a Member, renames one and resets a PIN. Contracts in
 * `apps/api/test/CONTRACTS-1.3.md`.
 */
import { type Browser, expect, type Page, test } from '@playwright/test';
import { type Credentials, freshClanAdmin } from '../support/clan';
import { dialog, dialogButton, expectDialog, openClan, unfoldMembers } from '../support/clan-admin';
import { useOwnAddress } from '../support/client';
import {
  addFamily,
  addMembers,
  blockProfile,
  localRow,
  localSql,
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
  avatarOptions,
  enter,
  expectDisplayFont,
  expectFitsInside,
  expectUncut,
  expectWholeWords,
  headingOne,
  isChosen,
  notice,
  openMe,
  pickAvatar,
  sidewaysScroll,
} from '../support/families';
import { LABELS } from '../support/labels';
import {
  addMemberNamed,
  expectNoPin,
  expectPinNotKept,
  memberItem,
  memberName,
  openCard,
  openMyFamily,
  renameTo,
  shownPin,
} from '../support/members';
import { comeBackToTheApp, expectNumericFigures } from '../support/pin-session';

const PIN = '4071';
const NEW_PIN = '6284';
/** Not a Family of the other specs. */
const FAMILY = { name: 'Olivo Siete', code: '7777SEPT77' };
/** The family admin of these tests, another one of the same Family and two members. */
const TUTOR = 'Iris';
const OTHER_TUTOR = 'Tadeo';
const KID = 'Nico';
const SECOND_KID = 'Vera';
/** A family admin of the Family of the clan admin, who sees the clan admin in «Mi Familia». */
const OWN_TUTOR = 'Bruna';
const CHILD = 'Lalo';
const RENAMED = 'Nicanor';
const WIDE_NAME = 'WWWWWWWW 007';
/** 12 letters without a space, of the usual width and of the widest. */
const LONG_WORD = 'Maximilianaa';
const WIDEST_WORD = 'WWWWWWWWWWWW';

test.skip(!!process.env.E2E_BASE_URL, 'needs the local operator secret and a local database');
test.beforeEach(({ context, baseURL }) => useOwnAddress(context, baseURL as string));

let credentials: Credentials;
let clanName: string;

const cleanUp = () => {
  removeFamily(FAMILY.name);
  removeProfiles([OWN_TUTOR]);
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
    'SELECT display_name, avatar_id, role, pin_temporary, pin_failed_count ' +
      `FROM members WHERE display_name = '${name}'`,
  );

const membersNamed = (name: string) =>
  localRow(`SELECT COUNT(*) AS n FROM members WHERE display_name = '${name}'`)?.n;

/** Signed in on the phone of the Family, on Casa. */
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

/** Taps a profile, writes the temporary PIN, chooses another and ends on Casa. */
async function enterWithTemporaryPin(phone: Page, name: string, temporary: string) {
  const chosen = temporary === NEW_PIN ? PIN : NEW_PIN;
  await phone.goto('/');
  await profile(phone, name).click();
  await typePin(phone, temporary);
  await chooseTwice(phone, chosen);
  await expect(home(phone)).toBeVisible();
}

async function askReset(page: Page, name: string) {
  const card = await openCard(page, name);
  await button(card, LABELS.resetPin).click();
  await expectDialog(page, LABELS.resetPinQuestion(name), LABELS.reset);
}

async function resetPinOf(page: Page, name: string): Promise<string> {
  await askReset(page, name);
  await dialogButton(page, LABELS.reset).click();
  return shownPin(page, name);
}

test.describe('«Mi Familia»', () => {
  test('E01-REQ-63: opens from «Yo» and lists their Family, each with the name of the role', async ({
    page,
  }) => {
    await atMyFamily(page);

    await expect(page.locator('h1')).toHaveCount(1);
    const { member, family_admin } = LABELS.roles;
    for (const [name, role] of [
      [TUTOR, family_admin],
      [OTHER_TUTOR, family_admin],
      [KID, member],
      [SECOND_KID, member],
    ] as const) {
      await expect(memberItem(page, name).getByText(role, { exact: true })).toBeVisible();
    }
    await expect(page.getByText(credentials.adminName, { exact: true })).toHaveCount(0);
    await expect(button(page, LABELS.addMember)).toHaveAttribute('aria-expanded', 'false');
    // «Sin acciones de código» (EXPERIENCE.md).
    for (const name of [LABELS.issueCode, LABELS.issueAnotherCode, LABELS.annulCode]) {
      await expect(button(page, name)).toHaveCount(0);
    }
    await expectDisplayFont(headingOne(page, LABELS.myFamily));
  });

  test('E01-REQ-66: one’s own row has no button', async ({ page }) => {
    await atMyFamily(page);

    // The list has arrived: before it does there is no button either.
    await expect(memberItem(page, TUTOR)).toBeVisible();
    await expect(memberItem(page, TUTOR).getByRole('button')).toHaveCount(0);
  });

  test('E01-REQ-64, E01-REQ-65: the card of a member unfolds in place, without history', async ({
    page,
  }) => {
    await atMyFamily(page);
    const length = await page.evaluate(() => history.length);
    const url = page.url();
    await expect(button(page, LABELS.resetPin)).toHaveCount(0);

    const card = await openCard(page, KID);

    await expect(button(card, LABELS.renameMember)).toBeVisible();
    await expect(button(card, LABELS.resetPin)).toBeVisible();
    expect(await page.evaluate(() => history.length)).toBe(length);
    expect(page.url()).toBe(url);
    await button(card, KID).click();
    await expect(button(card, KID)).toHaveAttribute('aria-expanded', 'false');
    await expect(button(page, LABELS.renameMember)).toHaveCount(0);
    await expect(button(page, LABELS.resetPin)).toHaveCount(0);
  });

  test('E01-REQ-138, E01-REQ-66: the card of another administrator has no actions, and a plain member has no «Mi Familia»', {
    tag: '@ci',
  }, async ({ page }) => {
    await atMyFamily(page);

    const card = await openCard(page, OTHER_TUTOR);

    await expect(card.getByText(LABELS.resetByClanAdmin, { exact: true })).toBeVisible();
    // Only the name, which folds it again.
    await expect(card.getByRole('button')).toHaveCount(1);
    await expect(button(page, LABELS.resetPin)).toHaveCount(0);
    await expect(button(page, LABELS.renameMember)).toHaveCount(0);

    await backButton(page).click();
    await expect(headingOne(page, LABELS.me)).toBeVisible();
    await button(page, LABELS.signOut).click();
    await enter(page, KID, PIN);
    await openMe(page);
    await expect(button(page, LABELS.myFamily)).toHaveCount(0);
  });

  test('E01-REQ-138: the card of the clan admin has no actions either', async ({ page }) => {
    const own = String(
      localRow(
        'SELECT families.name FROM families JOIN members ON members.family_id = families.id ' +
          "WHERE members.role = 'clan_admin'",
      )?.name,
    );
    addMembers(own, [OWN_TUTOR], PIN);
    makeFamilyAdmin(OWN_TUTOR);
    await page.goto('/');
    await redeemCode(page, credentials.familyCode);
    await enter(page, OWN_TUTOR, PIN);
    await openMyFamily(page);

    const card = await openCard(page, credentials.adminName);

    await expect(card.getByText(LABELS.roles.clan_admin, { exact: true })).toBeVisible();
    await expect(card.getByText(LABELS.resetByClanAdmin, { exact: true })).toBeVisible();
    await expect(card.getByRole('button')).toHaveCount(1);
  });

  test('E01-REQ-103: the history that a family admin left does not reach «Mi Familia»', async ({
    page,
  }) => {
    await atMyFamily(page);
    await backButton(page).click();
    await signOutFromMe(page);
    await enter(page, KID, PIN);

    for (const move of ['forward', 'forward', 'back', 'forward'] as const) {
      await (move === 'back' ? page.goBack() : page.goForward());
      await page.waitForTimeout(200);
      await expect(headingOne(page, LABELS.myFamily)).toHaveCount(0);
      await expect(button(page, LABELS.addMember)).toHaveCount(0);
      if (page.url() === 'about:blank') break;
    }
  });

  test('E01-REQ-103: a list answered `forbidden` says «Aquí no se puede pasar», with «Casa»', async ({
    page,
  }) => {
    await signInToFamily(page);
    await page.route('**/api/families/*/members', (route) =>
      route.fulfill({
        status: 403,
        json: { error: { code: 'forbidden', requestId: 'invented' } },
      }),
    );
    await openMe(page);

    await button(page, LABELS.myFamily).click();

    await expect(page.getByText(LABELS.noEntry)).toBeVisible();
    await button(page, LABELS.home).click();
    await expect(home(page)).toBeVisible();
  });

  test('E01-REQ-66: a command about somebody who was just named family admin fails and stays there', async ({
    page,
  }) => {
    await atMyFamily(page);
    const card = await openCard(page, KID);
    makeFamilyAdmin(KID);

    await renameTo(card, RENAMED);

    await expect(notice(page, LABELS.actionFailed)).toBeVisible();
    await expect(headingOne(page, LABELS.myFamily)).toBeVisible();
    await expect(button(page, LABELS.retry)).toHaveCount(0);
    await expect(memberItem(page, KID)).toContainText(LABELS.roles.family_admin);
    await expect(memberItem(page, KID)).toContainText(LABELS.resetByClanAdmin);
    expect(membersNamed(RENAMED)).toBe(0);
  });

  test('E01-REQ-103: a command of somebody who no longer administers says «Aquí no se puede pasar»', async ({
    page,
  }) => {
    await atMyFamily(page);
    const card = await openCard(page, KID);
    localSql(`UPDATE members SET role = 'member' WHERE display_name = '${TUTOR}'`);

    await renameTo(card, RENAMED);

    await expect(page.getByText(LABELS.noEntry)).toBeVisible();
    expect(membersNamed(RENAMED)).toBe(0);
  });
});

/** On «Yo», «Salir». */
async function signOutFromMe(page: Page) {
  await expect(headingOne(page, LABELS.me)).toBeVisible();
  await button(page, LABELS.signOut).click();
  await expect(heading(page, LABELS.chooseProfile)).toBeVisible();
}

test.describe('adding a Member', () => {
  test('E01-REQ-63: a family admin adds a child, who then enters and chooses a PIN', {
    tag: '@ci',
  }, async ({ page, browser, baseURL }) => {
    await atMyFamily(page);
    const add = button(page, LABELS.addMember);
    await add.click();
    await expect(add).toHaveAttribute('aria-expanded', 'true');
    const drawings = avatarOptions(page, LABELS.memberAvatar);
    await expect(drawings).toHaveCount(8);
    await expect(drawings.nth(0)).toHaveAccessibleName(LABELS.avatar(1));
    await expect(drawings.nth(7)).toHaveAccessibleName(LABELS.avatar(8));
    expect(await isChosen(drawings.nth(0))).toBe(true);
    await memberName(page).fill(CHILD);
    await pickAvatar(page, LABELS.memberAvatar, 2);
    await button(page, LABELS.add).click();

    const pin = await shownPin(page, CHILD);
    await expectNumericFigures(page);
    expect(memberRow(CHILD)).toMatchObject({
      avatar_id: 'avatar-3',
      role: 'member',
      pin_temporary: 1,
    });
    await backButton(page).click();
    await expect(headingOne(page, LABELS.myFamily)).toBeVisible();
    // The screen of the PIN was the confirmation.
    await expect(notice(page, LABELS.done)).toHaveCount(0);
    await expect(
      memberItem(page, CHILD).getByText(LABELS.roles.member, { exact: true }),
    ).toBeVisible();

    const phone = await phoneOfFamily(browser, baseURL as string);
    await enterWithTemporaryPin(phone, CHILD, pin);
    expect(memberRow(CHILD)?.pin_temporary).toBe(0);
    await phone.context().close();
  });

  test('E01-REQ-63: a name that is taken or not valid says so and adds nobody', async ({
    page,
  }) => {
    await atMyFamily(page);

    await addMemberNamed(page, KID.toUpperCase());
    await expect(notice(page, LABELS.nameTaken)).toBeVisible();
    await memberName(page).fill('La_lo');
    await button(page, LABELS.add).click();
    await expect(notice(page, LABELS.invalidName)).toBeVisible();

    await expect(page.getByText(LABELS.codeSeenOnce)).toHaveCount(0);
    expect(localRow("SELECT COUNT(*) AS n FROM members WHERE display_name = 'La_lo'")?.n).toBe(0);
    expect(membersNamed(KID.toUpperCase())).toBe(0);
  });

  test('E01-REQ-63: a full Family says «La familia está completa»', async ({ page }) => {
    addMembers(
      FAMILY.name,
      Array.from({ length: 8 }, (_, index) => `Relleno ${index + 1}`),
      PIN,
    );
    await atMyFamily(page);

    await addMemberNamed(page, CHILD);

    await expect(notice(page, LABELS.familyFull)).toBeVisible();
    await expect(page.getByText(LABELS.codeSeenOnce)).toHaveCount(0);
    expect(membersNamed(CHILD)).toBe(0);
  });

  test('E01-REQ-63, E01-REQ-99: after a lost answer, «Reintentar» says the name is there and the list shows it', async ({
    page,
  }) => {
    await atMyFamily(page);
    let lost = false;
    await page.route('**/api/families/*/members', async (route) => {
      if (route.request().method() !== 'POST' || lost) return route.continue();
      lost = true;
      await route.fetch();
      await route.abort();
    });

    await addMemberNamed(page, CHILD);
    await expect(page.getByText(LABELS.actionFailed)).toBeVisible();
    await button(page, LABELS.retry).click();

    await expect(notice(page, LABELS.nameTaken)).toBeVisible();
    await expect(button(memberItem(page, CHILD), CHILD)).toBeVisible();
    expect(membersNamed(CHILD)).toBe(1);
    // The PIN that nobody saw is replaced.
    await resetPinOf(page, CHILD);
  });
});

test.describe('renaming a Member', () => {
  test('E01-REQ-64: renames a Member, without a dialog, and the name stays after a reload', {
    tag: '@ci',
  }, async ({ page }) => {
    await atMyFamily(page);
    const card = await openCard(page, KID);
    const rename = button(card, LABELS.renameMember);
    await expect(rename).toHaveAttribute('aria-expanded', 'false');
    await rename.click();
    await expect(rename).toHaveAttribute('aria-expanded', 'true');
    await expect(memberName(card)).toHaveValue(KID);
    await memberName(card).fill(RENAMED);

    await button(card, LABELS.save).click();

    await expect(dialog(page)).toHaveCount(0);
    await expect(notice(page, LABELS.done)).toBeVisible();
    await expect(memberItem(page, RENAMED)).toBeVisible();
    await expect(page.getByText(KID, { exact: true })).toHaveCount(0);
    expect(membersNamed(RENAMED)).toBe(1);
    await page.reload();
    await openMyFamily(page);
    await expect(memberItem(page, RENAMED)).toBeVisible();
  });

  test('E01-REQ-64: a name that is taken or not valid says so and keeps the old one', async ({
    page,
  }) => {
    await atMyFamily(page);
    const card = await openCard(page, KID);

    await renameTo(card, SECOND_KID.toLowerCase());
    await expect(notice(page, LABELS.nameTaken)).toBeVisible();
    await memberName(card).fill('Nico_2');
    await button(card, LABELS.save).click();
    await expect(notice(page, LABELS.invalidName)).toBeVisible();

    expect(membersNamed(KID)).toBe(1);
    await expect(notice(page, LABELS.done)).toHaveCount(0);
  });
});

test.describe('renaming a Member far down the list', () => {
  for (const [where, name] of [
    ['stays at the end', 'Zoilo'],
    ['goes to the start', 'Abel'],
  ] as const) {
    test(`E01-REQ-64, E01-REQ-96: whose new name ${where}, keeps them in view and focused`, async ({
      page,
    }) => {
      addMembers(FAMILY.name, ['Quino', 'Rita', 'Sonia', 'Teo', 'Uxia', 'Wanda', 'Yago'], PIN);
      await atMyFamily(page);
      const card = await openCard(page, 'Yago');

      await renameTo(card, name);

      await expect(notice(page, LABELS.done)).toHaveCount(1);
      const toggle = button(memberItem(page, name), name);
      await expect(toggle).toBeFocused();
      await expect(toggle).toBeInViewport({ ratio: 1 });
      // The list is read again and may move them.
      await page.waitForTimeout(500);
      await expect(toggle).toBeFocused();
      await expect(toggle).toBeInViewport({ ratio: 1 });
    });
  }
});

test.describe('resetting a PIN', () => {
  test('E01-REQ-65, E01-REQ-29: resetting a blocked profile lets it enter', {
    tag: '@ci',
  }, async ({ page, browser, baseURL }) => {
    blockProfile(KID);
    const phone = await phoneOfFamily(browser, baseURL as string);
    await profile(phone, KID).click();
    await typePin(phone, PIN);
    await expect(phone.getByText(LABELS.blocked)).toBeVisible();
    await atMyFamily(page);

    const pin = await resetPinOf(page, KID);

    expect(memberRow(KID)).toMatchObject({ pin_temporary: 1, pin_failed_count: 0 });
    await enterWithTemporaryPin(phone, KID, pin);
    await phone.context().close();
  });

  test('E01-REQ-68: asks first, and «No», Esc and Enter change nothing', async ({ page }) => {
    await atMyFamily(page);
    const card = await openCard(page, KID);
    const trigger = button(card, LABELS.resetPin);
    const sent: string[] = [];
    page.on('request', (r) => {
      if (r.url().endsWith('/reset-pin')) sent.push(r.url());
    });

    for (const leave of [
      () => dialogButton(page, LABELS.no).click(),
      () => page.keyboard.press('Escape'),
      () => page.keyboard.press('Enter'),
    ]) {
      await trigger.click();
      await expectDialog(page, LABELS.resetPinQuestion(KID), LABELS.reset);
      // `button-danger` of DESIGN.md, in `brick`.
      await expect(dialogButton(page, LABELS.reset)).toHaveCSS(
        'background-color',
        'rgb(168, 57, 47)',
      );
      await leave();
      await expect(dialog(page)).toHaveCount(0);
      await expect(trigger).toBeFocused();
    }

    expect(sent).toEqual([]);
    expect(memberRow(KID)?.pin_temporary).toBe(0);
  });

  test('E01-REQ-134, E01-REQ-161: an open phone of the Member goes to their PIN, without the line', async ({
    page,
    browser,
    baseURL,
  }) => {
    const phone = await phoneOfFamily(browser, baseURL as string);
    await enter(phone, KID, PIN);
    await atMyFamily(page);

    await resetPinOf(page, KID);
    await comeBackToTheApp(phone);

    await expect(headingOne(phone, LABELS.writePin)).toBeVisible();
    await expect(phone.getByText(KID, { exact: true })).toBeVisible();
    await phone.waitForTimeout(500);
    await expect(phone.getByText(LABELS.expiredSession)).toHaveCount(0);
    await phone.context().close();
  });
});

test.describe('a Member who is retired meanwhile', () => {
  test('E01-REQ-64, E01-REQ-65: renaming or resetting says «No ha podido ser» and the list is read again', async ({
    page,
  }) => {
    await atMyFamily(page);
    const kid = await openCard(page, KID);
    const other = await openCard(page, SECOND_KID);
    retireProfile(KID);

    await renameTo(kid, RENAMED);

    await expect(notice(page, LABELS.actionFailed)).toBeVisible();
    await expect(memberItem(page, KID)).toHaveCount(0);
    // It could never succeed.
    await expect(button(page, LABELS.retry)).toHaveCount(0);

    // The card of the other one was open too, and still is.
    retireProfile(SECOND_KID);
    await button(other, LABELS.resetPin).click();
    await dialogButton(page, LABELS.reset).click();

    await expect(memberItem(page, SECOND_KID)).toHaveCount(0);
    await expect(notice(page, LABELS.actionFailed)).toBeVisible();
    await expect(button(page, LABELS.retry)).toHaveCount(0);
    await expect(page.getByText(LABELS.codeSeenOnce)).toHaveCount(0);
  });
});

test.describe('the temporary PIN', () => {
  test('E01-REQ-63, E01-REQ-65: is gone after leaving, and is not in the address or in storage', {
    tag: '@ci',
  }, async ({ page }) => {
    const said: string[] = [];
    page.on('console', (message) => said.push(message.text()));
    await atMyFamily(page);
    await addMemberNamed(page, CHILD);
    const first = await shownPin(page, CHILD);
    await expectPinNotKept(page, first);

    await backButton(page).click();
    await expect(headingOne(page, LABELS.myFamily)).toBeVisible();
    await expectNoPin(page, first);
    await page.goForward();
    await page.waitForTimeout(200);
    await expectNoPin(page, first);
    await page.reload();
    await openMyFamily(page);
    await expectNoPin(page, first);

    // The same with the back of the browser.
    const second = await resetPinOf(page, KID);
    await expectPinNotKept(page, second);
    await page.goBack();
    await expect(headingOne(page, LABELS.myFamily)).toBeVisible();
    await expectNoPin(page, second);
    await page.goForward();
    await page.waitForTimeout(200);
    await expectNoPin(page, second);
    // The PIN of the added child, that of the reset and the names stay out of the console.
    for (const secret of [first, second, CHILD, KID]) {
      expect(said.join('\n')).not.toContain(secret);
    }
  });

  test('E01-REQ-63: a reload while it shows loses it', async ({ page }) => {
    await atMyFamily(page);
    const pin = await resetPinOf(page, KID);

    await page.reload();

    await expect(headingOne(page, KID)).toHaveCount(0);
    await expectNoPin(page, pin);
  });
});

test.describe('a family admin with a PIN written 11 minutes ago', () => {
  test('E01-REQ-102, E01-REQ-63: adding asks «Escribe tu PIN para seguir» first, and goes on', async ({
    page,
  }) => {
    await atMyFamily(page);
    makePinStale(TUTOR);

    await addMemberNamed(page, CHILD);

    await expect(headingOne(page, LABELS.writePinToGoOn)).toBeVisible();
    expect(membersNamed(CHILD)).toBe(0);
    await typePin(page, PIN);
    await shownPin(page, CHILD);
    expect(membersNamed(CHILD)).toBe(1);
  });

  test('E01-REQ-102, E01-REQ-65: a confirmed reset goes on after the PIN', async ({ page }) => {
    await atMyFamily(page);
    makePinStale(TUTOR);

    await askReset(page, KID);
    await dialogButton(page, LABELS.reset).click();

    await expect(headingOne(page, LABELS.writePinToGoOn)).toBeVisible();
    expect(memberRow(KID)?.pin_temporary).toBe(0);
    await typePin(page, PIN);
    await shownPin(page, KID);
    expect(memberRow(KID)?.pin_temporary).toBe(1);
  });

  test('E01-REQ-102, E01-REQ-64: «Atrás» on the question leaves the name as it was', async ({
    page,
  }) => {
    await atMyFamily(page);
    makePinStale(TUTOR);
    const card = await openCard(page, KID);
    await renameTo(card, RENAMED);
    await expect(headingOne(page, LABELS.writePinToGoOn)).toBeVisible();

    await backButton(page).click();

    await expect(headingOne(page, LABELS.writePinToGoOn)).toHaveCount(0);
    await expect(headingOne(page, LABELS.myFamily)).toBeVisible();
    expect(membersNamed(RENAMED)).toBe(0);
  });
});

test.describe('the clan admin, in Clan (administración)', () => {
  async function atClanMembers(page: Page) {
    await reachPinPad(page, credentials);
    await typePin(page, credentials.temporaryPin);
    await chooseTwice(page, PIN);
    await expect(home(page)).toBeVisible();
    await openClan(page, clanName);
    return unfoldMembers(page, FAMILY.name);
  }

  test('E01-REQ-67: has no «Mi Familia»', async ({ page }) => {
    await atClanMembers(page);
    await backButton(page).click();
    await expect(headingOne(page, LABELS.me)).toBeVisible();

    await expect(button(page, LABELS.myFamily)).toHaveCount(0);
  });

  test('E01-REQ-67, E01-REQ-63: adds a Member inside the unfolded Family', async ({ page }) => {
    const family = await atClanMembers(page);

    await addMemberNamed(family, CHILD);

    await shownPin(page, CHILD);
    expect(memberRow(CHILD)).toMatchObject({ role: 'member', pin_temporary: 1 });
    await backButton(page).click();
    await expect(headingOne(page, clanName)).toBeVisible();
  });

  test('E01-REQ-67, E01-REQ-64, E01-REQ-65: renames and resets a family admin from the same card', async ({
    page,
  }) => {
    await atClanMembers(page);
    const card = await openCard(page, OTHER_TUTOR);
    await expect(card.getByText(LABELS.resetByClanAdmin)).toHaveCount(0);
    await expect(button(card, LABELS.removeAdmin)).toBeVisible();

    await renameTo(card, RENAMED);

    await expect(notice(page, LABELS.done)).toBeVisible();
    expect(memberRow(RENAMED)?.role).toBe('family_admin');
    const item = memberItem(page, RENAMED);
    const toggle = button(item, RENAMED);
    if ((await toggle.getAttribute('aria-expanded')) === 'false') await toggle.click();
    await button(item, LABELS.resetPin).click();
    await expectDialog(page, LABELS.resetPinQuestion(RENAMED), LABELS.reset);
    await dialogButton(page, LABELS.reset).click();
    await shownPin(page, RENAMED);
    expect(memberRow(RENAMED)).toMatchObject({ role: 'family_admin', pin_temporary: 1 });
  });

  test('E01-REQ-53, E01-REQ-24: nobody is named family admin before choosing a PIN', {
    tag: '@ci',
  }, async ({ page }) => {
    const family = await atClanMembers(page);
    await addMemberNamed(family, CHILD);
    await shownPin(page, CHILD);
    await backButton(page).click();
    const item = memberItem(page, CHILD);

    await button(item, LABELS.makeAdmin).click();

    await expect(notice(item, LABELS.mustEnterFirst)).toBeVisible();
    await expect(notice(page, LABELS.done)).toHaveCount(0);
    expect(memberRow(CHILD)?.role).toBe('member');
    // It goes away with the next action.
    await button(memberItem(page, KID), LABELS.makeAdmin).click();
    await expect(notice(page, LABELS.done)).toBeVisible();
    await expect(page.getByText(LABELS.mustEnterFirst)).toHaveCount(0);
  });

  test('E01-REQ-167: on a computer, a name of 12 letters stays whole beside its buttons', async ({
    page,
  }) => {
    addMembers(FAMILY.name, [LONG_WORD], PIN);
    await page.setViewportSize({ width: 1280, height: 800 });
    await atClanMembers(page);

    await expectWholeWords(button(memberItem(page, LONG_WORD), LONG_WORD));
    await expect(button(memberItem(page, LONG_WORD), LABELS.makeAdmin)).toBeVisible();
  });

  test('E01-REQ-67: their own row has no button', async ({ page }) => {
    await atClanMembers(page);
    const own = String(
      localRow(
        'SELECT families.name FROM families JOIN members ON members.family_id = families.id ' +
          "WHERE members.role = 'clan_admin'",
      )?.name,
    );
    await unfoldMembers(page, own);

    // The list has arrived: before it does there is no button either.
    await expect(memberItem(page, credentials.adminName)).toBeVisible();
    await expect(memberItem(page, credentials.adminName).getByRole('button')).toHaveCount(0);
  });

  test('E01-REQ-102, E01-REQ-67: with a stale PIN, adding asks for it first', async ({ page }) => {
    const family = await atClanMembers(page);
    makeClanAdminPinStale();

    await addMemberNamed(family, CHILD);

    await expect(headingOne(page, LABELS.writePinToGoOn)).toBeVisible();
    expect(membersNamed(CHILD)).toBe(0);
    await typePin(page, PIN);
    await shownPin(page, CHILD);
  });
});

test.describe('how the screens behave', () => {
  test('E01-REQ-96, E01-REQ-167: at 320 px with text at 200 % nothing is cut or scrolls sideways', async ({
    page,
  }) => {
    addMembers(FAMILY.name, [WIDE_NAME], PIN);
    await page.setViewportSize({ width: 320, height: 640 });
    await doubleTextSize(page);
    await atMyFamily(page);
    const fits = async () =>
      expect(await sidewaysScroll(page), 'horizontal scroll at 320 px').toBeLessThanOrEqual(0);
    await expectUncut(page.getByText(WIDE_NAME, { exact: true }));
    await fits();

    await askReset(page, WIDE_NAME);
    await fits();
    await dialogButton(page, LABELS.reset).click();

    await shownPin(page, WIDE_NAME);
    await expectUncut(headingOne(page, WIDE_NAME));
    await fits();
  });

  for (const width of [320, 360]) {
    test(`E01-REQ-96, E01-REQ-167: at ${width} px with text at 200 %, a name that is one long word breaks in the dialog`, async ({
      page,
    }) => {
      addMembers(FAMILY.name, [WIDEST_WORD], PIN);
      await page.setViewportSize({ width, height: 640 });
      await doubleTextSize(page);
      await atMyFamily(page);

      await askReset(page, WIDEST_WORD);

      await expectFitsInside(dialog(page));
      expect(await sidewaysScroll(page)).toBeLessThanOrEqual(0);
    });
  }
});

/**
 * Slice B of story 1.2: Clan (administración). Contracts in `apps/api/test/CONTRACTS-1.2.md`; the
 * texts that EXPERIENCE.md does not give are those of the rulings of the build.
 */
import { type Browser, expect, type Page, test } from '@playwright/test';
import { type Credentials, freshClanAdmin } from '../support/clan';
import {
  CODE,
  createFamily,
  dialog,
  dialogButton,
  expectDialog,
  expectNoCode,
  findFamily,
  findMember,
  openClan,
  renameClan,
  shownCode,
  unfoldMembers,
} from '../support/clan-admin';
import { useOwnAddress } from '../support/client';
import {
  addFamily,
  addMembers,
  addNeighbour,
  expireClanAdminSessions,
  localRow,
  localSql,
  makeClanAdminPinStale,
  makeFamilyAdmin,
  NEIGHBOUR,
  removeFamily,
  removeNeighbour,
} from '../support/database';
import {
  backButton,
  button,
  chooseTwice,
  codeField,
  doubleTextSize,
  heading,
  home,
  profile,
  reachPinPad,
  redeemCode,
  typePin,
} from '../support/entry';
import {
  expectDisabledStyle,
  expectNothingDimmed,
  expectOfflineBand,
} from '../support/entry-notices';
import {
  enter,
  expectDisplayFont,
  expectFocusSomewhere,
  expectStill,
  expectUncut,
  headingOne,
  notice,
  openMe,
  sidewaysScroll,
} from '../support/families';
import { LABELS } from '../support/labels';
import { comeBackToTheApp, expectNumericFigures, watchAnswers } from '../support/pin-session';

const PIN = '4071';
const WRONG_PIN = '8305';
/** Not the Family of the slice A tests, «Olivo Tres». */
const FAMILY = { name: 'Olivo Cuatro', code: '4444CVATR4' };
const CREATED = 'Olivo Cinco';
/** 24 characters without a space: the widest a name of a Family or of the Clan can be. */
const LONG_FAMILY = { name: 'WWWWWWWWWWWWWWWWWWWWW 24', code: '2424WWWW24' };
const LONG_CLAN = 'MMMMMMMMMMMMMMMMMMMMM 42';
const NEW_CLAN = 'Los Almendros';
const MEMBER = 'Gala';
const TUTOR = 'Hugo';
const FAMILIES = '/api/families';
const LIST = '/api/admin/families';
const VERIFY = '/api/me/pin/verify';

test.skip(!!process.env.E2E_BASE_URL, 'needs the local operator secret and a local database');
test.beforeEach(({ context, baseURL }) => useOwnAddress(context, baseURL as string));

let credentials: Credentials;
let clanName: string;

const removeFamilies = () => {
  for (const name of [FAMILY.name, CREATED, LONG_FAMILY.name]) removeFamily(name);
};

const storeClanName = (name: string) =>
  localSql(`UPDATE clans SET name = '${name.replaceAll("'", "''")}'`);

test.beforeEach(async ({ request, baseURL }) => {
  removeFamilies();
  removeNeighbour();
  credentials = await freshClanAdmin(request, baseURL as string);
  clanName = String(localRow('SELECT name FROM clans')?.name);
  // An interrupted run may have left the invented new name behind.
  if (clanName === NEW_CLAN || clanName === LONG_CLAN) {
    clanName = 'Los Olivos';
    storeClanName(clanName);
  }
  addFamily(FAMILY.name, FAMILY.code);
  addMembers(FAMILY.name, [MEMBER, TUTOR], PIN);
  makeFamilyAdmin(TUTOR);
});
test.afterEach(() => {
  removeFamilies();
  removeNeighbour();
  if (clanName) storeClanName(clanName);
});

/** The clan admin, signed in with a PIN just written, on Casa. */
async function signInAsClanAdmin(page: Page) {
  await reachPinPad(page, credentials);
  await typePin(page, credentials.temporaryPin);
  await chooseTwice(page, PIN);
  await expect(home(page)).toBeVisible();
}

async function atClan(page: Page) {
  await signInAsClanAdmin(page);
  await openClan(page, clanName);
}

/** A second phone, on which that Member of `FAMILY` is signed in. */
async function phoneOfMember(browser: Browser, baseURL: string, name = MEMBER) {
  const context = await browser.newContext({ baseURL });
  await useOwnAddress(context, baseURL);
  const page = await context.newPage();
  await page.goto('/');
  await redeemCode(page, FAMILY.code);
  await enter(page, name, PIN);
  return page;
}

/** Closed for another reason than age: the PIN pad of the same profile, without the line. */
async function expectSentToPin(page: Page) {
  await comeBackToTheApp(page);
  await expect(headingOne(page, LABELS.writePin)).toBeVisible();
  await expect(page.getByText(MEMBER, { exact: true })).toBeVisible();
  // Longer than the line of an expired session takes to come.
  await page.waitForTimeout(500);
  await expect(page.getByText(LABELS.expiredSession)).toHaveCount(0);
}

const roleOf = (name: string) =>
  localRow(`SELECT role FROM members WHERE display_name = '${name}'`)?.role;

const codeStatus = (family: string) =>
  localRow(
    'SELECT status FROM family_codes WHERE family_id = ' +
      `(SELECT id FROM families WHERE name_key = '${family.toLowerCase()}') ` +
      "ORDER BY status = 'active' DESC",
  )?.status;

const familiesNamed = (name: string) =>
  localRow(`SELECT COUNT(*) AS n FROM families WHERE name_key = '${name.toLowerCase()}'`)?.n;

/** The paths of the `POST`s that the page sends from now on. */
function commands(page: Page) {
  const sent: string[] = [];
  page.on('request', (r) => {
    if (r.method() === 'POST') sent.push(new URL(r.url()).pathname);
  });
  return sent;
}

test.describe('Clan (administración)', () => {
  test('E01-REQ-164, E01-REQ-133: opens from «Yo» with the stored name of the Clan, and shows no code', {
    tag: '@ci',
  }, async ({ page }) => {
    const watch = watchAnswers(page);
    await signInAsClanAdmin(page);
    watch.errors.length = 0;

    await openClan(page, clanName);

    await expect(page.locator('h1')).toHaveCount(1);
    await expectDisplayFont(headingOne(page, clanName));
    await expect(button(page, LABELS.createFamily)).toBeVisible();
    const family = await findFamily(page, FAMILY.name);
    await expect(family.getByText(LABELS.codeActive)).toBeVisible();
    await expect(family.getByRole('button', { name: LABELS.issueAnotherCode })).toBeVisible();
    await expect(family.getByRole('button', { name: LABELS.annulCode, exact: true })).toBeVisible();
    await expectNoCode(page);
    await expectNumericFigures(page);
    expect(watch.errors).toEqual([]);
  });

  test('E01-REQ-168: renames the Clan, and the name stays after a reload', { tag: '@ci' }, async ({
    page,
  }) => {
    await atClan(page);

    await renameClan(page, NEW_CLAN);

    await expect(headingOne(page, NEW_CLAN)).toBeVisible();
    expect(localRow('SELECT name FROM clans')?.name).toBe(NEW_CLAN);
    await page.reload();
    await openClan(page, NEW_CLAN);
  });

  test('E01-REQ-166, E01-REQ-168: a name of the Clan that is not valid says so and keeps the old one', async ({
    page,
  }) => {
    await atClan(page);

    await renameClan(page, 'Clan_Uno');

    await expect(notice(page, LABELS.invalidName)).toBeVisible();
    expect(localRow('SELECT name FROM clans')?.name).toBe(clanName);
  });

  test('E01-REQ-42, E01-REQ-133: a new Family shows its code once, to copy, and it works', {
    tag: '@ci',
  }, async ({ page, context, browser, baseURL }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await atClan(page);

    await createFamily(page, CREATED);

    const code = await shownCode(page);
    await expectNumericFigures(page);
    expect(await page.evaluate(() => JSON.stringify(history.state))).not.toContain(code);
    await button(page, LABELS.copyCode).click();
    await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toContain(code);
    await expect(notice(page, LABELS.done)).toBeVisible();

    await backButton(page).click();
    await expectNoCode(page);
    await page.goForward();
    await expectNoCode(page);
    await page.reload();
    await openClan(page, clanName);
    const family = await findFamily(page, CREATED);
    await expect(family.getByText(LABELS.codeActive)).toBeVisible();
    await expectNoCode(page);

    const other = await browser.newContext({ baseURL: baseURL as string });
    await useOwnAddress(other, baseURL as string);
    const phone = await other.newPage();
    await phone.goto('/');
    await redeemCode(phone, code);
    await expect(heading(phone, LABELS.chooseProfile)).toBeVisible();
    await other.close();
  });

  test('E01-REQ-42, E01-REQ-166: a Family that exists, or a name that is not valid, says so', async ({
    page,
  }) => {
    await atClan(page);

    await createFamily(page, FAMILY.name.toUpperCase());
    await expect(notice(page, LABELS.familyTaken)).toBeVisible();
    await expectNoCode(page);
    expect(familiesNamed(FAMILY.name)).toBe(1);

    await page.reload();
    await openClan(page, clanName);
    await createFamily(page, 'Olivo_Cinco');
    await expect(notice(page, LABELS.invalidName)).toBeVisible();
    await expectNoCode(page);
  });

  test('E01-REQ-43: «Emitir otro» asks first, shows the new code once and keeps the devices', {
    tag: '@ci',
  }, async ({ page, browser, baseURL }) => {
    const other = await browser.newContext({ baseURL: baseURL as string });
    await useOwnAddress(other, baseURL as string);
    const phone = await other.newPage();
    await phone.goto('/');
    await redeemCode(phone, FAMILY.code);
    await expect(heading(phone, LABELS.chooseProfile)).toBeVisible();
    await atClan(page);
    const family = await findFamily(page, FAMILY.name);
    const trigger = family.getByRole('button', { name: LABELS.issueAnotherCode, exact: true });
    const sent = commands(page);

    await trigger.click();
    await expectDialog(page, LABELS.issueAnotherQuestion, LABELS.issueAnotherCode);
    await dialogButton(page, LABELS.no).click();
    await expect(dialog(page)).toHaveCount(0);
    await expect(trigger).toBeFocused();
    expect(sent).toEqual([]);

    await trigger.click();
    await dialogButton(page, LABELS.issueAnotherCode).click();

    expect((await shownCode(page)).replace('-', '')).not.toBe(FAMILY.code);
    await phone.reload();
    await expect(heading(phone, LABELS.chooseProfile)).toBeVisible();
    await other.close();
  });

  test('E01-REQ-101, E01-REQ-44: «Anular» says the consequence, and Esc or «No» change nothing', async ({
    page,
  }) => {
    await atClan(page);
    const family = await findFamily(page, FAMILY.name);
    const trigger = family.getByRole('button', { name: LABELS.annulCode, exact: true });
    const sent = commands(page);

    for (const leave of [
      () => page.keyboard.press('Escape'),
      () => dialogButton(page, LABELS.no).click(),
      () => page.keyboard.press('Enter'),
    ]) {
      await trigger.click();
      await expectDialog(page, LABELS.annulQuestion, LABELS.annulCode);
      await leave();
      await expect(dialog(page)).toHaveCount(0);
      await expect(trigger).toBeFocused();
    }

    expect(sent).toEqual([]);
    expect(codeStatus(FAMILY.name)).toBe('active');
  });

  test('E01-REQ-44: annulling leaves the devices of the Family at the code screen', {
    tag: '@ci',
  }, async ({ page, browser, baseURL }) => {
    const other = await browser.newContext({ baseURL: baseURL as string });
    await useOwnAddress(other, baseURL as string);
    const phone = await other.newPage();
    await phone.goto('/');
    await redeemCode(phone, FAMILY.code);
    await expect(heading(phone, LABELS.chooseProfile)).toBeVisible();
    await atClan(page);
    const family = await findFamily(page, FAMILY.name);

    await family.getByRole('button', { name: LABELS.annulCode, exact: true }).click();
    await dialogButton(page, LABELS.annulCode).click();

    await expect(notice(page, LABELS.done)).toBeVisible();
    await expect(family.getByText(LABELS.codeActive)).toHaveCount(0);
    await expect(family.getByRole('button', { name: LABELS.issueCode, exact: true })).toBeVisible();
    expect(codeStatus(FAMILY.name)).toBe('annulled');
    await phone.reload();
    await expect(codeField(phone)).toBeVisible();
    await other.close();

    await family.getByRole('button', { name: LABELS.issueCode, exact: true }).click();
    await shownCode(page);
  });

  test('E01-REQ-46: «Cerrar sesiones» asks first, and sends the Family back to the PIN', {
    tag: '@ci',
  }, async ({ page, browser, baseURL }) => {
    const phone = await phoneOfMember(browser, baseURL as string);
    await atClan(page);
    const family = await findFamily(page, FAMILY.name);
    const trigger = family.getByRole('button', { name: LABELS.closeSessions, exact: true });
    const sent = commands(page);

    await trigger.click();
    await expectDialog(page, LABELS.closeSessionsQuestion, LABELS.close);
    await page.keyboard.press('Escape');
    await expect(trigger).toBeFocused();
    expect(sent).toEqual([]);
    await trigger.click();
    await dialogButton(page, LABELS.close).click();

    await expect(notice(page, LABELS.done)).toBeVisible();
    await expectSentToPin(phone);
    await phone.context().close();
  });

  test('E01-REQ-53, E01-REQ-37: names a family admin without asking, and their session closes', {
    tag: '@ci',
  }, async ({ page, browser, baseURL }) => {
    const phone = await phoneOfMember(browser, baseURL as string);
    await atClan(page);
    await unfoldMembers(page, FAMILY.name);
    const row = await findMember(page, MEMBER);

    await row.getByRole('button', { name: LABELS.makeAdmin, exact: true }).click();

    await expect(dialog(page)).toHaveCount(0);
    await expect(notice(page, LABELS.done)).toBeVisible();
    await expect(row.getByRole('button', { name: LABELS.removeAdmin, exact: true })).toBeVisible();
    expect(roleOf(MEMBER)).toBe('family_admin');
    await expectSentToPin(phone);
    await phone.context().close();
  });

  test('E01-REQ-53: «Quitar administrador» asks first, with the name', { tag: '@ci' }, async ({
    page,
  }) => {
    await atClan(page);
    await unfoldMembers(page, FAMILY.name);
    const row = await findMember(page, TUTOR);
    const trigger = row.getByRole('button', { name: LABELS.removeAdmin, exact: true });
    const sent = commands(page);

    await trigger.click();
    await expectDialog(page, LABELS.removeAdminQuestion(TUTOR), LABELS.remove);
    await dialogButton(page, LABELS.no).click();
    await expect(trigger).toBeFocused();
    expect(sent).toEqual([]);
    await trigger.click();
    await dialogButton(page, LABELS.remove).click();

    await expect(notice(page, LABELS.done)).toBeVisible();
    await expect(row.getByRole('button', { name: LABELS.makeAdmin, exact: true })).toBeVisible();
    expect(roleOf(TUTOR)).toBe('member');
  });

  test('E01-REQ-53: the name of a Family unfolds its Members, each with the name of the role', async ({
    page,
  }) => {
    await atClan(page);
    const family = await findFamily(page, FAMILY.name);
    await expect(family.getByText(MEMBER, { exact: true })).toHaveCount(0);

    await unfoldMembers(page, FAMILY.name);

    const { member, family_admin, clan_admin } = LABELS.roles;
    for (const [name, role] of [
      [MEMBER, member],
      [TUTOR, family_admin],
    ] as const) {
      const row = await findMember(page, name);
      await expect(row.getByText(role, { exact: true })).toBeVisible();
    }
    await expect(family.getByText(clan_admin, { exact: true })).toHaveCount(0);

    await family.getByRole('button', { name: FAMILY.name, exact: true }).click();
    await expect(family.getByText(MEMBER, { exact: true })).toHaveCount(0);

    const own = String(
      localRow(
        'SELECT families.name FROM families JOIN members ON members.family_id = families.id ' +
          "WHERE members.role = 'clan_admin'",
      )?.name,
    );
    const ownFamily = await unfoldMembers(page, own);
    await expect(ownFamily.getByText(credentials.adminName, { exact: true })).toBeVisible();
    await expect(ownFamily.getByText(clan_admin, { exact: true })).toHaveCount(1);
  });

  test('E01-REQ-44, E01-REQ-53: what somebody else has already done says «Hecho» and is read again', async ({
    page,
  }) => {
    await atClan(page);
    const family = await unfoldMembers(page, FAMILY.name);
    const row = await findMember(page, MEMBER);

    makeFamilyAdmin(MEMBER);
    const named = page.waitForResponse('**/api/members/*/role');
    await row.getByRole('button', { name: LABELS.makeAdmin, exact: true }).click();
    expect((await named).status()).toBe(409);
    await expect(notice(page, LABELS.done)).toBeVisible();
    await expect(row.getByRole('button', { name: LABELS.removeAdmin, exact: true })).toBeVisible();

    localSql(
      `UPDATE family_codes SET status = 'annulled', ended_at = ${Date.now()} WHERE family_id = ` +
        `(SELECT id FROM families WHERE name_key = '${FAMILY.name.toLowerCase()}')`,
    );
    const annulled = page.waitForResponse('**/code/annul');
    await family.getByRole('button', { name: LABELS.annulCode, exact: true }).click();
    await dialogButton(page, LABELS.annulCode).click();
    expect((await annulled).status()).toBe(409);
    await expect(notice(page, LABELS.done)).toBeVisible();
    await expect(family.getByRole('button', { name: LABELS.issueCode, exact: true })).toBeVisible();
    await expect(family.getByText(LABELS.codeActive)).toHaveCount(0);
  });
});

/** The name of the Family of the clan admin. */
const ownFamily = () =>
  String(
    localRow(
      "SELECT families.name FROM families JOIN members ON members.family_id = families.id WHERE members.role = 'clan_admin'",
    )?.name,
  );

test.describe('what the questions say, and where the focus goes', () => {
  test('E01-REQ-101: the questions about their own Family warn the clan admin', async ({
    page,
  }) => {
    await atClan(page);
    const own = await findFamily(page, ownFamily());
    const other = await findFamily(page, FAMILY.name);
    for (const [trigger, warning] of [
      [LABELS.annulCode, LABELS.ownCodeAnnulledWarning],
      [LABELS.issueAnotherCode, LABELS.ownCodeReplacedWarning],
      [LABELS.closeSessions, LABELS.ownSessionsWarning],
    ] as const) {
      await own.getByRole('button', { name: trigger, exact: true }).click();
      await expect(dialog(page)).toContainText(warning);
      await dialogButton(page, LABELS.no).click();
      await other.getByRole('button', { name: trigger, exact: true }).click();
      await expect(dialog(page)).toBeVisible();
      await expect(dialog(page)).not.toContainText('Es tu familia');
      await dialogButton(page, LABELS.no).click();
    }
  });

  test('E01-REQ-96, E01-REQ-44: after «Anular» goes away, the focus is on the name of its Family', async ({
    page,
  }) => {
    await atClan(page);
    const family = await findFamily(page, FAMILY.name);
    await family.getByRole('button', { name: LABELS.annulCode, exact: true }).click();
    await dialogButton(page, LABELS.annulCode).click();
    await expect(family.getByRole('button', { name: LABELS.issueCode })).toBeVisible();

    await expect(family.getByRole('button', { name: FAMILY.name, exact: true })).toBeFocused();
  });

  test('E01-REQ-96, E01-REQ-42: after «Reintentar» goes away, the focus is on what the answer says', async ({
    page,
  }) => {
    await atClan(page);
    await page.route(`**${FAMILIES}`, (route) => route.abort(), { times: 1 });
    await createFamily(page, FAMILY.name);
    await page.getByRole('button', { name: LABELS.retry }).click();
    await expect(notice(page, LABELS.familyTaken)).toBeVisible();
    await expect(page.getByRole('button', { name: LABELS.retry })).toHaveCount(0);

    await expectFocusSomewhere(page);
    const focused = await page.evaluate(() => document.activeElement?.textContent);
    expect(focused).toContain(LABELS.familyTaken);
  });

  test('E01-REQ-101, E01-REQ-96: at 320 px with text at 200 % a question opens at its start, and all of it is in reach', async ({
    page,
  }) => {
    await atClan(page);
    await page.setViewportSize({ width: 320, height: 640 });
    await doubleTextSize(page);
    const own = await findFamily(page, ownFamily());
    await own.getByRole('button', { name: LABELS.annulCode, exact: true }).click();
    const safe = dialogButton(page, LABELS.no);
    await expect(safe).toBeFocused();

    const start = await dialog(page).evaluate((element) => {
      const box = element.getBoundingClientRect();
      const text = element.querySelector('p')?.getBoundingClientRect();
      return { above: box.top >= 0, first: (text?.top ?? -1) >= box.top, at: element.scrollTop };
    });
    expect(start).toEqual({ above: true, first: true, at: 0 });

    await dialog(page).evaluate((element) => element.scrollTo(0, element.scrollHeight));
    await expect(safe).toBeInViewport({ ratio: 1 });
    await expect(dialogButton(page, LABELS.annulCode)).toBeInViewport({ ratio: 1 });
  });

  test('E01-REQ-167: at 320 px with text at 200 % a short name breaks between its words only', async ({
    page,
  }) => {
    addFamily('Los Nogales', '5555NVGA55');
    try {
      await atClan(page);
      await page.setViewportSize({ width: 320, height: 640 });
      await doubleTextSize(page);
      await findFamily(page, 'Los Nogales');
      const lines = await page.getByText('Los Nogales', { exact: true }).evaluate((element) => {
        const text = element.firstChild as Text;
        return [...text.data.matchAll(/\S+/g)].map(({ 0: word, index }) => {
          const range = document.createRange();
          range.setStart(text, index);
          range.setEnd(text, index + word.length);
          return new Set([...range.getClientRects()].map(({ top }) => Math.round(top))).size;
        });
      });
      expect(lines).toEqual([1, 1]);
    } finally {
      removeFamily('Los Nogales');
    }
  });

  test('E01-REQ-46: «Hecho» goes away when another action starts', async ({ page }) => {
    await atClan(page);
    const family = await findFamily(page, FAMILY.name);
    const close = async () => {
      await family.getByRole('button', { name: LABELS.closeSessions, exact: true }).click();
      await dialogButton(page, LABELS.close).click();
      await expect(notice(page, LABELS.done)).toBeVisible();
    };
    await close();
    await button(page, LABELS.createFamily).click();
    await expect(notice(page, LABELS.done)).toHaveCount(0);

    await close();
    const own = await findFamily(page, ownFamily());
    await own.getByRole('button', { name: LABELS.closeSessions, exact: true }).click();
    await expect(notice(page, LABELS.done)).toHaveCount(0);
    await dialogButton(page, LABELS.no).click();
  });

  test('E01-REQ-168, E01-REQ-56: a new name of the Clan answered late does not bring its administrator back', async ({
    page,
  }) => {
    test.setTimeout(60_000);
    addNeighbour();
    let release = () => {};
    const released = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route('**/api/clan/rename', async (route) => {
      const response = await route.fetch();
      await released;
      await route.fulfill({ response });
    });
    await atClan(page);
    await renameClan(page, NEW_CLAN);
    // Until then the screen waits for the answer.
    await expect(page.getByRole('button', { name: LABELS.retry })).toBeVisible({ timeout: 15_000 });
    await backButton(page).click();
    await button(page, LABELS.signOut).click();
    await enter(page, NEIGHBOUR.name, NEIGHBOUR.pin);

    const answered = page.waitForResponse('**/api/clan/rename');
    release();
    await answered;
    await page.waitForTimeout(200);

    await expect(page.getByText(NEIGHBOUR.name, { exact: true })).toBeVisible();
    await expect(page.getByText(credentials.adminName, { exact: true })).toHaveCount(0);
  });
});

test.describe('the PIN to administer', () => {
  /** On the prompt, after «Crear» with a PIN written 11 minutes ago. */
  async function asked(page: Page) {
    await atClan(page);
    makeClanAdminPinStale();
    await createFamily(page, CREATED);
    await expect(headingOne(page, LABELS.writePinToGoOn)).toBeVisible();
  }

  async function attempt(page: Page, pin: string) {
    const answered = page.waitForResponse(`**${VERIFY}`);
    await typePin(page, pin);
    await answered;
  }

  test('E01-REQ-102, E01-REQ-62: asks «Escribe tu PIN para seguir» and goes on with the right PIN', {
    tag: '@ci',
  }, async ({ page }) => {
    await asked(page);
    await expect(page.getByText('Para seguir, escribe tu PIN')).toHaveCount(0);
    expect(familiesNamed(CREATED)).toBe(0);

    await attempt(page, WRONG_PIN);
    await expect(page.getByText(LABELS.wrongPin, { exact: false })).toBeVisible();
    await expect(page.getByText(/Te queda/)).toHaveCount(0);
    expect(familiesNamed(CREATED)).toBe(0);
    await typePin(page, PIN);

    await shownCode(page);
    expect(familiesNamed(CREATED)).toBe(1);
  });

  test('E01-REQ-102: a confirmed «Anular» goes on too, without another tap', async ({ page }) => {
    await atClan(page);
    const family = await findFamily(page, FAMILY.name);
    makeClanAdminPinStale();

    await family.getByRole('button', { name: LABELS.annulCode, exact: true }).click();
    await dialogButton(page, LABELS.annulCode).click();
    await expect(headingOne(page, LABELS.writePinToGoOn)).toBeVisible();
    expect(codeStatus(FAMILY.name)).toBe('active');
    await typePin(page, PIN);

    await expect.poll(() => codeStatus(FAMILY.name)).toBe('annulled');
  });

  for (const [how, leave] of [
    ['«Atrás»', (page: Page) => backButton(page).click()],
    ['the back of the browser', (page: Page) => page.goBack()],
  ] as const) {
    test(`E01-REQ-102: ${how} leaves the prompt without doing the action`, async ({ page }) => {
      await asked(page);
      const sent = commands(page);

      await leave(page);

      await expect(headingOne(page, LABELS.writePinToGoOn)).toHaveCount(0);
      await expect(headingOne(page, LABELS.home)).toHaveCount(0);
      expect(sent).toEqual([]);
      expect(familiesNamed(CREATED)).toBe(0);
    });
  }

  test('E01-REQ-102, E01-REQ-60: the fifth wrong PIN closes the session and does nothing', {
    tag: '@ci',
  }, async ({ page }) => {
    await asked(page);

    for (let failure = 1; failure <= 5; failure += 1) await attempt(page, WRONG_PIN);

    // Rulings 1.2, «Accepted from the slice B implementation»: here, and only here, not to the PIN.
    await expect(heading(page, LABELS.chooseProfile)).toBeVisible();
    await expect(profile(page, credentials.adminName)).toBeVisible();
    await expect(headingOne(page, LABELS.writePin)).toHaveCount(0);
    await expect.poll(async () => (await page.request.get('/api/me')).status()).toBe(401);
    await page.waitForTimeout(500);
    await expect(page.getByText(LABELS.expiredSession)).toHaveCount(0);
    expect(familiesNamed(CREATED)).toBe(0);
  });

  test('E01-REQ-102, E01-REQ-155: a session that expired on the prompt goes to the PIN of the same profile, and back', {
    tag: '@ci',
  }, async ({ page }) => {
    await asked(page);
    expireClanAdminSessions();

    await attempt(page, PIN);

    await expect(headingOne(page, LABELS.writePin)).toBeVisible();
    await expect(page.getByText(credentials.adminName, { exact: true })).toBeVisible();
    await expect(page.getByText(LABELS.expiredSession)).toBeVisible();
    expect(familiesNamed(CREATED)).toBe(0);
    await typePin(page, PIN);

    await expect(headingOne(page, clanName)).toBeVisible();
    await expect(button(page, LABELS.createFamily)).toBeVisible();
  });
});

test.describe('somebody who is not the clan admin', () => {
  for (const [role, name] of [
    ['a member', MEMBER],
    ['a family admin', TUTOR],
  ] as const) {
    test(`E01-REQ-15, E01-REQ-103: ${role} has no way to Clan (administración)`, {
      tag: '@ci',
    }, async ({ page }) => {
      await page.goto('/');
      await redeemCode(page, FAMILY.code);
      await enter(page, name, PIN);
      await openMe(page);

      await expect(button(page, LABELS.administerClan)).toHaveCount(0);
      await expect(button(page, LABELS.createFamily)).toHaveCount(0);
    });
  }

  test('E01-REQ-103, E01-REQ-56: does not reach it through the history that the clan admin left', {
    tag: '@ci',
  }, async ({ page }) => {
    addNeighbour();
    await atClan(page);
    await backButton(page).click();
    await expect(headingOne(page, LABELS.me)).toBeVisible();
    await button(page, LABELS.signOut).click();
    await expect(heading(page, LABELS.chooseProfile)).toBeVisible();
    await profile(page, NEIGHBOUR.name).click();
    await typePin(page, NEIGHBOUR.pin);
    await expect(home(page)).toBeVisible();

    for (const move of ['forward', 'forward', 'back', 'forward'] as const) {
      await (move === 'back' ? page.goBack() : page.goForward());
      await page.waitForTimeout(200);
      await expect(button(page, LABELS.createFamily)).toHaveCount(0);
      await expect(headingOne(page, clanName)).toHaveCount(0);
      if (page.url() === 'about:blank') break;
    }
  });

  test('E01-REQ-103: a screen answered `forbidden` says «Aquí no se puede pasar», with «Casa»', {
    tag: '@ci',
  }, async ({ page }) => {
    await signInAsClanAdmin(page);
    await page.route(`**${LIST}`, (route) =>
      route.fulfill({
        status: 403,
        json: { error: { code: 'forbidden', requestId: 'invented' } },
      }),
    );
    await openMe(page);

    await button(page, LABELS.administerClan).click();

    await expect(page.getByText(LABELS.noEntry)).toBeVisible();
    await expect(button(page, LABELS.createFamily)).toHaveCount(0);
    await button(page, LABELS.home).click();
    await expect(home(page)).toBeVisible();
  });

  test('E01-REQ-103, E01-REQ-15: a command answered `forbidden` says the same', {
    tag: '@ci',
  }, async ({ page }) => {
    await atClan(page);
    await findFamily(page, FAMILY.name);
    // The list too: with it, only what the command was about would be out of reach.
    for (const path of [FAMILIES, LIST]) {
      await page.route(`**${path}`, (route) =>
        route.fulfill({
          status: 403,
          json: { error: { code: 'forbidden', requestId: 'invented' } },
        }),
      );
    }

    await createFamily(page, CREATED);

    await expect(page.getByText(LABELS.noEntry)).toBeVisible();
    await button(page, LABELS.home).click();
    await expect(home(page)).toBeVisible();
  });
});

test.describe('how the screens behave', () => {
  for (const setting of ['prefers-reduced-motion', '«Menos movimiento»'] as const) {
    test(`E01-REQ-104: nothing moves with ${setting}`, async ({ page }) => {
      if (setting === 'prefers-reduced-motion') {
        await page.emulateMedia({ reducedMotion: 'reduce' });
      } else {
        await page.addInitScript(() => localStorage.setItem('less-motion', 'true'));
      }
      await atClan(page);
      await expectStill(page);
      const family = await findFamily(page, FAMILY.name);
      await family.getByRole('button', { name: LABELS.annulCode, exact: true }).click();
      await expect(dialog(page)).toBeVisible();
      await expectStill(page);
      await dialogButton(page, LABELS.no).click();
      makeClanAdminPinStale();
      await createFamily(page, CREATED);
      await expect(headingOne(page, LABELS.writePinToGoOn)).toBeVisible();
      await expectStill(page);
      await typePin(page, PIN);
      await shownCode(page);
      await expectStill(page);
    });
  }

  test('E01-REQ-159, E01-REQ-160: offline, the band shows and the actions are disabled', async ({
    page,
  }) => {
    await atClan(page);

    await page.context().setOffline(true);

    await expectOfflineBand(page);
    await expectDisabledStyle(button(page, LABELS.createFamily));
    await expectDisabledStyle(button(page, LABELS.renameClan));
    await expectNothingDimmed(page);
  });

  for (const doubled of [false, true]) {
    const text = doubled ? 'text at 200 %' : 'text at its size';
    test(`E01-REQ-167: at 320 px with ${text}, long names wrap and nothing scrolls sideways`, async ({
      page,
    }) => {
      addFamily(LONG_FAMILY.name, LONG_FAMILY.code);
      addMembers(LONG_FAMILY.name, ['WWWWWWWW 007'], PIN);
      storeClanName(LONG_CLAN);
      await page.setViewportSize({ width: 320, height: 640 });
      if (doubled) await doubleTextSize(page);
      await signInAsClanAdmin(page);
      const fits = async () =>
        expect(await sidewaysScroll(page), 'horizontal scroll at 320 px').toBeLessThanOrEqual(0);

      await openClan(page, LONG_CLAN);
      await expectUncut(headingOne(page, LONG_CLAN));
      await fits();

      const family = await findFamily(page, LONG_FAMILY.name);
      await expectUncut(page.getByText(LONG_FAMILY.name, { exact: true }).first());
      await unfoldMembers(page, LONG_FAMILY.name);
      await findMember(page, 'WWWWWWWW 007');
      await expectUncut(page.getByText('WWWWWWWW 007', { exact: true }));
      await fits();

      await family.getByRole('button', { name: LABELS.annulCode, exact: true }).click();
      await expect(dialog(page)).toBeVisible();
      await fits();
      await dialogButton(page, LABELS.no).click();

      makeClanAdminPinStale();
      await createFamily(page, CREATED);
      await expect(headingOne(page, LABELS.writePinToGoOn)).toBeVisible();
      await fits();
      await typePin(page, PIN);
      expect(await shownCode(page)).toMatch(CODE);
      await fits();
    });
  }
});

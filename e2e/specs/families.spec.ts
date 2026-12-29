/**
 * Slice A of story 1.2: entry and «Yo». Contracts in `apps/api/test/CONTRACTS-1.2.md`; the texts
 * that EXPERIENCE.md does not give are those of the rulings of the build, in `support/labels.ts`.
 */

import { type Credentials, freshClanAdmin } from '../support/clan';
import { useOwnAddress } from '../support/client';
import {
  addFamily,
  addMembers,
  expireClanAdminSessions,
  localSql,
  makeFamilyAdmin,
  removeFamily,
} from '../support/database';
import {
  backButton,
  button,
  chooseTwice,
  codeField,
  doubleTextSize,
  eraseKey,
  heading,
  home,
  key,
  profile,
  reachPinPad,
  retryButton,
  signOut,
  typePin,
} from '../support/entry';
import {
  expectDisabledStyle,
  expectNothingDimmed,
  expectOfflineBand,
} from '../support/entry-notices';
import {
  avatarOptions,
  enter,
  expectDisplayFont,
  expectFocusSomewhere,
  expectStill,
  expectUncut,
  FAMILY,
  headingOne,
  isChosen,
  join,
  meButton,
  nameField,
  notice,
  openMe,
  pickAvatar,
  reachNewProfile,
  reachProfiles,
  scrollDown,
  scrollTop,
  shapeOf,
  sidewaysScroll,
  whoAmI,
  writeNewProfile,
} from '../support/families';
import { LABELS } from '../support/labels';
import {
  comeBackToTheApp,
  expectInSight,
  expectNumericFigures,
  expectPadDisabled,
  expectPadEnabled,
  NOBODY_YET,
  watchAnswers,
} from '../support/pin-session';
import { expect, type Page, test } from '../support/test';

const PIN = '4071';
const NEW_PIN = '6284';
const WRONG_PIN = '8305';
const PROFILES = '/api/profiles';
const RELEASE = '/api/device-pass/release';
const VERIFY = '/api/me/pin/verify';
const CHANGE = '/api/me/pin/change';
const UPDATE = '/api/me/profile';
/** Twelve characters: the widest letters, and figures. */
const WIDE_NAME = 'WWWWWWWW 007';
/** As many as fit in a Family. */
const TWELVE = Array.from({ length: 12 }, (_, index) => `Relleno ${index + 1}`);

test.skip(!!process.env.E2E_BASE_URL, 'needs the local operator secret and a local database');
test.beforeEach(({ context, baseURL }) => useOwnAddress(context, baseURL as string));

let credentials: Credentials;
test.beforeEach(async ({ request, baseURL }) => {
  credentials = await freshClanAdmin(request, baseURL as string);
  addFamily(FAMILY.name, FAMILY.code);
});
test.afterEach(() => removeFamily(FAMILY.name));

/** The requests with a body that the page sends to that path from now on. */
function posts(page: Page, path: string) {
  const sent: string[] = [];
  page.on('request', (r) => {
    if (r.method() === 'POST' && new URL(r.url()).pathname === path) sent.push(r.postData() ?? '');
  });
  return sent;
}

/** The server creates the profile; the page learns nothing, not even the cookie. */
const loseCreation = (page: Page) =>
  page.route(`**${PROFILES}`, async (route) => {
    if (route.request().method() !== 'POST') return route.continue();
    await route.fetch();
    await page.context().clearCookies({ name: '__Host-session' });
    await route.abort();
  });

const sessionCookie = async (page: Page) =>
  (await page.context().cookies()).find((c) => c.name === '__Host-session');

test.describe('«Soy nuevo»', () => {
  test('E01-REQ-47: from «Elegir perfil» to Casa as a new member of the Family', {
    tag: '@ci',
  }, async ({ page }) => {
    const watch = watchAnswers(page);
    watch.expect(...NOBODY_YET);
    await reachProfiles(page);
    const sent = posts(page, PROFILES);

    await button(page, LABELS.newProfile).click();
    await expect(headingOne(page, LABELS.newProfileTitle)).toBeVisible();
    await expectDisplayFont(headingOne(page, LABELS.newProfileTitle));
    await expectFocusSomewhere(page);
    await expect(avatarOptions(page, LABELS.chooseAvatar)).toHaveCount(8);
    await writeNewProfile(page, 'Dora');

    await expect(headingOne(page, LABELS.chooseNewPin)).toBeVisible();
    await expect(page.getByText(LABELS.weakPinHint)).toBeVisible();
    await expect(backButton(page)).toBeVisible();
    await expectFocusSomewhere(page);
    await chooseTwice(page, PIN);

    await expect(home(page)).toBeVisible();
    await expect(page.getByText('Dora', { exact: true })).toBeVisible();
    expect(await whoAmI(page)).toMatchObject({ displayName: 'Dora', role: 'member' });
    expect(sent.map((body) => JSON.parse(body))).toEqual([
      { displayName: 'Dora', avatarId: expect.stringMatching(/^avatar-[1-8]$/), pin: PIN },
    ]);
    // The steps of the entry are behind: back does not reopen them.
    await expect.poll(() => page.evaluate(() => history.state?.depth ?? 0)).toBe(0);
    expect(watch.errors).toEqual([]);
  });

  test('E01-REQ-47: «Atrás» and the browser go back one step', async ({ page }) => {
    await reachNewProfile(page);
    await writeNewProfile(page, 'Dora');
    await expect(headingOne(page, LABELS.chooseNewPin)).toBeVisible();

    await backButton(page).click();
    await expect(headingOne(page, LABELS.newProfileTitle)).toBeVisible();
    await page.goBack();
    await expect(heading(page, LABELS.chooseProfile)).toBeVisible();
    await page.goForward();
    await expect(headingOne(page, LABELS.newProfileTitle)).toBeVisible();
    expect(await page.evaluate(() => JSON.stringify(history.state))).not.toContain('Dora');
  });

  test('E01-REQ-49: a name that is not valid says so and creates nothing', async ({ page }) => {
    await reachNewProfile(page);
    const sent = posts(page, PROFILES);

    for (const name of ['', 'Ana_B', 'Ana 🐣']) {
      await writeNewProfile(page, name);
      // No document says whether the name is refused at «Seguir» or after the PIN.
      const message = notice(page, LABELS.invalidName);
      await expect(message.or(headingOne(page, LABELS.chooseNewPin))).toBeVisible();
      if (!(await message.isVisible())) await chooseTwice(page, PIN);
      await expect(message, `the name «${name}»`).toBeVisible();
      await expect(home(page)).toHaveCount(0);
      await page.reload();
      await button(page, LABELS.newProfile).click();
    }

    expect(sent.filter((body) => !body.includes('Ana'))).toEqual([]);
    expect(await sessionCookie(page)).toBeUndefined();
  });

  test('E01-REQ-50: a name of the Family says «Ese nombre ya está»', async ({ page }) => {
    addMembers(FAMILY.name, ['Elsa'], PIN);
    const watch = watchAnswers(page);
    watch.expect(...NOBODY_YET);
    await reachNewProfile(page);
    watch.expect(`409 ${PROFILES}`);

    await writeNewProfile(page, 'elsa');
    await chooseTwice(page, PIN);

    await expect(notice(page, LABELS.nameTaken)).toBeVisible();
    await expect(page.getByText(LABELS.maybeJoined)).toHaveCount(0);
    await expect(home(page)).toHaveCount(0);
    expect(watch.errors).toEqual([]);
  });

  test('E01-REQ-51: a full Family says «La familia está completa»', async ({ page }) => {
    addMembers(FAMILY.name, TWELVE, PIN);
    const watch = watchAnswers(page);
    watch.expect(...NOBODY_YET);
    await reachNewProfile(page);
    watch.expect(`409 ${PROFILES}`);

    await writeNewProfile(page, 'Dora');
    await chooseTwice(page, PIN);

    await expect(notice(page, LABELS.familyFull)).toBeVisible();
    await expect(home(page)).toHaveCount(0);
    expect(watch.errors).toEqual([]);
  });

  test('E01-REQ-47: a weak PIN is refused at the first writing, with the hint; two different PINs save nothing', async ({
    page,
  }) => {
    await reachNewProfile(page);
    await writeNewProfile(page, 'Dora');
    await expect(headingOne(page, LABELS.chooseNewPin)).toBeVisible();
    const sent = posts(page, PROFILES);

    await typePin(page, '1234');

    await expect(page.getByText(LABELS.weakPin)).toBeVisible();
    await expect(page.getByText(LABELS.weakPinHint)).toBeVisible();
    await expect(page.getByText(LABELS.repeatPin, { exact: true })).toHaveCount(0);
    await expect(page.getByText(LABELS.pinProgress(0))).toBeAttached();
    await expectPadEnabled(page);

    await typePin(page, PIN);
    await typePin(page, NEW_PIN);
    await expect(page.getByText(LABELS.pinsDiffer)).toBeVisible();
    expect(sent).toEqual([]);
  });

  test('E01-REQ-47: a creation that never arrived offers «Reintentar», and it then works', async ({
    page,
  }) => {
    await reachNewProfile(page);
    await writeNewProfile(page, 'Dora');
    await page.route(`**${PROFILES}`, (route) =>
      route.request().method() === 'POST' ? route.abort() : route.continue(),
    );
    await chooseTwice(page, PIN);
    await expect(page.getByText(LABELS.actionFailed)).toBeVisible();

    await page.unroute(`**${PROFILES}`);
    await retryButton(page).click();

    await expect(home(page)).toBeVisible();
  });

  test('E01-REQ-50: after a lost answer, the retry says «Puede que ya estés» and leads to the reloaded list', async ({
    page,
  }) => {
    await reachNewProfile(page);
    await writeNewProfile(page, 'Dora');
    await loseCreation(page);
    await chooseTwice(page, PIN);
    await expect(page.getByText(LABELS.actionFailed)).toBeVisible();

    await page.unroute(`**${PROFILES}`);
    await retryButton(page).click();

    await expect(page.getByText(LABELS.maybeJoined)).toBeVisible();
    await expect(notice(page, LABELS.nameTaken)).toHaveCount(0);
    await button(page, LABELS.chooseProfile).click();
    await expect(heading(page, LABELS.chooseProfile)).toBeVisible();
    await enter(page, 'Dora', PIN);
  });

  test('E01-REQ-51: a Family that the lost request filled also says «Puede que ya estés» on the retry', async ({
    page,
  }) => {
    addMembers(FAMILY.name, TWELVE.slice(1), PIN);
    await reachNewProfile(page);
    await writeNewProfile(page, 'Dora');
    await loseCreation(page);
    await chooseTwice(page, PIN);
    await expect(page.getByText(LABELS.actionFailed)).toBeVisible();

    await page.unroute(`**${PROFILES}`);
    const answered = page.waitForResponse(`**${PROFILES}`);
    await retryButton(page).click();

    expect((await (await answered).json()).error.code).toBe('family_full');
    await expect(page.getByText(LABELS.maybeJoined)).toBeVisible();
    await expect(notice(page, LABELS.familyFull)).toHaveCount(0);
    await button(page, LABELS.chooseProfile).click();
    await enter(page, 'Dora', PIN);
  });

  test('E01-REQ-47: opens with the first of eight avatars, each with its name', async ({
    page,
  }) => {
    await reachNewProfile(page);
    const options = avatarOptions(page, LABELS.chooseAvatar);

    for (let index = 0; index < 8; index += 1) {
      await expect(options.nth(index)).toHaveAccessibleName(LABELS.avatar(index + 1));
      expect(await isChosen(options.nth(index)), `avatar ${index + 1}`).toBe(index === 0);
    }
  });

  test('E01-REQ-159, E01-REQ-160: offline on the new screens, with the pad disabled', async ({
    page,
  }) => {
    await reachNewProfile(page);
    await page.context().setOffline(true);
    await expectOfflineBand(page);
    await expectNothingDimmed(page);
    await page.context().setOffline(false);

    await writeNewProfile(page, 'Dora');
    await expect(headingOne(page, LABELS.chooseNewPin)).toBeVisible();
    await page.context().setOffline(true);
    await expectOfflineBand(page);
    await expectPadDisabled(page);
    await expectNothingDimmed(page);
  });

  test('state of the chosen avatar is told by more than colour', async ({ page }) => {
    await reachNewProfile(page);
    const option = avatarOptions(page, LABELS.chooseAvatar).nth(4);
    await pickAvatar(page, LABELS.chooseAvatar, 1);
    expect(await isChosen(option)).toBe(false);
    const before = await shapeOf(option);

    await pickAvatar(page, LABELS.chooseAvatar, 4);

    expect(await isChosen(option)).toBe(true);
    expect(await shapeOf(option), 'E01-REQ-47: more than its colour changes').not.toBe(before);
  });
});

test.describe('«Otra familia»', () => {
  test('E01-REQ-57, E01-REQ-149: asks, and «No» changes nothing', async ({ page }) => {
    await reachProfiles(page);
    const sent = posts(page, RELEASE);

    await button(page, LABELS.otherFamily).click();
    await expect(page.getByText(LABELS.otherFamilyQuestion)).toBeVisible();
    await expect(button(page, LABELS.yes)).toBeVisible();
    await expectFocusSomewhere(page);
    await button(page, LABELS.no).click();

    await expect(page.getByText(LABELS.otherFamilyQuestion)).toHaveCount(0);
    await expect(heading(page, LABELS.chooseProfile)).toBeVisible();
    await expect(button(page, LABELS.otherFamily)).toBeFocused();
    expect(sent).toEqual([]);
  });

  test('E01-REQ-57: the back of the browser closes the question first, also on the first screen of the page', async ({
    page,
  }) => {
    await reachProfiles(page);
    // Now «Elegir perfil» is the first screen: another back leaves the page.
    await page.reload();
    await expect(heading(page, LABELS.chooseProfile)).toBeVisible();
    const question = page.getByText(LABELS.otherFamilyQuestion);
    const left = () => page.evaluate(() => history.state?.depth ?? 0);

    await button(page, LABELS.otherFamily).click();
    await expect(question).toBeVisible();
    await page.evaluate(() => history.back());
    await expect(question).toHaveCount(0);
    await expect(heading(page, LABELS.chooseProfile)).toBeVisible();
    await expect(button(page, LABELS.otherFamily)).toBeFocused();

    // Closed in any other way, the question leaves nothing behind for back to undo.
    await button(page, LABELS.otherFamily).click();
    await button(page, LABELS.no).click();
    await expect(question).toHaveCount(0);
    await expect.poll(left).toBe(0);
    await page.evaluate(() => history.forward());
    await expect(question).toHaveCount(0);
    await expect.poll(left).toBe(0);
  });

  test('E01-REQ-57, E01-REQ-149, E01-REQ-150: «Sí» returns to the code screen and the list is gone', {
    tag: '@ci',
  }, async ({ page }) => {
    addMembers(FAMILY.name, ['Elsa'], PIN);
    const watch = watchAnswers(page);
    watch.expect(...NOBODY_YET);
    await reachProfiles(page);
    const sent = posts(page, RELEASE);

    await button(page, LABELS.otherFamily).click();
    await button(page, LABELS.yes).click();

    await expect(codeField(page)).toBeVisible();
    expect(sent).toHaveLength(1);
    expect(await sessionCookie(page)).toBeUndefined();
    await expect(profile(page, 'Elsa')).toHaveCount(0);
    expect(watch.errors).toEqual([]);

    await page.reload();
    await expect(codeField(page)).toBeVisible();
    await page.goBack();
    await page.waitForTimeout(500);
    await expect(profile(page, 'Elsa')).toHaveCount(0);
  });
});

test.describe('a second person on the same device', () => {
  test('E01-REQ-56: joins after the first one leaves, and the first session is no longer open', {
    tag: '@ci',
  }, async ({ page, playwright, baseURL }) => {
    await reachProfiles(page);
    await join(page, 'Dora', PIN);
    const first = await sessionCookie(page);

    await signOut(page);
    await expect(heading(page, LABELS.chooseProfile)).toBeVisible();
    await join(page, 'Elsa', NEW_PIN);

    expect(await whoAmI(page)).toMatchObject({ displayName: 'Elsa' });
    const stale = await playwright.request.newContext({
      baseURL: baseURL as string,
      extraHTTPHeaders: { cookie: `__Host-session=${first?.value}` },
    });
    expect((await stale.get('/api/me')).status()).toBe(401);
    await stale.dispose();
    await signOut(page);
    await expect(profile(page, 'Dora')).toBeVisible();
    await expect(profile(page, 'Elsa')).toBeVisible();
  });
});

test.describe('«Yo»', () => {
  /** On «Yo» as Dora, a member of the Family of these tests. */
  async function onMe(page: Page) {
    await reachProfiles(page);
    await join(page, 'Dora', PIN);
    await openMe(page);
  }

  test('E01-REQ-58: the header button of Casa opens it, without «Administrar el clan» for a member', async ({
    page,
  }) => {
    await reachProfiles(page);
    await join(page, 'Dora', PIN);
    await expect(button(page, LABELS.signOut)).toHaveCount(0);

    await openMe(page);

    await expectDisplayFont(headingOne(page, LABELS.me));
    await expectFocusSomewhere(page);
    await expect(nameField(page)).toHaveValue('Dora');
    await expect(avatarOptions(page, LABELS.myAvatar)).toHaveCount(8);
    for (const name of [LABELS.save, LABELS.changePin, LABELS.signOut]) {
      await expect(button(page, name)).toBeVisible();
    }
    await expect(button(page, LABELS.administerClan)).toHaveCount(0);
    await backButton(page).click();
    await expect(home(page)).toBeVisible();
  });

  test('E01-REQ-58: a new name and avatar are on Casa, in the list and after going through history', {
    tag: '@ci',
  }, async ({ page }) => {
    await onMe(page);
    const before = await whoAmI(page);
    const other = before.avatarId === 'avatar-6' ? 6 : 5;

    await nameField(page).fill('Dorotea');
    await pickAvatar(page, LABELS.myAvatar, other);
    await button(page, LABELS.save).click();

    await expect(notice(page, LABELS.saved)).toBeVisible();
    const after = await whoAmI(page);
    expect(after.displayName).toBe('Dorotea');
    expect(after.avatarId).not.toBe(before.avatarId);
    await page.goBack();
    await expect(home(page)).toBeVisible();
    await expect(page.getByText('Dorotea', { exact: true })).toBeVisible();
    await page.goForward();
    await expect(nameField(page)).toHaveValue('Dorotea');
    expect(await isChosen(avatarOptions(page, LABELS.myAvatar).nth(other))).toBe(true);
    await button(page, LABELS.signOut).click();
    await expect(profile(page, 'Dorotea')).toBeVisible();
    await expect(page.getByText('Dora', { exact: true })).toHaveCount(0);
  });

  test('E01-REQ-49, E01-REQ-50: a name of the Family or a name that is not valid is not saved', async ({
    page,
  }) => {
    addMembers(FAMILY.name, ['Elsa'], PIN);
    const watch = watchAnswers(page);
    watch.expect(...NOBODY_YET);
    await onMe(page);
    watch.expect(`409 ${UPDATE}`, `422 ${UPDATE}`);

    await nameField(page).fill('ELSA');
    await button(page, LABELS.save).click();
    await expect(notice(page, LABELS.nameTaken)).toBeVisible();

    await nameField(page).fill('Ana_B');
    await button(page, LABELS.save).click();
    await expect(notice(page, LABELS.invalidName)).toBeVisible();

    await expect(notice(page, LABELS.saved)).toHaveCount(0);
    expect(await whoAmI(page)).toMatchObject({ displayName: 'Dora' });
    expect(watch.errors).toEqual([]);
  });

  test('E01-REQ-59: «Cambiar PIN» refuses a wrong current PIN and a weak new one, then saves and signs in with it', {
    tag: '@ci',
  }, async ({ page }) => {
    const watch = watchAnswers(page);
    watch.expect(...NOBODY_YET);
    await onMe(page);
    const sent = posts(page, CHANGE);

    await button(page, LABELS.changePin).click();
    await expect(headingOne(page, LABELS.writePin)).toBeVisible();
    await expectFocusSomewhere(page);
    watch.expect(`401 ${VERIFY}`);
    await typePin(page, WRONG_PIN);
    await expect(notice(page, LABELS.wrongPin)).toBeVisible();
    await expect(page.getByText(/Te queda(n)? \d intento/)).toHaveCount(0);
    await expect(headingOne(page, LABELS.writePin)).toBeVisible();

    await typePin(page, PIN);
    await expect(headingOne(page, LABELS.chooseNewPin)).toBeVisible();
    await expect(page.getByText(LABELS.weakPinHint)).toBeVisible();
    await typePin(page, '1111');
    await expect(page.getByText(LABELS.weakPin)).toBeVisible();
    await expect(page.getByText(LABELS.repeatPin, { exact: true })).toHaveCount(0);
    await expect(headingOne(page, LABELS.chooseNewPin)).toBeVisible();
    expect(sent).toEqual([]);

    await chooseTwice(page, NEW_PIN);
    await expect(notice(page, LABELS.pinChanged)).toBeVisible();
    await expect(headingOne(page, LABELS.me)).toBeVisible();
    expect(sent.map((body) => JSON.parse(body))).toEqual([{ currentPin: PIN, newPin: NEW_PIN }]);
    expect(watch.errors).toEqual([]);

    await button(page, LABELS.signOut).click();
    await enter(page, 'Dora', NEW_PIN);
  });

  test('E01-REQ-59: the two writings of the new PIN must be the same', async ({ page }) => {
    await onMe(page);
    const sent = posts(page, CHANGE);
    await button(page, LABELS.changePin).click();
    await typePin(page, PIN);
    await expect(headingOne(page, LABELS.chooseNewPin)).toBeVisible();

    await typePin(page, NEW_PIN);
    await typePin(page, WRONG_PIN);

    await expect(page.getByText(LABELS.pinsDiffer)).toBeVisible();
    expect(sent).toEqual([]);
  });

  test('E01-REQ-60: the fifth wrong PIN closes the session, without the expired line', {
    tag: '@ci',
  }, async ({ page }) => {
    await onMe(page);
    await button(page, LABELS.changePin).click();
    await expect(eraseKey(page)).toBeVisible();

    for (let failure = 1; failure <= 5; failure += 1) {
      const answered = page.waitForResponse(`**${VERIFY}`);
      await typePin(page, WRONG_PIN);
      await answered;
    }

    await expect(headingOne(page, LABELS.writePin)).toBeVisible();
    await expect(page.getByText('Dora', { exact: true })).toBeVisible();
    await expect.poll(async () => (await page.request.get('/api/me')).status()).toBe(401);
    // Longer than the line of an expired session takes to come.
    await page.waitForTimeout(500);
    await expect(page.getByText(LABELS.expiredSession)).toHaveCount(0);
    await typePin(page, PIN);
    // «Corrections after slice A» of the rulings: to «Yo», not to the pad of «Cambiar PIN».
    await expect(headingOne(page, LABELS.me)).toBeVisible();
    expect(await whoAmI(page)).toMatchObject({ displayName: 'Dora' });
  });

  test('E01-REQ-36: a session that expires on «Yo» returns there after the PIN', async ({
    page,
  }) => {
    await page.clock.install();
    await reachPinPad(page, credentials);
    await typePin(page, credentials.temporaryPin);
    await chooseTwice(page, PIN);
    await openMe(page);
    expireClanAdminSessions();

    await comeBackToTheApp(page);
    await expect(page.getByText(LABELS.expiredSession)).toBeVisible();
    await typePin(page, PIN);

    await expect(headingOne(page, LABELS.me)).toBeVisible();
  });

  test('E01-REQ-36, E01-REQ-59: a session that expires on «Cambiar PIN» returns to «Yo», not to its pad', async ({
    page,
  }) => {
    await page.clock.install();
    await reachPinPad(page, credentials);
    await typePin(page, credentials.temporaryPin);
    await chooseTwice(page, PIN);
    await openMe(page);
    await button(page, LABELS.changePin).click();
    await expect(eraseKey(page)).toBeVisible();
    expireClanAdminSessions();

    await comeBackToTheApp(page);
    await expect(page.getByText(LABELS.expiredSession)).toBeVisible();
    await typePin(page, PIN);

    await expect(headingOne(page, LABELS.me)).toBeVisible();
  });

  test('E01-REQ-56, E01-REQ-58: a tab that comes back into view shows the profile that another tab entered with', async ({
    page,
  }) => {
    await onMe(page);
    const other = await page.context().newPage();
    await other.goto('/');
    await expect(home(other)).toBeVisible();
    // Without connection it cannot follow the other tab at once: it does when somebody comes back.
    await page.route('**/api/me', (route) => route.abort());
    await signOut(other);
    await join(other, 'Elsa', NEW_PIN);
    await expect(nameField(page), 'the first tab still shows the other person').toHaveValue('Dora');

    await page.unroute('**/api/me');
    await comeBackToTheApp(page);

    await expect(page.getByText('Elsa', { exact: true })).toBeVisible();
    await expect(home(page)).toBeVisible();
    await openMe(page);
    await expect(nameField(page)).toHaveValue('Elsa');
  });

  test('E01-REQ-59: forward does not reopen the choice of a PIN with the current one still in memory', {
    tag: '@ci',
  }, async ({ page }) => {
    addMembers(FAMILY.name, ['Gala'], PIN);
    const changes = posts(page, CHANGE);
    await reachProfiles(page);
    await enter(page, 'Gala', PIN);
    await openMe(page);
    await button(page, LABELS.changePin).click();
    await typePin(page, PIN);
    await expect(heading(page, LABELS.chooseNewPin)).toBeVisible();

    for (const screen of [LABELS.writePin, LABELS.me, LABELS.home]) {
      await page.evaluate(() => history.back());
      await expect(headingOne(page, screen)).toBeVisible();
    }
    for (const screen of [LABELS.me, LABELS.writePin, LABELS.writePin]) {
      await page.evaluate(() => history.forward());
      await expect(headingOne(page, screen)).toBeVisible();
      // A move that is refused is undone a moment later.
      await page.waitForTimeout(200);
      await expect(heading(page, LABELS.chooseNewPin)).toHaveCount(0);
    }
    expect(changes).toEqual([]);

    // The current PIN is asked for again, and then the way is open.
    await typePin(page, PIN);
    await chooseTwice(page, NEW_PIN);
    await expect(notice(page, LABELS.pinChanged)).toBeVisible();
  });

  test('E01-REQ-56, E01-REQ-58: a save answered late changes nothing for whoever entered since', async ({
    page,
  }) => {
    addMembers(FAMILY.name, ['Gala', 'Hugo'], PIN);
    let release = () => {};
    const released = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route(`**${UPDATE}`, async (route) => {
      const response = await route.fetch();
      await released;
      await route.fulfill({ response });
    });
    await reachProfiles(page);
    await enter(page, 'Gala', PIN);
    await openMe(page);
    await nameField(page).fill('Galatea');
    await button(page, LABELS.save).click();
    await page.goBack();
    await expect(home(page)).toBeVisible();
    await signOut(page);
    await enter(page, 'Hugo', PIN);

    const answered = page.waitForResponse(`**${UPDATE}`);
    release();
    await answered;
    await page.waitForTimeout(200);

    await expect(page.getByText('Hugo', { exact: true })).toBeVisible();
    await expect(page.getByText('Galatea')).toHaveCount(0);
  });

  test('E01-REQ-56, E01-REQ-58: a window left on «Yo» does not keep the form of a profile that left in another one', async ({
    page,
  }) => {
    addMembers(FAMILY.name, ['Gala', 'Hugo'], PIN);
    await reachProfiles(page);
    await enter(page, 'Gala', PIN);
    await openMe(page);
    const saves = posts(page, UPDATE);

    // Side by side: neither window is ever hidden, and the first one receives no event of its own.
    const other = await page.context().newPage();
    await other.goto('/');
    await expect(home(other)).toBeVisible();
    await signOut(other);
    await enter(other, 'Hugo', PIN);

    await expect(home(page)).toBeVisible();
    await expect(page.getByText('Hugo', { exact: true })).toBeVisible();
    expect(saves).toEqual([]);
  });

  test('E01-REQ-36: a window that gets the focus checks its session', async ({ page }) => {
    addMembers(FAMILY.name, ['Gala'], PIN);
    await reachProfiles(page);
    await enter(page, 'Gala', PIN);
    await openMe(page);
    localSql(
      "DELETE FROM sessions WHERE member_id IN (SELECT id FROM members WHERE display_name = 'Gala')",
    );

    await page.evaluate(() => window.dispatchEvent(new Event('focus')));

    await expect(headingOne(page, LABELS.writePin)).toBeVisible();
  });

  test('E01-REQ-57: «Salir» closes the session and goes to «Elegir perfil»', {
    tag: '@ci',
  }, async ({ page }) => {
    await onMe(page);

    await button(page, LABELS.signOut).click();

    await expect(heading(page, LABELS.chooseProfile)).toBeVisible();
    expect(await sessionCookie(page)).toBeUndefined();
  });

  test('E01-REQ-58: the clan admin sees «Administrar el clan», a family admin does not', async ({
    page,
  }) => {
    await onMe(page);
    makeFamilyAdmin('Dora');
    await page.reload();
    await enterIfAsked(page);
    await openMe(page);
    expect(await whoAmI(page)).toMatchObject({ role: 'family_admin' });
    await expect(button(page, LABELS.administerClan)).toHaveCount(0);

    await page.context().clearCookies();
    await reachPinPad(page, credentials);
    await typePin(page, credentials.temporaryPin);
    await chooseTwice(page, PIN);
    await openMe(page);
    await expect(button(page, LABELS.administerClan)).toBeVisible();
  });

  /** A reload on a session keeps it: Casa, unless the role change asked for the PIN. */
  async function enterIfAsked(page: Page) {
    await expect(home(page).or(headingOne(page, LABELS.me))).toBeVisible();
    if (!(await home(page).isVisible())) await backButton(page).click();
  }

  test('E01-REQ-61, E01-REQ-104: «Menos movimiento» stays on the device, survives a reload and stops everything', async ({
    page,
  }) => {
    await onMe(page);
    const sent: string[] = [];
    page.on('request', (r) => {
      if (r.method() === 'POST') sent.push(r.url());
    });
    const toggle = page
      .getByRole('switch', { name: LABELS.lessMotion })
      .or(page.getByRole('checkbox', { name: LABELS.lessMotion }));
    await expect(toggle).not.toBeChecked();
    const off = await shapeOf(toggle);

    await toggle.focus();
    await page.keyboard.press('Space');

    await expect(toggle).toBeChecked();
    expect((await shapeOf(toggle)) + (await toggle.isChecked()), 'state').not.toBe(off + false);
    expect(await page.evaluate(() => localStorage.getItem('less-motion'))).toBe('true');
    await expectStill(page);
    expect(sent).toEqual([]);

    await page.reload();
    await expect(home(page).or(headingOne(page, LABELS.me))).toBeVisible();
    await expectStill(page);
    if (await home(page).isVisible()) await openMe(page);
    await expect(toggle).toBeChecked();
    await expectStill(page);
    await button(page, LABELS.changePin).click();
    await expect(eraseKey(page)).toBeVisible();
    await expectStill(page);
  });

  test('E01-REQ-104: the loading screen is still with «Menos movimiento»', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('less-motion', 'true'));
    await page.route('**/api/**', () => {});
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(page.getByText(LABELS.loading)).toBeVisible();

    await expectStill(page);
  });

  test('E01-REQ-104: the screens are still with prefers-reduced-motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await onMe(page);
    await expectStill(page);
    await button(page, LABELS.changePin).click();
    await expect(eraseKey(page)).toBeVisible();
    await expectStill(page);
  });

  test('E01-REQ-159, E01-REQ-160: offline on «Yo» and on the steps of «Cambiar PIN»', async ({
    page,
  }) => {
    await onMe(page);
    await page.context().setOffline(true);
    await expectOfflineBand(page);
    for (const name of [LABELS.save, LABELS.signOut]) {
      await expectDisabledStyle(button(page, name));
    }
    await expectNothingDimmed(page);
    await page.context().setOffline(false);

    await button(page, LABELS.changePin).click();
    await expect(eraseKey(page)).toBeVisible();
    await page.context().setOffline(true);
    await expectOfflineBand(page);
    await expectPadDisabled(page);
    await expectNothingDimmed(page);
  });
});

for (const width of [320, 360]) {
  test.describe(`at ${width} px with a default font size of 32 px`, () => {
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width, height: width === 320 ? 640 : 740 });
      await doubleTextSize(page);
    });

    /** Each screen opens at its top, with its heading in view and nothing sideways. */
    async function expectOpened(page: Page, name: string) {
      await expect(headingOne(page, name)).toBeInViewport();
      await expect.poll(() => scrollTop(page)).toBe(0);
      expect(await sidewaysScroll(page), 'horizontal scroll at this width').toBeLessThanOrEqual(0);
    }

    async function expectMessage(page: Page, text: string) {
      await expectInSight(notice(page, text));
    }

    test('E01-REQ-47, 49, 50: «Soy nuevo» opens at its top and its messages are in view', {
      tag: '@desktop',
    }, async ({ page }) => {
      addMembers(FAMILY.name, ['Elsa'], PIN);
      await reachProfiles(page);
      await scrollDown(page);
      await button(page, LABELS.newProfile).click();
      await expectOpened(page, LABELS.newProfileTitle);

      await writeNewProfile(page, 'Ana_B');
      const invalid = notice(page, LABELS.invalidName);
      await expect(invalid.or(headingOne(page, LABELS.chooseNewPin))).toBeVisible();
      if (!(await invalid.isVisible())) await chooseTwice(page, PIN);
      await expectMessage(page, LABELS.invalidName);
      await page.reload();

      await button(page, LABELS.newProfile).click();
      await writeNewProfile(page, 'Elsa');
      await expectOpened(page, LABELS.chooseNewPin);
      const keys = () => Promise.all(['1', '0'].map((name) => key(page, name).boundingBox()));
      const before = await keys();
      await typePin(page, '1234');
      await expectMessage(page, LABELS.weakPin);
      expect(await keys(), 'the pad stays at the bottom').toEqual(before);
      await expect(key(page, '0')).toBeInViewport({ ratio: 1 });
      await chooseTwice(page, PIN);
      await expectMessage(page, LABELS.nameTaken);
    });

    test('E01-REQ-51: the full Family message is in view', async ({ page }) => {
      addMembers(FAMILY.name, TWELVE, PIN);
      await reachNewProfile(page);
      await writeNewProfile(page, 'Dora');
      await chooseTwice(page, PIN);

      await expectMessage(page, LABELS.familyFull);
    });

    test('E01-REQ-50: the lost-answer message is in view', async ({ page }) => {
      await reachNewProfile(page);
      await writeNewProfile(page, 'Dora');
      await loseCreation(page);
      await chooseTwice(page, PIN);
      await expect(page.getByText(LABELS.actionFailed)).toBeVisible();
      await page.unroute(`**${PROFILES}`);
      await retryButton(page).click();

      await expectMessage(page, LABELS.maybeJoined);
    });

    test('E01-REQ-58, E01-REQ-59: a long name is never cut, and «Yo» and «Cambiar PIN» open at their top with their messages in view', {
      tag: '@desktop',
    }, async ({ page }) => {
      await reachProfiles(page);
      await join(page, WIDE_NAME, PIN);
      const name = page.getByText(WIDE_NAME, { exact: true });
      await expectDisplayFontOfName(page, WIDE_NAME);

      await scrollDown(page);
      await openMe(page);
      await expectOpened(page, LABELS.me);
      await expectNumericFigures(page);
      await button(page, LABELS.save).click();
      await expectMessage(page, LABELS.saved);

      await button(page, LABELS.changePin).click();
      await expectOpened(page, LABELS.writePin);
      await typePin(page, WRONG_PIN);
      await expectMessage(page, LABELS.wrongPin);
      await expectNumericFigures(page);
      await typePin(page, PIN);
      await expectOpened(page, LABELS.chooseNewPin);
      await typePin(page, '1234');
      await expectMessage(page, LABELS.weakPin);
      await chooseTwice(page, NEW_PIN);
      await expectMessage(page, LABELS.pinChanged);

      await button(page, LABELS.signOut).click();
      await expect(heading(page, LABELS.chooseProfile)).toBeVisible();
      await expectUncut(name);
      await profile(page, WIDE_NAME).click();
      await expectUncut(name);
      await expectNumericFigures(page);
    });

    async function expectDisplayFontOfName(page: Page, text: string) {
      const name = page.getByText(text, { exact: true });
      await expectUncut(name);
      // The figures of a name are in the numeric font (DESIGN.md), the rest in the display font.
      await expect(name).toHaveCSS('font-family', /^"Caromagotchi Digits", "Jersey 20"/);
      await expect(meButton(page)).toBeVisible();
    }
  });
}

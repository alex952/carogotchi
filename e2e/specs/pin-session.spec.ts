import { type Credentials, freshClanAdmin } from '../support/clan';
import { useOwnAddress } from '../support/client';
import {
  addBlockedProfiles,
  BLOCKED,
  clanAdminFailures,
  endClanAdminWait,
  expireClanAdminSessions,
  makeClanAdminWait,
  removeBlockedProfiles,
} from '../support/database';
import {
  backButton,
  chooseTwice,
  codeField,
  DIGITS,
  doubleTextSize,
  enterButton,
  eraseKey,
  heading,
  home,
  key,
  pinOtherThan,
  profile,
  reachPinPad,
  redeemCode,
  retryButton,
  typePin,
} from '../support/entry';
import { expectAbove, expectNothingDimmed, expectOfflineBand } from '../support/entry-notices';
import { LABELS } from '../support/labels';
import {
  answerPinLocked,
  attemptPin,
  CASA_CLOSED,
  comeBackToTheApp,
  expectIcon,
  expectInView,
  expectLabelInsideKey,
  expectLegibleFigures,
  expectNoSidewaysScroll,
  expectPadDisabled,
  expectPadEnabled,
  expectPadState,
  fromTheEdge,
  loseAnswers,
  message,
  NOBODY_YET,
  pinLocked,
  RATE_LIMITED,
  watchAnswers,
} from '../support/pin-session';
import { expect, type Page, type Route, test } from '../support/test';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const LOGIN = '/api/session/login';
const CHOOSE = '/api/me/pin/choose';
const INVALID_CODE = 'ZZZZZ-ZZZZZ';

type Fulfilment = Parameters<Route['fulfill']>[0];

test.skip(!!process.env.E2E_BASE_URL, 'needs the local operator secret and a local database');
test.beforeEach(({ context, baseURL }) => useOwnAddress(context, baseURL as string));

let credentials: Credentials;
test.beforeEach(async ({ request, baseURL }) => {
  credentials = await freshClanAdmin(request, baseURL as string);
});

const wrongPin = () => pinOtherThan(credentials.temporaryPin);
const waitMessage = (page: Page, time: string) => message(page, LABELS.waitFor(time));

test.describe('the wait after failures', () => {
  test('E01-REQ-28, E01-REQ-86, E01-REQ-97: wrong PINs up to the first wait, and after it the right one enters', {
    tag: '@ci',
  }, async ({ page }) => {
    const watch = watchAnswers(page);
    await page.clock.install();
    watch.expect(...NOBODY_YET);
    await reachPinPad(page, credentials);

    watch.expect(`401 ${LOGIN}`);
    for (let failure = 1; failure <= 4; failure += 1) {
      await attemptPin(page, wrongPin());
      await expect(message(page, LABELS.wrongPin)).toBeVisible();
      await expect(page.getByText(LABELS.pinProgress(0))).toBeAttached();
      await expectPadEnabled(page);
    }
    await expectIcon(page, LABELS.wrongPin, LABELS.wrongPinIcon);
    await expectPadState(page);

    watch.expect(`423 ${LOGIN}`);
    await attemptPin(page, wrongPin());
    await expect(waitMessage(page, '15 minutos')).toBeVisible();
    await expect(message(page, LABELS.wrongPin)).toHaveCount(0);
    await expectPadDisabled(page);
    await expectPadState(page);

    // Nothing is sent from a disabled pad, and nothing counts down.
    let sent = 0;
    page.on('request', (r) => {
      if (r.url().endsWith(LOGIN)) sent += 1;
    });
    await page.keyboard.type(credentials.temporaryPin);
    await page.clock.fastForward(14 * MINUTE);
    await expectPadDisabled(page);
    await expect(waitMessage(page, '15 minutos')).toBeVisible();
    expect(sent).toBe(0);

    await page.clock.fastForward(MINUTE + 1000);
    await expectPadEnabled(page);
    await expectPadState(page);

    watch.expect();
    endClanAdminWait();
    await typePin(page, credentials.temporaryPin);
    await expect(heading(page, LABELS.chooseNewPin)).toBeVisible();
    expect(watch.errors).toEqual([]);
  });

  test('E01-REQ-129, E01-REQ-97: the pad opens as usual and the time comes from the answer to an attempt', async ({
    page,
  }) => {
    const watch = watchAnswers(page);
    watch.expect(...NOBODY_YET);
    await page.goto('/');
    await redeemCode(page, credentials.familyCode);
    await expect(profile(page, credentials.adminName)).toBeVisible();
    makeClanAdminWait(7, 13 * MINUTE + 30_000);

    const asked: string[] = [];
    page.on('request', (r) => {
      const { pathname } = new URL(r.url());
      if (pathname.startsWith('/api/')) asked.push(pathname);
    });
    await profile(page, credentials.adminName).click();
    await expectPadEnabled(page);
    await expect(message(page, /Prueba en/)).toHaveCount(0);
    expect(asked.filter((p) => !['/api/profiles', '/api/me'].includes(p))).toEqual([]);

    watch.expect(`423 ${LOGIN}`);
    await attemptPin(page, credentials.temporaryPin);
    await expect(waitMessage(page, '14 minutos')).toBeVisible();
    await expectPadDisabled(page);
    await expectPadState(page);

    // Leaving and opening it again shows the usual pad.
    watch.expect('401 /api/me');
    await page.getByRole('button', { name: LABELS.back }).click();
    await profile(page, credentials.adminName).click();
    await expectPadEnabled(page);
    await expect(message(page, /Prueba en/)).toHaveCount(0);

    makeClanAdminWait(10, 22 * HOUR + 30 * MINUTE);
    watch.expect(`423 ${LOGIN}`);
    await attemptPin(page, credentials.temporaryPin);
    await expect(waitMessage(page, '23 horas')).toBeVisible();
    await expectPadDisabled(page);
    await expectPadState(page);
    expect(watch.errors).toEqual([]);
  });

  test('E01-REQ-97: the time left is rounded up, and the pad works again once it has passed', {
    tag: '@desktop',
  }, async ({ page }) => {
    const watch = watchAnswers(page);
    await page.clock.install();
    watch.expect(...NOBODY_YET);
    await reachPinPad(page, credentials);
    watch.expect(`423 ${LOGIN}`);

    for (const [seconds, time] of [
      [1, 'menos de un minuto'],
      [59, 'menos de un minuto'],
      [60, '1 minuto'],
      [61, '2 minutos'],
      [840, '14 minutos'],
      [900, '15 minutos'],
      [3599, '60 minutos'],
      [3600, '60 minutos'],
      [3601, '2 horas'],
      [82_800, '23 horas'],
      [86_400, '24 horas'],
    ] as const) {
      await answerPinLocked(page, seconds);
      await attemptPin(page, credentials.temporaryPin);
      await expect(waitMessage(page, time), `${seconds} s`).toBeVisible();
      await expectPadDisabled(page);
      await expectLegibleFigures(page);
      await expectNoSidewaysScroll(page);

      await page.clock.fastForward(seconds * 1000 + 1000);
      await expectPadEnabled(page);
      await page.unroute('**/api/session/login');
    }
    expect(watch.errors).toEqual([]);
  });
});

test.describe('blocked until the PIN is reset', () => {
  test.beforeEach(() => addBlockedProfiles());
  test.afterEach(() => removeBlockedProfiles());

  for (const [who, { name }, help] of [
    ['a member', BLOCKED.family, LABELS.blockedFamilyHelp],
    ['a family admin', BLOCKED.clan, LABELS.blockedAdmin],
  ] as const) {
    test(`E01-REQ-29, E01-REQ-87, E01-REQ-97: ${who} reads the message and who can help`, async ({
      page,
    }) => {
      const watch = watchAnswers(page);
      await page.clock.install();
      watch.expect(...NOBODY_YET);
      await reachPinPad(page, credentials, name);
      await expectPadEnabled(page);

      watch.expect(`423 ${LOGIN}`);
      await attemptPin(page, '4071');

      await expect(message(page, LABELS.blocked)).toBeVisible();
      await expect(page.getByText(help)).toBeVisible();
      await expectPadDisabled(page);
      await expectPadState(page);
      // A block does not end with time.
      await page.clock.fastForward(25 * HOUR);
      await expectPadDisabled(page);
      await expect(message(page, LABELS.blocked)).toBeVisible();
      expect(watch.errors).toEqual([]);
    });
  }
});

test.describe('too many requests', () => {
  /** `answer` is what the server or the edge gives to the first attempt. */
  async function limitedPinPad(page: Page, status: number, answer: Fulfilment) {
    const watch = watchAnswers(page);
    await page.clock.install();
    watch.expect(...NOBODY_YET);
    await reachPinPad(page, credentials);
    await page.route('**/api/session/login', (route) => route.fulfill(answer));
    watch.expect(`${status} ${LOGIN}`);

    await attemptPin(page, wrongPin());

    await expect(message(page, LABELS.rateLimited)).toBeVisible();
    await expect(message(page, LABELS.wrongPin)).toHaveCount(0);
    await expect(page.getByText(LABELS.actionFailed)).toHaveCount(0);
    await expectPadDisabled(page);
    await expectPadState(page);
    await page.clock.fastForward(50_000);
    await expectPadDisabled(page);
    await page.clock.fastForward(11_000);
    await expectPadEnabled(page);
    await page.unroute('**/api/session/login');
    watch.expect();
    await typePin(page, credentials.temporaryPin);
    await expect(heading(page, LABELS.chooseNewPin)).toBeVisible();
    expect(watch.errors).toEqual([]);
  }

  async function limitedCodeScreen(page: Page, status: number, answer: Fulfilment) {
    const watch = watchAnswers(page);
    await page.clock.install();
    watch.expect(...NOBODY_YET);
    await page.goto('/');
    await expect(codeField(page)).toBeVisible();
    await page.route('**/api/device-pass/redeem', (route) => route.fulfill(answer));
    watch.expect(`${status} /api/device-pass/redeem`);

    await redeemCode(page, credentials.familyCode);

    await expect(message(page, LABELS.rateLimited)).toBeVisible();
    await expect(page.getByText(LABELS.invalidCode)).toHaveCount(0);
    await expect(page.getByText(LABELS.actionFailed)).toHaveCount(0);
    await expect(enterButton(page)).toBeDisabled();
    await expectNoSidewaysScroll(page);
    await page.clock.fastForward(50_000);
    await expect(enterButton(page)).toBeDisabled();
    await page.clock.fastForward(11_000);
    await expect(enterButton(page)).toBeEnabled();
    await page.unroute('**/api/device-pass/redeem');
    watch.expect();
    await codeField(page).fill(credentials.familyCode);
    await enterButton(page).click();
    await expect(profile(page, credentials.adminName)).toBeVisible();
    expect(watch.errors).toEqual([]);
  }

  test('E01-REQ-33, E01-REQ-97: the PIN pad says so, waits 60 seconds and works again', {
    tag: '@ci',
  }, async ({ page }) => {
    await limitedPinPad(page, 429, RATE_LIMITED);
  });

  test('E01-REQ-33, E01-REQ-97: the Family code screen says so and recovers', async ({ page }) => {
    await limitedCodeScreen(page, 429, RATE_LIMITED);
  });

  for (const status of [403, 429] as const) {
    test(`E01-REQ-130: a ${status} without the envelope is treated as rate_limited on the PIN pad`, async ({
      page,
    }) => {
      await limitedPinPad(page, status, fromTheEdge(status));
    });

    test(`E01-REQ-130: a ${status} without the envelope is treated as rate_limited on the code screen`, async ({
      page,
    }) => {
      await limitedCodeScreen(page, status, fromTheEdge(status));
    });
  }

  test('E01-REQ-130: a 403 with the envelope keeps its own code', async ({ page }) => {
    const watch = watchAnswers(page);
    watch.expect(...NOBODY_YET);
    await page.goto('/');
    await expect(codeField(page)).toBeVisible();
    watch.expect('403 /api/device-pass/redeem');
    await page.route('**/api/device-pass/redeem', (route) =>
      route.fulfill({
        status: 403,
        json: { error: { code: 'forbidden', requestId: 'invented' } },
      }),
    );
    const answered = page.waitForResponse('**/api/device-pass/redeem');

    await redeemCode(page, INVALID_CODE);
    await answered;

    await expect(page.getByText(LABELS.actionFailed)).toBeVisible();
    await expect(message(page, LABELS.rateLimited)).toHaveCount(0);
    expect(watch.errors).toEqual([]);
  });
});

test.describe('a weak PIN', () => {
  test('E01-REQ-25, E01-REQ-97, E01-REQ-157: says so at the first writing, with the focus on the pad', async ({
    page,
  }) => {
    const watch = watchAnswers(page);
    watch.expect(...NOBODY_YET);
    await reachPinPad(page, credentials);
    watch.expect();
    await typePin(page, credentials.temporaryPin);

    let sent = 0;
    page.on('request', (r) => {
      if (r.url().endsWith(CHOOSE)) sent += 1;
    });
    await expect(heading(page, LABELS.chooseNewPin)).toBeVisible();
    await typePin(page, '1234');

    await expect(message(page, LABELS.weakPin)).toBeVisible();
    await expectIcon(page, LABELS.weakPin, LABELS.weakPinIcon);
    await expect(heading(page, LABELS.chooseNewPin)).toBeVisible();
    await expect(page.getByText(LABELS.repeatPin, { exact: true })).toHaveCount(0);
    await expect(page.getByText(LABELS.pinProgress(0))).toBeAttached();
    await expect(message(page, LABELS.wrongPin)).toHaveCount(0);
    await expect(home(page)).toHaveCount(0);
    await expectPadEnabled(page);
    await expectPadState(page);
    expect(sent, 'a weak PIN is not sent').toBe(0);

    watch.expect();
    await chooseTwice(page, pinOtherThan(credentials.temporaryPin));
    await expect(home(page)).toBeVisible();
    expect(watch.errors).toEqual([]);
  });
});

test.describe('an expired session', () => {
  const storage = (page: Page) =>
    page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }]));

  async function expectPinOfTheSameProfile(page: Page) {
    await expect(heading(page, LABELS.writePin)).toBeVisible();
    await expect(page.getByText(credentials.adminName)).toBeVisible();
    await expect(eraseKey(page)).toBeVisible();
    await expectPadEnabled(page);
    await expect(codeField(page)).toHaveCount(0);
    await expect(page.getByText(LABELS.expiredSession)).toBeVisible();
    await expectAbove(page.getByText(LABELS.expiredSession), key(page, '1'));
    await expectLegibleFigures(page);
    await expectNoSidewaysScroll(page);
  }

  /** Signs in with a PIN of their own and stays on Casa. Returns that PIN. */
  async function reachHome(page: Page) {
    const pin = pinOtherThan(credentials.temporaryPin);
    await reachPinPad(page, credentials);
    await typePin(page, credentials.temporaryPin);
    await chooseTwice(page, pin);
    await expect(home(page)).toBeVisible();
    return pin;
  }

  test('E01-REQ-36: a command of an expired session asks for the PIN of the same profile and returns where it was', {
    tag: '@ci',
  }, async ({ page }) => {
    const watch = watchAnswers(page);
    watch.expect(...NOBODY_YET);
    await reachPinPad(page, credentials);
    watch.expect();
    await typePin(page, credentials.temporaryPin);
    await expect(heading(page, LABELS.chooseNewPin)).toBeVisible();
    expireClanAdminSessions();

    watch.expect('401 /api/me/pin/choose', '401 /api/me');
    await chooseTwice(page, pinOtherThan(credentials.temporaryPin));
    await expectPinOfTheSameProfile(page);

    watch.expect();
    await typePin(page, credentials.temporaryPin);
    await expect(heading(page, LABELS.chooseNewPin)).toBeVisible();
    expect(watch.errors).toEqual([]);
  });

  test('E01-REQ-36: an expired session on Casa asks for the same PIN and returns to Casa', async ({
    page,
  }) => {
    const watch = watchAnswers(page);
    watch.expect(...NOBODY_YET);
    await page.clock.install();
    const pin = await reachHome(page);
    expireClanAdminSessions();

    watch.expect(...CASA_CLOSED);
    await comeBackToTheApp(page);
    await expectPinOfTheSameProfile(page);
    expect(await storage(page)).not.toContain(credentials.adminName);

    watch.expect();
    await typePin(page, pin);
    await expect(home(page)).toBeVisible();
    expect(watch.errors).toEqual([]);
  });

  test('E01-REQ-36: after a reload the profile is forgotten and the list is shown', {
    tag: '@ci',
  }, async ({ page }) => {
    const watch = watchAnswers(page);
    watch.expect(...NOBODY_YET);
    await reachHome(page);
    expireClanAdminSessions();

    watch.expect('401 /api/me');
    await page.reload();

    await expect(heading(page, LABELS.chooseProfile)).toBeVisible();
    await expect(profile(page, credentials.adminName)).toBeVisible();
    await expect(eraseKey(page)).toHaveCount(0);
    expect(await storage(page)).not.toMatch(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-/i);
    expect(watch.errors).toEqual([]);
  });
});

test.describe('a login whose answer is lost', () => {
  // The only check in CI that the server does not count an attempt twice.
  test('E01-REQ-32, E01-REQ-99: only a PIN that a person writes counts as an attempt', {
    tag: '@ci',
  }, async ({ page }) => {
    await reachPinPad(page, credentials);
    await loseAnswers(page, LOGIN);

    for (let written = 1; written <= 2; written += 1) {
      await typePin(page, wrongPin());
      await expect(message(page, LABELS.actionFailed)).toBeVisible();
      await expect(retryButton(page)).toHaveCount(0);
      await expect(page.getByText(LABELS.pinProgress(0))).toBeAttached();
      await expectPadEnabled(page);
      // The connection comes back, and with it whatever the page would do by itself.
      await page.context().setOffline(true);
      await page.context().setOffline(false);
      await page.waitForTimeout(300);
      expect(clanAdminFailures(), `after writing ${written}`).toBe(written);
    }

    await page.unroute(`**${LOGIN}`);
    await typePin(page, credentials.temporaryPin);
    await expect(heading(page, LABELS.chooseNewPin)).toBeVisible();
    expect(clanAdminFailures()).toBe(0);
  });

  test('AD-14: a later refusal does not hide the session that the lost login opened', async ({
    page,
  }) => {
    await reachPinPad(page, credentials);
    await loseAnswers(page, LOGIN);
    await typePin(page, credentials.temporaryPin);
    await expect(message(page, LABELS.actionFailed)).toBeVisible();
    const session = () => page.evaluate(() => fetch('/api/me').then((r) => r.status));
    expect(await session(), 'the server opened it').toBe(200);
    await page.unroute(`**${LOGIN}`);
    await attemptPin(page, wrongPin());
    await expect(message(page, LABELS.wrongPin)).toBeVisible();

    await backButton(page).click();

    await expect(heading(page, LABELS.chooseProfile)).toBeVisible();
    expect(await session(), 'nobody has a session in this browser').toBe(401);
  });
});

test.describe('choosing a PIN without an answer', () => {
  /** At the second writing, with the first one done. Returns the PIN. */
  async function reachSecondWriting(page: Page) {
    const pin = pinOtherThan(credentials.temporaryPin);
    await reachPinPad(page, credentials);
    await typePin(page, credentials.temporaryPin);
    await expect(heading(page, LABELS.chooseNewPin)).toBeVisible();
    await typePin(page, pin);
    await expect(page.getByText(LABELS.repeatPin, { exact: true })).toBeVisible();
    return pin;
  }

  /** The first request never has an answer; the next ones do. */
  async function stallOnce(page: Page) {
    await page.clock.install();
    const pin = await reachSecondWriting(page);
    let sent = 0;
    await page.route(`**${CHOOSE}`, async (route) => {
      sent += 1;
      if (sent > 1) await route.continue();
    });
    await typePin(page, pin);

    await expect(message(page, LABELS.loading)).toBeVisible();
    await page.clock.runFor(8_000);
    await expect(retryButton(page)).toHaveCount(0);
    await expect(backButton(page)).toBeDisabled();
    await expectPadDisabled(page);
    await page.clock.runFor(3_000);
    await expect(message(page, LABELS.loading)).toBeVisible();
    await expect(retryButton(page)).toBeEnabled();
    await expect(backButton(page)).toBeEnabled();
    return pin;
  }

  test('E01-REQ-99: after 10 seconds «Reintentar» sends it again', async ({ page }) => {
    await stallOnce(page);

    await retryButton(page).click();

    await expect(home(page)).toBeVisible();
  });

  for (const [how, leave] of [
    ['«Atrás»', (page: Page) => backButton(page).click()],
    ['the browser', (page: Page) => page.evaluate(() => history.back())],
  ] as const) {
    test(`E01-REQ-99: after 10 seconds ${how} goes back to a pad that works`, async ({ page }) => {
      const pin = await stallOnce(page);

      await leave(page);

      await expect(backButton(page)).toHaveCount(0);
      await expect(message(page, LABELS.loading)).toHaveCount(0);
      await expect(page.getByText(LABELS.pinProgress(0))).toBeAttached();
      await expectPadEnabled(page);
      await chooseTwice(page, pin);
      await expect(home(page)).toBeVisible();
    });
  }

  test('E01-REQ-99: «Reintentar» after a lost answer finds the PIN already chosen', async ({
    page,
  }) => {
    const pin = await reachSecondWriting(page);
    await loseAnswers(page, CHOOSE);
    await typePin(page, pin);
    await expect(message(page, LABELS.actionFailed)).toBeVisible();
    await page.unroute(`**${CHOOSE}`);

    await retryButton(page).click();

    await expect(home(page)).toBeVisible();
  });

  test('E01-REQ-95, E01-REQ-99: after a failed save no key looks usable without being so', async ({
    page,
  }) => {
    const pin = await reachSecondWriting(page);
    await page.route(`**${CHOOSE}`, (route) => route.abort());
    await typePin(page, pin);
    await expect(message(page, LABELS.actionFailed)).toBeVisible();

    // The pad keeps the four digits, so only «Borrar» does something.
    await expect(page.getByText(LABELS.pinProgress(4))).toBeAttached();
    for (const digit of DIGITS) await expect(key(page, digit)).toBeDisabled();
    await expect(key(page, '1')).toHaveCSS('border-top-style', 'dashed');
    await expect(key(page, '1')).toHaveCSS('background-color', 'rgb(201, 189, 184)');
    await expect(eraseKey(page)).toBeEnabled();
    await eraseKey(page).click();
    await expect(page.getByText(LABELS.pinProgress(3))).toBeAttached();
    await expectPadEnabled(page);

    await page.unroute(`**${CHOOSE}`);
    await key(page, pin[3] as string).click();
    await expect(home(page)).toBeVisible();
  });
});

test.describe('small screens', () => {
  for (const [width, height] of [
    [320, 640],
    [360, 740],
  ] as const) {
    test(`E01-REQ-96, E01-REQ-97: at ${width} px with text at 200 % the reason of a dead pad is in view`, {
      tag: '@desktop',
    }, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await doubleTextSize(page);
      await page.clock.install();
      await reachPinPad(page, credentials);

      for (const [answer, text, dead] of [
        [pinLocked({ reason: 'wait', retryAfterSeconds: 900 }), LABELS.waitFor('15 minutos'), true],
        [RATE_LIMITED, LABELS.rateLimited, true],
        [{ status: 500, body: '' }, LABELS.actionFailed, false],
        [pinLocked({ reason: 'reset', resetBy: 'family' }), LABELS.blocked, true],
      ] as const) {
        await page.route(`**${LOGIN}`, (route) => route.fulfill(answer));
        await attemptPin(page, wrongPin());
        await expect(message(page, text)).toBeVisible();
        await expectInView(page, text);
        if (dead) await expectPadDisabled(page);
        await page.unroute(`**${LOGIN}`);
        await page.clock.fastForward(16 * MINUTE);
      }
      await expect(page.getByText(LABELS.blockedFamilyHelp)).toBeInViewport({ ratio: 1 });
    });
  }

  test('E01-REQ-41: without connection the last row of the pad stays in view at 360×740', {
    tag: '@desktop',
  }, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await reachPinPad(page, credentials);
    const expectLastRowInView = async (where: string) => {
      expect(await page.evaluate(() => window.scrollY), where).toBe(0);
      for (const name of ['0', LABELS.erase]) {
        await expect(key(page, name), `${name}, ${where}`).toBeInViewport({ ratio: 1 });
      }
    };
    await expectLastRowInView('with connection');
    const before = await key(page, '0').boundingBox();

    await page.context().setOffline(true);

    await expect(page.getByText(LABELS.offline)).toBeVisible();
    await expectLastRowInView('without connection');
    expect(await key(page, '0').boundingBox(), 'the key does not move').toEqual(before);
    await expectOfflineBand(page);
    await expectPadDisabled(page);
    await expectNothingDimmed(page);
    // Nor does the band cover the way back.
    await backButton(page).click();
    await expect(heading(page, LABELS.chooseProfile)).toBeVisible();
  });

  test('E01-REQ-96: at 320 px with text at 200 % «Borrar» fits in its key and «Caromagotchi» in its line', {
    tag: '@desktop',
  }, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await doubleTextSize(page);
    await page.goto('/');
    const name = heading(page, 'Caromagotchi');
    await expect(name).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    const lines = await name.evaluate((element) => {
      const range = document.createRange();
      range.selectNodeContents(element);
      return new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size;
    });
    expect(lines).toBe(1);

    await redeemCode(page, credentials.familyCode);
    await profile(page, credentials.adminName).click();
    await expect(eraseKey(page)).toBeVisible();
    await expectLabelInsideKey(page, LABELS.erase);
  });
});

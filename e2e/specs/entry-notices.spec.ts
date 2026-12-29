/** Story 1.7: the warnings of the entry flow. Contracts in `apps/api/test/CONTRACTS-1.7.md`. */

import { type Credentials, freshClanAdmin } from '../support/clan';
import { useOwnAddress } from '../support/client';
import {
  addBlockedProfiles,
  addNeighbour,
  BLOCKED,
  closeClanAdminSessions,
  expireClanAdminSessions,
  expireNeighbourSessions,
  NEIGHBOUR,
  removeBlockedProfiles,
  removeNeighbour,
} from '../support/database';
import {
  backButton,
  chooseTwice,
  codeField,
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
  signOut,
  typePin,
} from '../support/entry';
import {
  expectAbove,
  expectDisabledStyle,
  expectNothingDimmed,
  expectOfflineBand,
  offlineBand,
} from '../support/entry-notices';
import { LABELS } from '../support/labels';
import {
  attemptPin,
  CASA_CLOSED,
  comeBackToTheApp,
  expectFocusInPad,
  expectIcon,
  expectInSight,
  expectInView,
  expectLegibleFigures,
  expectNoSidewaysScroll,
  expectPadDisabled,
  expectPadEnabled,
  expectPadState,
  message,
  NOBODY_YET,
  pinLocked,
  RATE_LIMITED,
  watchAnswers,
} from '../support/pin-session';
import { expect, type Page, test } from '../support/test';

const LOGIN = '/api/session/login';
const CHOOSE = '/api/me/pin/choose';

test.skip(!!process.env.E2E_BASE_URL, 'needs the local operator secret and a local database');
test.beforeEach(({ context, baseURL }) => useOwnAddress(context, baseURL as string));

let credentials: Credentials;
test.beforeEach(async ({ request, baseURL }) => {
  credentials = await freshClanAdmin(request, baseURL as string);
});

const wrongPin = () => pinOtherThan(credentials.temporaryPin);
const warning = (page: Page) => page.getByText(/Te queda(n)? \d intento/);
const expiredLine = (page: Page) => page.getByText(LABELS.expiredSession);
const hint = (page: Page) => page.getByText(LABELS.weakPinHint);

const incorrect = (attemptsLeft?: 1 | 2) => ({
  status: 401,
  json: {
    error: {
      code: 'pin_incorrect',
      requestId: 'invented',
      ...(attemptsLeft ? { details: { attemptsLeft } } : {}),
    },
  },
});

/** The requests to choose a PIN that the page sends from now on. */
function chooseRequests(page: Page) {
  const sent: string[] = [];
  page.on('request', (r) => {
    if (r.url().endsWith(CHOOSE)) sent.push(r.method());
  });
  return sent;
}

/** Signs in with the temporary PIN, up to «Elige un PIN nuevo». */
async function reachChoice(page: Page) {
  await reachPinPad(page, credentials);
  await typePin(page, credentials.temporaryPin);
  await expect(heading(page, LABELS.chooseNewPin)).toBeVisible();
}

/** Signs in with a PIN of their own and stays on Casa. Returns that PIN. */
async function reachHome(page: Page) {
  const pin = pinOtherThan(credentials.temporaryPin);
  await reachChoice(page);
  await chooseTwice(page, pin);
  await expect(home(page)).toBeVisible();
  return pin;
}

test.describe('the warning before the wait', () => {
  test('E01-REQ-152, E01-REQ-153, E01-REQ-154: nothing about attempts at the first two wrong PINs, then 2 and 1', async ({
    page,
  }) => {
    const watch = watchAnswers(page);
    watch.expect(...NOBODY_YET);
    await reachPinPad(page, credentials);
    watch.expect(`401 ${LOGIN}`);

    for (let failure = 1; failure <= 2; failure += 1) {
      await attemptPin(page, wrongPin());
      await expect(message(page, LABELS.wrongPin)).toBeVisible();
      await expect(warning(page), `failure ${failure}`).toHaveCount(0);
    }

    for (const left of [2, 1] as const) {
      await attemptPin(page, wrongPin());
      const text = LABELS.attemptsLeft(left);
      await expect(message(page, text)).toBeVisible();
      await expect(page.getByText(text)).toBeVisible();
      await expectIcon(page, text, LABELS.wrongPinIcon);
      await expect(page.getByText(LABELS.pinProgress(0))).toBeAttached();
      await expectPadEnabled(page);
      // Figures in the numeric font in bold, and the focus where it was.
      await expectPadState(page);

      // It goes away with the first key of the next PIN.
      await key(page, '6').click();
      await expect(warning(page)).toHaveCount(0);
      await eraseKey(page).click();
    }

    watch.expect(`423 ${LOGIN}`);
    await attemptPin(page, wrongPin());
    await expect(message(page, LABELS.waitFor('15 minutos'))).toBeVisible();
    await expect(warning(page)).toHaveCount(0);
    await expectPadDisabled(page);
    expect(watch.errors).toEqual([]);
  });

  test('E01-REQ-154: the web does not count, it says what the answer says', async ({ page }) => {
    await reachPinPad(page, credentials);

    for (const left of [1, undefined, 2, 2, undefined] as const) {
      await page.route(`**${LOGIN}`, (route) => route.fulfill(incorrect(left)));
      await attemptPin(page, wrongPin());
      if (left) await expect(message(page, LABELS.attemptsLeft(left))).toBeVisible();
      else {
        await expect(message(page, LABELS.wrongPin)).toBeVisible();
        await expect(warning(page)).toHaveCount(0);
      }
      await page.unroute(`**${LOGIN}`);
    }
  });

  for (const width of [320, 360]) {
    for (const left of [2, 1] as const) {
      test(`E01-REQ-154, E01-REQ-97: at ${width} px with text at 200 % the screen moves to the warning of ${left}, without a transition`, {
        tag: '@desktop',
      }, async ({ page }) => {
        await page.setViewportSize({ width, height: width === 320 ? 640 : 740 });
        await doubleTextSize(page);
        await reachPinPad(page, credentials);
        await page.route(`**${LOGIN}`, (route) => route.fulfill(incorrect(left)));
        const pin = wrongPin();
        // With the keyboard, so that no click of the test scrolls the page.
        await page.keyboard.type(pin.slice(0, 3));
        await page.evaluate(() => {
          window.scrollTo(0, document.documentElement.scrollHeight);
          const seen: number[] = [];
          Object.assign(window, { seen });
          document.addEventListener('scroll', () => seen.push(window.scrollY), true);
        });

        await page.keyboard.type(pin.slice(3));

        const text = LABELS.attemptsLeft(left);
        await expect(message(page, text)).toBeVisible();
        await expectInView(page, text);
        // Before the check that changes the size of the window, which can scroll the page too.
        const seen = await page.evaluate(() => (window as unknown as { seen: number[] }).seen);
        // A transition would pass through many positions.
        expect(new Set(seen).size, `positions: ${seen}`).toBeLessThanOrEqual(2);
        await expectLegibleFigures(page);
        await expectNoSidewaysScroll(page);
      });
    }
  }
});

test.describe('the line of an expired session', () => {
  /** Back at «Escribe tu PIN» because the session of Casa expired. Returns the PIN. */
  async function expiredOnCasa(page: Page) {
    const pin = await reachHome(page);
    expireClanAdminSessions();
    await comeBackToTheApp(page);
    await expect(heading(page, LABELS.writePin)).toBeVisible();
    await expect(expiredLine(page)).toBeVisible();
    return pin;
  }

  test('E01-REQ-155: shown above the pad, stays while the PIN is typed and goes with the right one', {
    tag: '@desktop',
  }, async ({ page }) => {
    const watch = watchAnswers(page);
    watch.expect(...NOBODY_YET);
    await page.clock.install();
    const pin = await reachHome(page);
    await expect(expiredLine(page)).toHaveCount(0);
    expireClanAdminSessions();
    watch.expect(...CASA_CLOSED);
    await comeBackToTheApp(page);

    await expect(expiredLine(page)).toBeVisible();
    await expectAbove(expiredLine(page), key(page, '1'));
    await expect(warning(page)).toHaveCount(0);
    await expect(message(page, LABELS.wrongPin)).toHaveCount(0);
    // DESIGN.md: a notice carries an icon, in the same card as the others.
    await expectIcon(page, LABELS.expiredSession, LABELS.weakPinIcon);
    await expect(expiredLine(page)).toHaveCSS('border-top-style', 'solid');
    await expectPadEnabled(page);
    await expectLegibleFigures(page);
    await expectNoSidewaysScroll(page);

    watch.expect();
    for (const [index, digit] of [...pin.slice(0, 3)].entries()) {
      await key(page, digit).click();
      await expect(page.getByText(LABELS.pinProgress(index + 1))).toBeAttached();
      await expect(expiredLine(page)).toBeVisible();
    }
    await eraseKey(page).click();
    await expect(expiredLine(page)).toBeVisible();
    await typePin(page, pin.slice(2));

    await expect(home(page)).toBeVisible();
    await expect(expiredLine(page)).toHaveCount(0);
    expect(watch.errors).toEqual([]);
  });

  for (const [name, answer, text] of [
    ['a wrong PIN', incorrect(), LABELS.wrongPin],
    ['the warning of 2 attempts', incorrect(2), LABELS.attemptsLeft(2)],
    ['the warning of 1 attempt', incorrect(1), LABELS.attemptsLeft(1)],
    ['a wait', pinLocked({ reason: 'wait', retryAfterSeconds: 900 }), LABELS.waitFor('15 minutos')],
    ['a block', pinLocked({ reason: 'reset', resetBy: 'clan' }), LABELS.blocked],
    ['the limit', RATE_LIMITED, LABELS.rateLimited],
  ] as const) {
    test(`E01-REQ-155: the message of ${name} takes its place`, async ({ page }) => {
      await page.clock.install();
      await expiredOnCasa(page);
      await page.route(`**${LOGIN}`, (route) => route.fulfill(answer));

      await attemptPin(page, wrongPin());

      await expect(message(page, text)).toBeVisible();
      await expect(expiredLine(page)).toHaveCount(0);
      // Nor does it come back once the message has gone.
      await page.clock.fastForward(16 * 60_000);
      if (name !== 'a block') {
        await expectPadEnabled(page);
        await key(page, '6').click();
        await expect(page.getByText(LABELS.pinProgress(1))).toBeAttached();
      }
      await expect(expiredLine(page)).toHaveCount(0);
    });
  }

  test('E01-REQ-155: a command of an expired session shows it, and a real wrong PIN replaces it', async ({
    page,
  }) => {
    const watch = watchAnswers(page);
    watch.expect(...NOBODY_YET);
    await reachChoice(page);
    expireClanAdminSessions();
    watch.expect(`401 ${CHOOSE}`, '401 /api/me');
    await chooseTwice(page, pinOtherThan(credentials.temporaryPin));
    await expect(heading(page, LABELS.writePin)).toBeVisible();
    await expect(expiredLine(page)).toBeVisible();
    await expect(hint(page)).toHaveCount(0);

    watch.expect(`401 ${LOGIN}`);
    await attemptPin(page, wrongPin());

    await expect(message(page, LABELS.wrongPin)).toBeVisible();
    await expect(expiredLine(page)).toHaveCount(0);
    expect(watch.errors).toEqual([]);
  });

  test('E01-REQ-155: stays while an answer is awaited, and «No ha podido ser» takes its place', {
    tag: '@desktop',
  }, async ({ page }) => {
    await page.clock.install();
    await expiredOnCasa(page);
    let fail = () => {};
    const failed = new Promise<void>((resolve) => {
      fail = resolve;
    });
    await page.route(`**${LOGIN}`, async (route) => {
      await failed;
      await route.abort();
    });

    await typePin(page, wrongPin());

    await expect(message(page, LABELS.loading)).toBeVisible();
    await expect(expiredLine(page)).toBeVisible();
    await expectAbove(expiredLine(page), page.getByText(LABELS.loading));

    fail();
    await expect(message(page, LABELS.actionFailed)).toBeVisible();
    await expect(expiredLine(page)).toHaveCount(0);
  });

  test('E01-REQ-155: absent after a reload, on the list and on the pad of the profile', async ({
    page,
  }) => {
    await page.clock.install();
    await expiredOnCasa(page);

    await page.reload();

    await expect(heading(page, LABELS.chooseProfile)).toBeVisible();
    await expect(expiredLine(page)).toHaveCount(0);
    await profile(page, credentials.adminName).click();
    await expect(eraseKey(page)).toBeVisible();
    await expect(expiredLine(page)).toHaveCount(0);
  });

  test('E01-REQ-155: a reload with an expired session never shows it', async ({ page }) => {
    await reachHome(page);
    expireClanAdminSessions();

    await page.reload();

    await expect(heading(page, LABELS.chooseProfile)).toBeVisible();
    await profile(page, credentials.adminName).click();
    await expect(eraseKey(page)).toBeVisible();
    await expect(expiredLine(page)).toHaveCount(0);
  });

  test('E01-REQ-155: it is written into a live region that was already on the page', async ({
    page,
  }) => {
    await page.clock.install();
    await reachHome(page);
    // The frame in which each came to the page: a region says nothing of what it brings with it.
    await page.evaluate((text) => {
      const seen = { frame: 0, region: -1, text: -1 };
      Object.assign(window, { seen });
      const count = () => {
        seen.frame += 1;
        requestAnimationFrame(count);
      };
      count();
      new MutationObserver(() => {
        const region = document.querySelector('main h1 ~ [role="status"]');
        if (!region || !document.body.textContent?.includes('Escribe tu PIN')) return;
        if (seen.region < 0) seen.region = seen.frame;
        if (seen.text < 0 && region.textContent?.includes(text)) seen.text = seen.frame;
      }).observe(document.body, { childList: true, subtree: true, characterData: true });
    }, LABELS.expiredSession);
    expireClanAdminSessions();

    await comeBackToTheApp(page);

    await expect(expiredLine(page)).toBeVisible();
    const seen = await page.evaluate(
      () => (window as unknown as { seen: { region: number; text: number } }).seen,
    );
    expect(seen.region).toBeGreaterThanOrEqual(0);
    expect(seen.text, 'frames after the region').toBeGreaterThan(seen.region);
  });

  test.describe('with another tab', () => {
    test.beforeEach(() => addNeighbour());
    test.afterEach(() => removeNeighbour());

    test('E01-REQ-155: absent when the session that expired is of another profile', async ({
      page,
    }) => {
      await page.clock.install();
      await reachHome(page);
      const other = await page.context().newPage();
      await other.goto('/');
      await expect(home(other)).toBeVisible();
      // This tab hears of the change and cannot find out whose session it is now. When it can, it
      // follows the other one (story 1.2).
      await page.route('**/api/me', (route) => route.abort());
      await signOut(other);
      await profile(other, NEIGHBOUR.name).click();
      await typePin(other, NEIGHBOUR.pin);
      await expect(home(other)).toBeVisible();
      expireNeighbourSessions();
      await expect(home(page)).toBeVisible();
      await page.unroute('**/api/me');

      await page.bringToFront();
      const checked = page.waitForResponse('**/api/me');
      await comeBackToTheApp(page);

      expect(await (await checked).json()).toMatchObject({
        error: { code: 'unauthenticated', details: { reason: 'expired' } },
      });
      await expect(heading(page, LABELS.writePin)).toBeVisible();
      await expect(page.getByText(credentials.adminName)).toBeVisible();
      // Longer than the line takes to come.
      await page.waitForTimeout(500);
      await expect(expiredLine(page)).toHaveCount(0);

      // The tab whose session did expire says so.
      await other.bringToFront();
      await comeBackToTheApp(other);
      await expect(other.getByText(NEIGHBOUR.name)).toBeVisible();
      await expect(expiredLine(other)).toBeVisible();
    });

    test('E01-REQ-155: another tab that only shows the same session does not hide it', async ({
      page,
    }) => {
      await page.clock.install();
      await reachHome(page);
      const other = await page.context().newPage();
      await other.goto('/');
      await expect(home(other)).toBeVisible();
      expireClanAdminSessions();

      await page.bringToFront();
      await comeBackToTheApp(page);

      await expect(expiredLine(page)).toBeVisible();
    });
  });

  test.describe('after going back', () => {
    test.beforeEach(() => addBlockedProfiles());
    test.afterEach(() => removeBlockedProfiles());

    test('E01-REQ-155: absent when a profile is picked by hand, the same or another', async ({
      page,
    }) => {
      await page.clock.install();
      await expiredOnCasa(page);

      for (const name of [credentials.adminName, BLOCKED.family.name]) {
        await backButton(page).click();
        await expect(heading(page, LABELS.chooseProfile)).toBeVisible();
        await profile(page, name).click();
        await expect(eraseKey(page)).toBeVisible();
        await expect(expiredLine(page), name).toHaveCount(0);
      }
    });

    test('E01-REQ-155: absent when the browser goes forward to the pad again', async ({ page }) => {
      await page.clock.install();
      await expiredOnCasa(page);
      await page.goBack();
      await expect(heading(page, LABELS.chooseProfile)).toBeVisible();

      await page.goForward();

      await expect(heading(page, LABELS.writePin)).toBeVisible();
      await expect(eraseKey(page)).toBeVisible();
      await expect(expiredLine(page)).toHaveCount(0);
    });
  });

  test('E01-REQ-155, E01-REQ-161: absent when the session of Casa was closed, not expired', async ({
    page,
  }) => {
    const watch = watchAnswers(page);
    watch.expect(...NOBODY_YET);
    await page.clock.install();
    await reachHome(page);
    closeClanAdminSessions();

    watch.expect(...CASA_CLOSED);
    await comeBackToTheApp(page);

    await expect(heading(page, LABELS.writePin)).toBeVisible();
    await expect(page.getByText(credentials.adminName)).toBeVisible();
    await expect(eraseKey(page)).toBeVisible();
    await expect(expiredLine(page)).toHaveCount(0);
    expect(watch.errors).toEqual([]);
  });

  test('E01-REQ-155, E01-REQ-161: absent when a command finds its session closed', async ({
    page,
  }) => {
    await reachChoice(page);
    closeClanAdminSessions();

    await chooseTwice(page, pinOtherThan(credentials.temporaryPin));

    await expect(heading(page, LABELS.writePin)).toBeVisible();
    await expect(eraseKey(page)).toBeVisible();
    await expect(expiredLine(page)).toHaveCount(0);
  });

  for (const width of [320, 360]) {
    test(`E01-REQ-155, E01-REQ-97: at ${width} px with text at 200 % the line is in view`, {
      tag: '@desktop',
    }, async ({ page }) => {
      await page.setViewportSize({ width, height: width === 320 ? 640 : 740 });
      await doubleTextSize(page);
      await page.clock.install();

      await expiredOnCasa(page);

      await expectInSight(expiredLine(page));
      await expectLegibleFigures(page);
      await expectNoSidewaysScroll(page);
    });
  }
});

test.describe('choosing a PIN', () => {
  test('E01-REQ-156: the hint is there on both writings, and not on the pad of the entry', async ({
    page,
  }) => {
    await reachPinPad(page, credentials);
    await expect(hint(page)).toHaveCount(0);
    await typePin(page, credentials.temporaryPin);
    await expect(heading(page, LABELS.chooseNewPin)).toBeVisible();
    await expect(hint(page)).toBeVisible();
    await expectLegibleFigures(page);

    await typePin(page, pinOtherThan(credentials.temporaryPin));
    await expect(page.getByText(LABELS.repeatPin, { exact: true })).toBeVisible();
    await expect(hint(page)).toBeVisible();

    await backButton(page).click();
    await expect(page.getByText(LABELS.repeatPin, { exact: true })).toHaveCount(0);
    await expect(hint(page)).toBeVisible();
  });

  test('E01-REQ-157, E01-REQ-158: each kind of weak PIN is refused at its first writing and never sent', async ({
    page,
  }) => {
    const watch = watchAnswers(page);
    watch.expect(...NOBODY_YET);
    await reachChoice(page);
    watch.expect();
    const sent = chooseRequests(page);

    // Repetition, sequence, sequence around the end, year and common.
    for (const pin of ['1111', '1234', '8901', '4321', '1987', '2015', '2580', '1004']) {
      await typePin(page, pin);

      await expect(message(page, LABELS.weakPin), pin).toBeVisible();
      await expect(page.getByText(LABELS.repeatPin, { exact: true }), pin).toHaveCount(0);
      await expect(page.getByText(LABELS.pinProgress(0))).toBeAttached();
      await expect(backButton(page)).toHaveCount(0);
      await expect(hint(page)).toBeVisible();
      await expectIcon(page, LABELS.weakPin, LABELS.weakPinIcon);
      await expectPadEnabled(page);
      await expectFocusInPad(page);

      // The message goes away with the first key.
      await key(page, '6').click();
      await expect(message(page, LABELS.weakPin)).toHaveCount(0);
      await eraseKey(page).click();
    }
    expect(sent).toEqual([]);

    await chooseTwice(page, pinOtherThan(credentials.temporaryPin));
    await expect(home(page)).toBeVisible();
    expect(sent).toEqual(['POST']);
    expect(watch.errors).toEqual([]);
  });

  test('E01-REQ-157, E01-REQ-158: a PIN just outside the families is asked for again', async ({
    page,
  }) => {
    await reachChoice(page);

    for (const pin of ['1899', '2100', '1235']) {
      await typePin(page, pin);
      await expect(page.getByText(LABELS.repeatPin, { exact: true }), pin).toBeVisible();
      await expect(message(page, LABELS.weakPin)).toHaveCount(0);
      await backButton(page).click();
    }
  });

  test('E01-REQ-157, E01-REQ-158: if the server is the one that refuses it, the same is seen', async ({
    page,
  }) => {
    await reachChoice(page);
    await page.route(`**${CHOOSE}`, (route) =>
      route.fulfill({
        status: 422,
        json: { error: { code: 'pin_too_weak', requestId: 'invented' } },
      }),
    );

    await chooseTwice(page, pinOtherThan(credentials.temporaryPin));

    await expect(message(page, LABELS.weakPin)).toBeVisible();
    await expect(page.getByText(LABELS.repeatPin, { exact: true })).toHaveCount(0);
    await expect(page.getByText(LABELS.pinProgress(0))).toBeAttached();
    await expect(hint(page)).toBeVisible();
    await expectPadEnabled(page);
    await expectFocusInPad(page);
  });

  for (const width of [320, 360]) {
    test(`E01-REQ-156, E01-REQ-97: at ${width} px with text at 200 % the hint is in view when the screen opens`, {
      tag: '@desktop',
    }, async ({ page }) => {
      await page.setViewportSize({ width, height: width === 320 ? 640 : 740 });
      await doubleTextSize(page);

      await reachChoice(page);

      await expectInSight(hint(page));
      await expectLegibleFigures(page);
      await expectNoSidewaysScroll(page);
    });
  }
});

test.describe('where a screen opens', () => {
  test('E01-REQ-97, E01-REQ-156: at 320 px with text at 200 % each step starts at its top, also going back and forward', {
    tag: '@desktop',
  }, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await doubleTextSize(page);
    const expectTop = (where: string) =>
      expect.poll(() => page.evaluate(() => window.scrollY), { message: where }).toBe(0);
    const scrollDown = async () => {
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
    };
    const pin = pinOtherThan(credentials.temporaryPin);

    await reachPinPad(page, credentials);
    await expectTop('the pad of the entry');
    await scrollDown();
    await page.goBack();
    await expect(heading(page, LABELS.chooseProfile)).toBeVisible();
    await page.goForward();
    await expect(eraseKey(page)).toBeVisible();
    // By itself, the browser scrolls to where the person left it, a moment after the step is shown.
    await page.waitForTimeout(300);
    await expectTop('the pad again, with the forward of the browser');
    await scrollDown();
    await page.keyboard.type(credentials.temporaryPin);
    await expect(heading(page, LABELS.chooseNewPin)).toBeVisible();
    await expectTop('the first writing');
    await expectInSight(heading(page, LABELS.chooseNewPin));
    await expectInSight(hint(page));

    await scrollDown();
    await page.keyboard.type(pin);
    await expect(page.getByText(LABELS.repeatPin, { exact: true })).toBeVisible();
    await expectTop('the second writing');

    await scrollDown();
    await page.goBack();
    await expect(page.getByText(LABELS.repeatPin, { exact: true })).toHaveCount(0);
    await expectTop('back at the first writing');
    await expectInSight(hint(page));
  });
});

for (const [width, height] of [
  [320, 640],
  [360, 740],
] as const) {
  for (const size of ['normal text', 'text at 200 %'] as const) {
    test.describe(`at ${width}×${height} with ${size}`, () => {
      test.beforeEach(async ({ page }) => {
        await page.setViewportSize({ width, height });
        if (size === 'text at 200 %') await doubleTextSize(page);
        await page.clock.install();
      });

      const place = (page: Page) => key(page, '5').boundingBox();
      const scrollTo = (page: Page, where: 'top' | 'bottom') =>
        page.evaluate(
          (bottom) => window.scrollTo(0, bottom ? document.documentElement.scrollHeight : 0),
          where === 'bottom',
        );

      /** The message is in sight and goes with the first digit, and «5» is always at `rest`. */
      async function expectSteady(
        page: Page,
        text: string | RegExp,
        rest: Awaited<ReturnType<typeof place>>,
      ) {
        await expect(message(page, text)).toBeVisible();
        await expectInView(page, text);
        expect(await place(page), `with «${text}»`).toEqual(rest);
        await page.keyboard.press('6');
        await expect(message(page, text)).toHaveCount(0);
        expect(await place(page), `after «${text}»`).toEqual(rest);
        await page.keyboard.press('Backspace');
      }

      for (const from of ['top', 'bottom'] as const) {
        test(`E01-REQ-154, E01-REQ-97: no message of «Escribe tu PIN» moves the keys, seen from the ${from}`, {
          tag: '@desktop',
        }, async ({ page }) => {
          await reachPinPad(page, credentials);
          await scrollTo(page, from);
          const rest = await place(page);
          const pin = wrongPin();

          for (const [answer, text] of [
            [incorrect(), LABELS.wrongPin],
            [incorrect(2), LABELS.attemptsLeft(2)],
            [incorrect(1), LABELS.attemptsLeft(1)],
            [{ status: 500, body: '' }, LABELS.actionFailed],
          ] as const) {
            await page.route(`**${LOGIN}`, (route) => route.fulfill(answer));
            await scrollTo(page, from);
            await page.keyboard.type(pin);
            await expectSteady(page, text, rest);
            await page.unroute(`**${LOGIN}`);
          }

          for (const [answer, text] of [
            [pinLocked({ reason: 'wait', retryAfterSeconds: 900 }), LABELS.waitFor('15 minutos')],
            [RATE_LIMITED, LABELS.rateLimited],
          ] as const) {
            await page.route(`**${LOGIN}`, (route) => route.fulfill(answer));
            await scrollTo(page, from);
            await page.keyboard.type(pin);
            await expectInView(page, text);
            expect(await place(page), `with «${text}»`).toEqual(rest);
            await page.clock.fastForward(16 * 60_000);
            await expect(message(page, text)).toHaveCount(0);
            await expectPadEnabled(page);
            expect(await place(page), `once «${text}» ends`).toEqual(rest);
            await page.unroute(`**${LOGIN}`);
          }
        });
      }

      test('E01-REQ-155: the line of the expired session does not move the keys', {
        tag: '@desktop',
      }, async ({ page }) => {
        await reachHome(page);
        expireClanAdminSessions();
        await page.route(`**${LOGIN}`, (route) => route.fulfill(incorrect()));
        await comeBackToTheApp(page);
        await expect(eraseKey(page)).toBeVisible();
        const rest = await place(page);

        await expect(expiredLine(page)).toBeVisible();
        await expectInSight(expiredLine(page));
        expect(await place(page), 'with the line').toEqual(rest);
        await page.keyboard.type('628');
        expect(await place(page), 'while it is typed').toEqual(rest);
        await page.keyboard.type('4');
        await expectSteady(page, LABELS.wrongPin, rest);
        await expect(expiredLine(page)).toHaveCount(0);
      });

      test('E01-REQ-26, E01-REQ-157: no message of «Elige un PIN nuevo» moves the keys', {
        tag: '@desktop',
      }, async ({ page }) => {
        await reachChoice(page);
        const rest = await place(page);
        for (const from of ['top', 'bottom'] as const) {
          await scrollTo(page, from);
          await page.keyboard.type('1234');
          await expectSteady(page, LABELS.weakPin, rest);

          await scrollTo(page, from);
          await page.keyboard.type('4071');
          await expect(message(page, LABELS.repeatPin)).toBeVisible();
          expect(await place(page), 'the second writing').toEqual(rest);
          await scrollTo(page, from);
          await page.keyboard.type('6284');
          await expect(message(page, LABELS.pinsDiffer)).toBeVisible();
          await expect(backButton(page)).toHaveCount(0);
          await expectSteady(page, LABELS.pinsDiffer, rest);
        }

        await page.route(`**${CHOOSE}`, (route) => route.abort());
        await page.keyboard.type('4071');
        await expect(message(page, LABELS.repeatPin)).toBeVisible();
        await page.keyboard.type('4071');
        await expectInView(page, LABELS.actionFailed);
        await expectInSight(retryButton(page));
        expect(await place(page), 'after a failed save').toEqual(rest);

        // The band takes the room of «Reintentar», which does nothing now, and not of the message.
        await page.context().setOffline(true);
        await expectOfflineBand(page);
        await expectInView(page, LABELS.actionFailed);
        expect(await place(page), 'after a failed save, with the band').toEqual(rest);
      });

      test('E01-REQ-41, E01-REQ-159: the band moves no key, and hides neither the message nor «Atrás»', {
        tag: '@desktop',
      }, async ({ page }) => {
        await reachPinPad(page, credentials);
        const rest = await place(page);
        const pin = wrongPin();

        for (const [answer, text] of [
          [incorrect(2), LABELS.attemptsLeft(2)],
          [pinLocked({ reason: 'wait', retryAfterSeconds: 900 }), LABELS.waitFor('15 minutos')],
        ] as const) {
          await page.route(`**${LOGIN}`, (route) => route.fulfill(answer));
          await scrollTo(page, 'bottom');
          await page.keyboard.type(pin);
          await expectInView(page, text);

          await page.context().setOffline(true);
          await expectOfflineBand(page);
          await expectInView(page, text);
          expect(await place(page), 'with the band').toEqual(rest);
          await scrollTo(page, 'top');
          await expectInSight(backButton(page));
          expect(await place(page), 'with the band, from the top').toEqual(rest);

          await page.context().setOffline(false);
          await expect(offlineBand(page)).toHaveCount(0);
          expect(await place(page), 'without the band').toEqual(rest);
          await page.unroute(`**${LOGIN}`);
        }

        await page.goto('/');
        await profile(page, credentials.adminName).click();
        await typePin(page, credentials.temporaryPin);
        await expect(heading(page, LABELS.chooseNewPin)).toBeVisible();
        const choosing = await place(page);
        await page.context().setOffline(true);
        await expectOfflineBand(page);
        expect(await place(page), 'choosing, with the band').toEqual(choosing);
        await page.context().setOffline(false);
        await expect(offlineBand(page)).toHaveCount(0);
        expect(await place(page), 'choosing, without the band').toEqual(choosing);
      });
    });
  }
}

test('E01-REQ-97: with the phone on its side the pad leaves the rest of the screen in reach', {
  tag: '@desktop',
}, async ({ page }) => {
  await page.setViewportSize({ width: 740, height: 360 });
  await reachPinPad(page, credentials);

  await expectInSight(backButton(page));
  await expectInSight(heading(page, LABELS.writePin));
  await eraseKey(page).scrollIntoViewIfNeeded();
  await expectInSight(eraseKey(page));
});

test.describe('without connection', () => {
  /** «0» and «Borrar» whole on screen, and no key moved by the band. */
  async function expectPadSurvives(page: Page) {
    const keys = ['1', '0', LABELS.erase];
    const boxes = () => Promise.all(keys.map((name) => key(page, name).boundingBox()));
    const expectInViewport = async () => {
      for (const name of ['0', LABELS.erase]) {
        await expect(key(page, name)).toBeInViewport({ ratio: 1 });
      }
    };
    await expectInViewport();
    const before = await boxes();

    await page.context().setOffline(true);

    await expectOfflineBand(page);
    await expectInViewport();
    expect(await boxes(), 'the keys do not move').toEqual(before);
    for (const name of ['1', '5', '0']) await expectDisabledStyle(key(page, name));
    await expectPadDisabled(page);
    await expectNothingDimmed(page);

    await page.context().setOffline(false);
    await expect(offlineBand(page)).toHaveCount(0);
    await expectPadEnabled(page);
  }

  test('E01-REQ-159, E01-REQ-160: the Family code screen', async ({ page }) => {
    await page.goto('/');
    await expect(codeField(page)).toBeVisible();

    await page.context().setOffline(true);

    await expectOfflineBand(page);
    await expectDisabledStyle(enterButton(page));
    await expectNothingDimmed(page);
  });

  test('E01-REQ-159, E01-REQ-160: the list of profiles', async ({ page }) => {
    await page.goto('/');
    await redeemCode(page, credentials.familyCode);
    await expect(profile(page, credentials.adminName)).toBeVisible();

    await page.context().setOffline(true);

    await expectOfflineBand(page);
    await expectNothingDimmed(page);
  });

  test('E01-REQ-159, E01-REQ-160: «Escribe tu PIN» at 360×740', { tag: '@desktop' }, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await reachPinPad(page, credentials);

    await expectPadSurvives(page);
  });

  test('E01-REQ-159, E01-REQ-160: «Elige un PIN nuevo» at 360×740, both writings', {
    tag: '@desktop',
  }, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await reachChoice(page);
    await expectPadSurvives(page);

    await typePin(page, pinOtherThan(credentials.temporaryPin));
    await expect(page.getByText(LABELS.repeatPin, { exact: true })).toBeVisible();
    await expectPadSurvives(page);
  });

  test('E01-REQ-159, E01-REQ-160: Casa', async ({ page }) => {
    await reachHome(page);

    await page.context().setOffline(true);

    await expectOfflineBand(page);
    await expectNothingDimmed(page);
  });

  // «Salir» moved from Casa to «Yo» with story 1.2.
  test('E01-REQ-159, E01-REQ-160: «Salir» on Yo', async ({ page }) => {
    await reachHome(page);
    await page.getByRole('button', { name: LABELS.me, exact: true }).click();
    const leave = page.getByRole('button', { name: LABELS.signOut, exact: true });
    await expect(leave).toBeVisible();

    await page.context().setOffline(true);

    await expectOfflineBand(page);
    await expectDisabledStyle(leave);
    await expectNothingDimmed(page);
  });

  for (const width of [320, 360]) {
    test(`E01-REQ-159: at ${width} px with text at 200 % the band and its icon are in view`, {
      tag: '@desktop',
    }, async ({ page }) => {
      await page.setViewportSize({ width, height: width === 320 ? 640 : 740 });
      await doubleTextSize(page);
      await reachPinPad(page, credentials);

      await page.context().setOffline(true);

      await expectOfflineBand(page);
      await expect(offlineBand(page)).toBeInViewport({ ratio: 1 });
      await expectNoSidewaysScroll(page);
    });
  }
});

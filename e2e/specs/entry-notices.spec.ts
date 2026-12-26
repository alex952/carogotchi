/** Story 1.7: the warnings of the entry flow. Contracts in `apps/api/test/CONTRACTS-1.7.md`. */
import { expect, type Page, test } from '@playwright/test';
import { type Credentials, freshClanAdmin } from '../support/clan';
import { useOwnAddress } from '../support/client';
import {
  addBlockedProfiles,
  BLOCKED,
  closeClanAdminSessions,
  expireClanAdminSessions,
  removeBlockedProfiles,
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
  comeBackToTheApp,
  expectFocusInPad,
  expectIcon,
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
      test(`E01-REQ-154, E01-REQ-97: at ${width} px with text at 200 % the screen moves to the warning of ${left}, without a transition`, async ({
        page,
      }) => {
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
        await expectLegibleFigures(page);
        await expectNoSidewaysScroll(page);
        const seen = await page.evaluate(() => (window as unknown as { seen: number[] }).seen);
        // A transition would pass through many positions.
        expect(new Set(seen).size, `positions: ${seen}`).toBeLessThanOrEqual(2);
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

  test('E01-REQ-155: shown above the pad, stays while the PIN is typed and goes with the right one', async ({
    page,
  }) => {
    const watch = watchAnswers(page);
    watch.expect(...NOBODY_YET);
    await page.clock.install();
    const pin = await reachHome(page);
    await expect(expiredLine(page)).toHaveCount(0);
    expireClanAdminSessions();
    watch.expect('401 /api/me');
    await comeBackToTheApp(page);

    await expect(expiredLine(page)).toBeVisible();
    await expectAbove(expiredLine(page), key(page, '1'));
    await expect(warning(page)).toHaveCount(0);
    await expect(message(page, LABELS.wrongPin)).toHaveCount(0);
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

  test('E01-REQ-155: stays while an answer is awaited, and «No ha podido ser» takes its place', async ({
    page,
  }) => {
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

    watch.expect('401 /api/me');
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
    test(`E01-REQ-155, E01-REQ-97: at ${width} px with text at 200 % the line is in view`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: width === 320 ? 640 : 740 });
      await doubleTextSize(page);
      await page.clock.install();

      await expiredOnCasa(page);

      await expect(expiredLine(page)).toBeInViewport({ ratio: 1 });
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
  });

  for (const width of [320, 360]) {
    test(`E01-REQ-156, E01-REQ-97: at ${width} px with text at 200 % the hint is in view when the screen opens`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: width === 320 ? 640 : 740 });
      await doubleTextSize(page);

      await reachChoice(page);

      await expect(hint(page)).toBeInViewport({ ratio: 1 });
      await expectLegibleFigures(page);
      await expectNoSidewaysScroll(page);
    });
  }
});

test.describe('where a screen opens', () => {
  test('E01-REQ-97, E01-REQ-156: at 320 px with text at 200 % each step starts at its top, also going back and forward', async ({
    page,
  }) => {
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
    await expect(heading(page, LABELS.chooseNewPin)).toBeInViewport({ ratio: 1 });
    await expect(hint(page)).toBeInViewport({ ratio: 1 });

    await scrollDown();
    await page.keyboard.type(pin);
    await expect(page.getByText(LABELS.repeatPin, { exact: true })).toBeVisible();
    await expectTop('the second writing');

    await scrollDown();
    await page.goBack();
    await expect(page.getByText(LABELS.repeatPin, { exact: true })).toHaveCount(0);
    await expectTop('back at the first writing');
    await expect(hint(page)).toBeInViewport({ ratio: 1 });
  });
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

  test('E01-REQ-159, E01-REQ-160: «Escribe tu PIN» at 360×740', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await reachPinPad(page, credentials);

    await expectPadSurvives(page);
  });

  test('E01-REQ-159, E01-REQ-160: «Elige un PIN nuevo» at 360×740, both writings', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await reachChoice(page);
    await expectPadSurvives(page);

    await typePin(page, pinOtherThan(credentials.temporaryPin));
    await expect(page.getByText(LABELS.repeatPin, { exact: true })).toBeVisible();
    await expectPadSurvives(page);
  });

  test('E01-REQ-159, E01-REQ-160: Casa', async ({ page }) => {
    await reachHome(page);
    const signOut = page.getByRole('button', { name: LABELS.signOut });

    await page.context().setOffline(true);

    await expectOfflineBand(page);
    await expectDisabledStyle(signOut);
    await expectNothingDimmed(page);
  });

  for (const width of [320, 360]) {
    test(`E01-REQ-159: at ${width} px with text at 200 % the band and its icon are in view`, async ({
      page,
    }) => {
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

import { type Credentials, freshClanAdmin } from '../support/clan';
import { useOwnAddress } from '../support/client';
import {
  backButton,
  button,
  chooseTwice,
  codeField,
  DIGITS,
  doubleTextSize,
  enterButton,
  eraseKey,
  FIRST_VISIT,
  heading,
  home,
  key,
  pinOtherThan,
  profile,
  reachPinPad,
  redeemCode,
  retryButton,
  signOut,
  tabTo,
  typePin,
  watchConsole,
} from '../support/entry';
import {
  expectDisabledStyle,
  expectNothingDimmed,
  expectOfflineBand,
} from '../support/entry-notices';
import { LABELS } from '../support/labels';
import { expect, type Page, test } from '../support/test';

test.beforeEach(({ context, baseURL }) => useOwnAddress(context, baseURL as string));

const sessionCookie = async (page: Page) =>
  (await page.context().cookies()).find((c) => c.name === '__Host-session');

/** Another profile beside the real ones, only in the answer that this page receives. */
const NEIGHBOUR = 'WWWWWWWWWWWW';
const addNeighbour = (page: Page) =>
  page.route('**/api/profiles', async (route) => {
    const response = await route.fetch();
    if (!response.ok()) return route.fulfill({ response });
    const { profiles } = await response.json();
    const id = '3f0c2c52-6f0e-4b53-9d0b-0a8f5a3f1c11';
    profiles.push({ id, displayName: NEIGHBOUR, avatarId: 'avatar-2' });
    return route.fulfill({ response, json: { profiles } });
  });

/** The server answers the login at once, and the page receives nothing until `release`. */
async function delayLogin(page: Page) {
  let release = () => {};
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });
  let sent = 0;
  await page.route('**/api/session/login', async (route) => {
    sent += 1;
    const response = await route.fetch();
    await released;
    // The page may have given this request up.
    await route.fulfill({ response }).catch(() => {});
  });
  return { release, sent: () => sent };
}

const focusIsInPad = (page: Page) =>
  page.evaluate(() => !!document.activeElement?.closest('.pin-pad'));

async function expectPadSpacing(page: Page) {
  const boxes = [];
  for (const name of [...DIGITS, LABELS.erase]) {
    const box = await key(page, name).boundingBox();
    if (!box) throw new Error(`key ${name} has no box`);
    // `spacing.touch-action`.
    expect(box.height, `height of ${name}`).toBeGreaterThanOrEqual(64);
    expect(box.width, `width of ${name}`).toBeGreaterThanOrEqual(64);
    boxes.push({ name, ...box });
  }
  for (const [i, a] of boxes.entries()) {
    for (const b of boxes.slice(i + 1)) {
      const gapX = Math.max(a.x - (b.x + b.width), b.x - (a.x + a.width));
      const gapY = Math.max(a.y - (b.y + b.height), b.y - (a.y + a.height));
      // `spacing.2`.
      expect(Math.max(gapX, gapY), `gap ${a.name}-${b.name}`).toBeGreaterThanOrEqual(7.5);
    }
  }
}

/** Nothing sticks out of the page or of its own box. */
async function expectNothingCut(page: Page) {
  const cut = await page.evaluate(() => {
    const root = document.documentElement;
    // The heading of Casa is only for screen readers, so nobody can see it cut.
    const seen = 'h1:not(.visually-hidden), .title, button, input';
    const wide = [...document.querySelectorAll<HTMLElement>(seen)].filter(
      (e) => e.scrollWidth > e.clientWidth || e.getBoundingClientRect().right > root.clientWidth,
    );
    const page = root.scrollWidth > root.clientWidth ? ['the page'] : [];
    return [...page, ...wide.map((e) => `${e.tagName} ${e.textContent}`)];
  });
  expect(cut).toEqual([]);

  /** Words split between two lines although they fit in a line of their own. */
  const broken = await page.evaluate(() => {
    const words: string[] = [];
    for (const element of document.querySelectorAll<HTMLElement>(
      'h1:not(.visually-hidden), .title',
    )) {
      const text = element.firstChild as Text;
      const parent = element.parentElement as HTMLElement;
      const { paddingLeft, paddingRight } = getComputedStyle(parent);
      const room =
        parent.clientWidth - Number.parseFloat(paddingLeft) - Number.parseFloat(paddingRight);
      for (const { 0: word, index } of text.data.matchAll(/\S+/g)) {
        const range = document.createRange();
        range.setStart(text, index);
        range.setEnd(text, index + word.length);
        const pieces = [...range.getClientRects()];
        const lines = new Set(pieces.map((piece) => Math.round(piece.bottom / 10)));
        const width = pieces.reduce((sum, piece) => sum + piece.width, 0);
        if (lines.size > 1 && width <= room) words.push(word);
      }
    }
    return words;
  });
  expect(broken).toEqual([]);
}

/** A code of the right shape that nobody was given: 50 bits make a match unthinkable. */
const INVALID_CODE = 'ZZZZZ-ZZZZZ';

test.describe('screens that need no Clan', () => {
  test('E01-REQ-39: asks for the Family code in Spanish, without horizontal scroll', {
    tag: '@desktop',
  }, async ({ page }) => {
    const { errors, expect401 } = watchConsole(page);
    expect401(...FIRST_VISIT);
    await page.goto('/');

    await expect(codeField(page)).toBeVisible();
    await expect(enterButton(page)).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', /^es/);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
  });

  test('E01-REQ-21, E01-REQ-139: an invalid code shows the message and no reason', {
    tag: '@ci',
  }, async ({ page }) => {
    const { errors, expect401 } = watchConsole(page);
    expect401(...FIRST_VISIT);
    await page.goto('/');
    await expect(codeField(page)).toBeVisible();
    expect401('/api/device-pass/redeem');

    for (const code of [INVALID_CODE, 'corto']) {
      await redeemCode(page, code);
      await expect(page.getByText(LABELS.invalidCode)).toBeVisible();
      await expect(page.getByText(/anulad|no existe|family_code_invalid/i)).toHaveCount(0);
      await expect(codeField(page)).toBeVisible();
    }
    expect(errors).toEqual([]);
  });

  test('the console watch reports a 401 that its step does not expect', async ({ page }) => {
    const { errors, expect401 } = watchConsole(page);
    expect401(...FIRST_VISIT);
    await page.goto('/');
    await expect(codeField(page)).toBeVisible();
    expect(errors).toEqual([]);

    expect401('/api/session/login');
    await page.evaluate(() => fetch('/api/me').then((response) => response.status));

    await expect.poll(() => errors).toEqual([expect.stringMatching(/401.*\/api\/me$/)]);
  });

  test('E01-REQ-41: without connection says so and disables the actions', async ({
    page,
    context,
  }) => {
    await page.goto('/');
    await expect(codeField(page)).toBeVisible();

    await context.setOffline(true);

    await expect(page.getByText(LABELS.offline)).toBeVisible();
    await expect(enterButton(page)).toBeDisabled();
    await expectOfflineBand(page);
    await expectDisabledStyle(enterButton(page));
    await expectNothingDimmed(page);
  });

  test('E01-REQ-98: a load of more than 10 seconds offers to retry', async ({ page }) => {
    await page.clock.install();
    // The API never answers.
    await page.route('**/api/**', () => {});
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const retry = retryButton(page);
    await expect(page.getByText(LABELS.loading)).toBeVisible();

    await page.clock.runFor(8_000);
    await expect(retry).toHaveCount(0);
    await page.clock.runFor(3_000);

    await expect(retry).toBeVisible();
    await expect(page.getByText(LABELS.loading)).toBeVisible();
  });

  test('E01-REQ-99: a failed action says so and offers to retry', async ({ page }) => {
    await page.route('**/api/device-pass/redeem', (route) =>
      route.fulfill({
        status: 500,
        json: { error: { code: 'internal', requestId: 'invented' } },
      }),
    );
    await page.goto('/');

    await redeemCode(page, INVALID_CODE);

    await expect(page.getByText(LABELS.actionFailed)).toBeVisible();
    await expect(retryButton(page)).toBeVisible();
    await expect(codeField(page)).toBeVisible();
    await expect(page.getByText(LABELS.invalidCode)).toHaveCount(0);
  });
});

test.describe('the clan admin', () => {
  test.skip(!!process.env.E2E_BASE_URL, 'needs the local operator secret and a local database');

  let credentials: Credentials;

  test.beforeEach(async ({ request, baseURL }) => {
    credentials = await freshClanAdmin(request, baseURL as string);
  });

  test('E01-REQ-19, 23, 24, 35, 90: enters, chooses a PIN, leaves and enters again', {
    tag: '@ci',
  }, async ({ page }) => {
    const { errors, expect401 } = watchConsole(page);
    const newPin = pinOtherThan(credentials.temporaryPin);

    expect401(...FIRST_VISIT);
    await page.goto('/');
    await expect(codeField(page)).toBeVisible();
    expect401();
    await redeemCode(page, credentials.familyCode.replace('-', '').toLowerCase());
    await profile(page, credentials.adminName).click();
    await typePin(page, credentials.temporaryPin);

    await expect(page.getByText(LABELS.chooseNewPin)).toBeVisible();
    await expect(home(page)).toHaveCount(0);
    await chooseTwice(page, newPin);
    await expect(home(page)).toBeVisible();
    await expect(button(page, LABELS.adopt)).toBeVisible();

    const session = await sessionCookie(page);
    expect(session).toMatchObject({
      httpOnly: true,
      secure: true,
      sameSite: 'Strict',
      path: '/',
    });
    const readable = await page.evaluate(() => ({
      cookie: document.cookie,
      storage: JSON.stringify([{ ...localStorage }, { ...sessionStorage }]),
    }));
    expect(readable.cookie).not.toContain('__Host-');
    for (const { name, value } of await page.context().cookies()) {
      expect(readable.storage, `${name} in web storage`).not.toContain(value);
      expect(readable.cookie, `${name} in document.cookie`).not.toContain(value);
    }

    await signOut(page);
    // The device keeps its pass: it goes back to the profiles, not to the code.
    await expect(profile(page, credentials.adminName)).toBeVisible();
    await expect(codeField(page)).toHaveCount(0);
    expect(await sessionCookie(page)).toBeUndefined();

    expect401('/api/me');
    await page.reload();
    await profile(page, credentials.adminName).click();
    expect401();
    await typePin(page, newPin);
    await expect(home(page)).toBeVisible();
    await expect(page.getByText(LABELS.chooseNewPin)).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('E01-REQ-24: the choice of PIN cannot be skipped by reloading', { tag: '@ci' }, async ({
    page,
  }) => {
    await reachPinPad(page, credentials);
    await typePin(page, credentials.temporaryPin);
    await expect(page.getByText(LABELS.chooseNewPin)).toBeVisible();

    await page.goto('/');

    await expect(page.getByText(LABELS.chooseNewPin)).toBeVisible();
    await expect(home(page)).toHaveCount(0);
  });

  test('E01-REQ-26: two different PINs show «No son iguales» and save nothing', async ({
    page,
  }) => {
    const sent: string[] = [];
    page.on('request', (r) => {
      if (r.url().endsWith('/api/me/pin/choose')) sent.push(r.method());
    });
    await reachPinPad(page, credentials);
    await typePin(page, credentials.temporaryPin);
    await expect(page.getByText(LABELS.chooseNewPin)).toBeVisible();
    const first = pinOtherThan(credentials.temporaryPin);

    await typePin(page, first);
    await typePin(page, pinOtherThan(credentials.temporaryPin, first));

    await expect(page.getByText(LABELS.pinsDiffer)).toBeVisible();
    expect(sent).toEqual([]);
    // From the start again, without assuming which step the screen went back to.
    await page.reload();
    await chooseTwice(page, first);
    await expect(home(page)).toBeVisible();
    expect(sent).toEqual(['POST']);
  });

  test('E01-REQ-23: a wrong PIN shows «Prueba otra vez» and empties the pad', {
    tag: '@ci',
  }, async ({ page }) => {
    const { errors, expect401 } = watchConsole(page);
    expect401(...FIRST_VISIT);
    await reachPinPad(page, credentials);
    expect401('/api/session/login');

    await typePin(page, pinOtherThan(credentials.temporaryPin));

    await expect(page.getByText(LABELS.wrongPin)).toBeVisible();
    expect401();
    await expect(home(page)).toHaveCount(0);
    expect(await sessionCookie(page)).toBeUndefined();
    await typePin(page, credentials.temporaryPin);
    await expect(page.getByText(LABELS.chooseNewPin)).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('E01-REQ-142: a login whose pass is gone goes back to the Family code', {
    tag: '@ci',
  }, async ({ page }) => {
    await reachPinPad(page, credentials);
    await page.context().clearCookies();

    await typePin(page, credentials.temporaryPin);

    await expect(codeField(page)).toBeVisible();
    await expect(home(page)).toHaveCount(0);
  });

  test('E01-REQ-94: the PIN pad takes the physical keyboard and sends the fourth digit', {
    tag: '@desktop',
  }, async ({ page }) => {
    await reachPinPad(page, credentials);
    for (const digit of DIGITS) await expect(key(page, digit)).toBeVisible();
    await expect(eraseKey(page)).toBeVisible();
    const pin = credentials.temporaryPin;
    const slip = pin[1] === '9' ? '8' : '9';

    await page.keyboard.type(`${pin[0]}${slip}`);
    await expect(page.getByText(LABELS.pinProgress(2))).toBeAttached();
    await expect(eraseKey(page)).toBeVisible();
    await page.keyboard.press('Backspace');
    await expect(page.getByText(LABELS.pinProgress(1))).toBeAttached();
    await page.keyboard.type(pin.slice(1));

    await expect(page.getByText(LABELS.chooseNewPin)).toBeVisible();
  });

  test('E01-REQ-94, E01-REQ-96: the PIN pad works with Tab, Enter and Space', {
    tag: '@desktop',
  }, async ({ page }) => {
    await reachPinPad(page, credentials);
    for (const digit of DIGITS) await tabTo(page, key(page, digit));
    const pin = credentials.temporaryPin;

    await tabTo(page, key(page, pin[0] as string));
    await page.keyboard.press('Enter');
    await tabTo(page, eraseKey(page));
    await page.keyboard.press('Enter');
    await expect(page.getByText(LABELS.pinProgress(0))).toBeAttached();
    for (const [index, digit] of [...pin].entries()) {
      await tabTo(page, key(page, digit));
      await page.keyboard.press(index % 2 ? 'Space' : 'Enter');
    }

    await expect(page.getByText(LABELS.chooseNewPin)).toBeVisible();
  });

  test('E01-REQ-95, E01-REQ-96: PIN keys have the size, spacing, colours and focus ring of DESIGN.md', {
    tag: '@desktop',
  }, async ({ page }) => {
    await reachPinPad(page, credentials);
    await expectPadSpacing(page);

    const one = key(page, '1');
    // `pin-key`: `cream` with `ink`, in the `number` typography.
    await expect(one).toHaveCSS('background-color', 'rgb(255, 244, 224)');
    await expect(one).toHaveCSS('color', 'rgb(43, 34, 51)');
    // DESIGN.md, Typography: «toda cifra […] va en Atkinson Hyperlegible negrita».
    await expect(one).toHaveCSS('font-family', /Atkinson Hyperlegible/);
    await expect(one).toHaveCSS('font-weight', '700');
    await expect(one).toHaveCSS('font-size', '24px');

    await tabTo(page, one);
    // `focus-ring`: 4 px in `sea`, `ink` or `sun` according to the background.
    await expect(one).toHaveCSS('outline-style', 'solid');
    await expect(one).toHaveCSS('outline-width', '4px');
    await expect(one).toHaveCSS('outline-color', /^rgb\((45, 106, 159|43, 34, 51|255, 211, 92)\)$/);
  });

  test('E01-REQ-96: works with reduced motion, with no endless animation', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const { errors, expect401 } = watchConsole(page);
    expect401(...FIRST_VISIT);
    const endless = () =>
      page.evaluate(
        () =>
          document
            .getAnimations()
            .filter((a) => a.effect?.getTiming().iterations === Number.POSITIVE_INFINITY).length,
      );

    await reachPinPad(page, credentials);
    expect(await endless()).toBe(0);
    await typePin(page, credentials.temporaryPin);
    await chooseTwice(page, pinOtherThan(credentials.temporaryPin));

    await expect(home(page)).toBeVisible();
    expect(await endless()).toBe(0);
    expect(errors).toEqual([]);
  });

  test('E01-REQ-23, AD-14: nobody can leave a login that is on its way', async ({ page }) => {
    const { release, sent } = await delayLogin(page);
    await reachPinPad(page, credentials);
    await typePin(page, credentials.temporaryPin);
    await expect.poll(sent).toBe(1);

    await expect(page.getByText(LABELS.loading)).toBeVisible();
    await expect(backButton(page)).toBeDisabled();
    await backButton(page).click({ force: true });
    await page.evaluate(() => history.back());
    // Time for the browser to go back and for the page to undo it.
    await page.waitForTimeout(300);
    await expect(eraseKey(page)).toBeVisible();
    await expect(heading(page, LABELS.chooseProfile)).toHaveCount(0);
    release();

    await expect(heading(page, LABELS.chooseNewPin)).toBeVisible();
  });

  for (const [how, leave] of [
    ['«Atrás»', (page: Page) => backButton(page).click()],
    ['the browser', (page: Page) => page.evaluate(() => history.back())],
  ] as const) {
    test(`E01-REQ-23, AD-14: a login given up with ${how} opens nothing for the next person`, {
      // «Atrás» is a variant of the same refusal: the browser one stays in CI.
      tag: how === 'the browser' ? '@ci' : [],
    }, async ({ page }) => {
      await page.clock.install();
      await addNeighbour(page);
      const { release, sent } = await delayLogin(page);
      await reachPinPad(page, credentials);
      await typePin(page, credentials.temporaryPin);
      await expect.poll(sent).toBe(1);
      await page.clock.runFor(11_000);

      await leave(page);
      await expect(heading(page, LABELS.chooseProfile)).toBeVisible();
      await profile(page, NEIGHBOUR).click();
      await expect(eraseKey(page)).toBeVisible();
      release();
      await page.waitForTimeout(300);

      await expect(page.getByText(NEIGHBOUR)).toBeVisible();
      await expect(heading(page, LABELS.chooseNewPin)).toHaveCount(0);
      expect(await sessionCookie(page)).toBeUndefined();
      const status = await page.evaluate(() => fetch('/api/me').then((r) => r.status));
      expect(status, 'nobody has a session in this browser').toBe(401);
    });
  }

  test('E01-REQ-99: a login that does not answer in 10 seconds has failed, and the PIN is written again', async ({
    page,
  }) => {
    await page.clock.install();
    let sent = 0;
    await page.route('**/api/session/login', async (route) => {
      sent += 1;
      if (sent > 1) await route.continue();
    });
    await reachPinPad(page, credentials);
    await typePin(page, credentials.temporaryPin);

    await page.clock.runFor(8_000);
    await expect(page.getByText(LABELS.loading)).toBeVisible();
    await expect(backButton(page)).toBeDisabled();
    await page.clock.runFor(3_000);
    await expect(page.getByText(LABELS.actionFailed)).toBeVisible();
    await expect(page.getByText(LABELS.loading)).toHaveCount(0);
    // Ruling of story 1.4: a login is never sent again without its PIN being written again.
    await expect(retryButton(page)).toHaveCount(0);
    await expect(backButton(page)).toBeEnabled();
    await expect(page.getByText(LABELS.pinProgress(0))).toBeAttached();
    expect(sent).toBe(1);

    await typePin(page, credentials.temporaryPin);
    await expect(heading(page, LABELS.chooseNewPin)).toBeVisible();
    expect(sent).toBe(2);
  });

  test('E01-REQ-99: a login that fails says so and keeps the focus on the pad', async ({
    page,
  }) => {
    await page.route('**/api/session/login', (route) => route.abort());
    await reachPinPad(page, credentials);
    await typePin(page, credentials.temporaryPin);
    await expect(page.getByText(LABELS.actionFailed)).toBeVisible();
    await expect(backButton(page)).toBeEnabled();
    await expect(retryButton(page)).toHaveCount(0);
    expect(await focusIsInPad(page)).toBe(true);

    await page.unroute('**/api/session/login');
    await typePin(page, credentials.temporaryPin);
    await expect(heading(page, LABELS.chooseNewPin)).toBeVisible();
  });

  test('back and forward move one step, and the history keeps no data', { tag: '@ci' }, async ({
    page,
  }) => {
    await page.goto('/');
    await redeemCode(page, credentials.familyCode);
    await expect(heading(page, LABELS.chooseProfile)).toBeVisible();
    await page.goBack();
    await expect(codeField(page)).toBeVisible();
    await expect(codeField(page)).toHaveValue('');
    await page.goForward();
    await expect(heading(page, LABELS.chooseProfile)).toBeVisible();

    await profile(page, credentials.adminName).click();
    await key(page, '1').click();
    await page.goBack();
    await expect(heading(page, LABELS.chooseProfile)).toBeVisible();
    await page.goForward();
    await expect(eraseKey(page)).toBeVisible();
    await expect(page.getByText(LABELS.pinProgress(0))).toBeAttached();
    await backButton(page).click();
    await expect(heading(page, LABELS.chooseProfile)).toBeVisible();
    await page.goBack();
    await expect(codeField(page)).toBeVisible();
    await page.goForward();
    await page.goForward();
    await expect(eraseKey(page)).toBeVisible();

    const { url, state } = await page.evaluate(() => ({
      url: location.href,
      state: history.state,
    }));
    expect(new URL(url).pathname + new URL(url).search + new URL(url).hash).toBe('/');
    expect(state).toEqual({ depth: 2 });
  });

  test('E01-REQ-24: neither back nor forward skips the choice of PIN', { tag: '@ci' }, async ({
    page,
  }) => {
    await reachPinPad(page, credentials);
    await typePin(page, credentials.temporaryPin);
    await expect(heading(page, LABELS.chooseNewPin)).toBeVisible();
    const pin = pinOtherThan(credentials.temporaryPin);

    // The way back exists in the browser, and the page undoes it.
    await page.evaluate(() => history.back());
    await page.waitForTimeout(300);
    await expect(heading(page, LABELS.chooseNewPin)).toBeVisible();
    await expect(page.getByText(LABELS.repeatPin, { exact: true })).toHaveCount(0);

    await typePin(page, pin);
    await expect(page.getByText(LABELS.repeatPin, { exact: true })).toBeVisible();
    await page.goBack();
    await expect(page.getByText(LABELS.repeatPin, { exact: true })).toHaveCount(0);
    await expect(heading(page, LABELS.chooseNewPin)).toBeVisible();
    await page.goForward();
    await expect(page.getByText(LABELS.repeatPin, { exact: true })).toBeVisible();
    await expect(home(page)).toHaveCount(0);

    await typePin(page, pin);
    await expect(home(page)).toBeVisible();
  });

  test('from Casa no move of the browser opens an earlier step', async ({ page }) => {
    await reachPinPad(page, credentials);
    await typePin(page, credentials.temporaryPin);
    await chooseTwice(page, pinOtherThan(credentials.temporaryPin));
    await expect(home(page)).toBeVisible();
    await expect.poll(() => page.evaluate(() => history.state?.depth ?? 0)).toBe(0);

    await page.evaluate(() => history.forward());
    await page.waitForTimeout(300);
    await expect(home(page)).toBeVisible();

    // Casa is the first step: back leaves the page, and coming back opens Casa again.
    await page.goBack();
    expect(page.url()).toBe('about:blank');
    await page.goForward();
    await expect(home(page)).toBeVisible();
    await expect(eraseKey(page)).toHaveCount(0);
  });

  test('after a reload in the middle, back leaves the page instead of repeating steps', async ({
    page,
  }) => {
    await reachPinPad(page, credentials);

    await page.reload();

    await expect(heading(page, LABELS.chooseProfile)).toBeVisible();
    await expect.poll(() => page.evaluate(() => history.state?.depth ?? 0)).toBe(0);
    await page.goBack();
    expect(page.url()).toBe('about:blank');
  });

  test('E01-REQ-96: the focus and the live region stay on the pad after each PIN', async ({
    page,
  }) => {
    await reachPinPad(page, credentials);
    const progress = page.getByRole('status').filter({ hasText: /de 4/ });
    const mark = () => progress.evaluate((element) => element.setAttribute('data-mark', ''));
    const expectSamePad = async () => {
      await expect(page.getByText(LABELS.pinProgress(0))).toBeAttached();
      await expect(progress).toHaveAttribute('data-mark', '');
      expect(await focusIsInPad(page)).toBe(true);
    };
    await mark();

    await typePin(page, pinOtherThan(credentials.temporaryPin));
    await expect(page.getByText(LABELS.wrongPin)).toBeVisible();
    await expectSamePad();

    await typePin(page, credentials.temporaryPin);
    await expect(heading(page, LABELS.chooseNewPin)).toBeVisible();
    await mark();
    const first = pinOtherThan(credentials.temporaryPin);
    await typePin(page, first);
    await expect(page.getByText(LABELS.repeatPin, { exact: true })).toBeVisible();
    await expectSamePad();

    await typePin(page, pinOtherThan(credentials.temporaryPin, first));
    await expect(page.getByText(LABELS.pinsDiffer)).toBeVisible();
    await expectSamePad();
  });

  test('E01-REQ-26: «Atrás» on the second writing lets the first one be written again', async ({
    page,
  }) => {
    await reachPinPad(page, credentials);
    await typePin(page, credentials.temporaryPin);
    await expect(heading(page, LABELS.chooseNewPin)).toBeVisible();
    await expect(backButton(page)).toHaveCount(0);
    const slip = pinOtherThan(credentials.temporaryPin);
    await typePin(page, slip);
    await expect(page.getByText(LABELS.repeatPin, { exact: true })).toBeVisible();

    await backButton(page).click();

    await expect(page.getByText(LABELS.repeatPin, { exact: true })).toHaveCount(0);
    await expect(backButton(page)).toHaveCount(0);
    await expect(page.getByText(LABELS.pinProgress(0))).toBeAttached();
    expect(await focusIsInPad(page), 'the button that had the focus is gone').toBe(true);
    await chooseTwice(page, pinOtherThan(credentials.temporaryPin, slip));
    await expect(home(page)).toBeVisible();
  });

  test('E01-REQ-95: headings and names use the display font of DESIGN.md without ligatures', async ({
    page,
  }) => {
    await addNeighbour(page);
    await page.goto('/');
    await redeemCode(page, credentials.familyCode);

    const screenTitle = heading(page, LABELS.chooseProfile);
    const name = page.getByText(NEIGHBOUR);
    for (const text of [screenTitle, name]) {
      await expect(text).toHaveCSS('font-family', /^"Caromagotchi Digits", "Jersey 20"/);
      await expect(text).toHaveCSS('font-variant-ligatures', 'none');
      await expect(text).toHaveCSS('font-weight', '400');
    }
    // `typography.display` and `typography.title`.
    await expect(screenTitle).toHaveCSS('font-size', '34px');
    await expect(name).toHaveCSS('font-size', '26px');
    const loaded = await page.evaluate(async () => {
      const fonts = await document.fonts.load('26px "Jersey 20"', 'á');
      return fonts.map((font) => font.status);
    });
    expect(loaded).toEqual(['loaded']);
  });

  for (const width of [360, 320]) {
    for (const textSize of [100, 200]) {
      test(`E01-REQ-96: at ${width} px with text at ${textSize} % nothing is cut`, {
        tag: '@desktop',
      }, async ({ page }) => {
        await page.setViewportSize({ width, height: 740 });
        if (textSize === 200) await doubleTextSize(page);
        await addNeighbour(page);
        await page.goto('/');
        await expect(codeField(page)).toBeVisible();
        const rem = await page.evaluate(() =>
          Number.parseFloat(getComputedStyle(document.documentElement).fontSize),
        );
        expect(rem).toBe((16 * textSize) / 100);

        // The widest letters that a code can have.
        await codeField(page).fill('WWWWW-WWWWW');
        await expectNothingCut(page);
        if (textSize === 100) await expect(codeField(page)).toHaveCSS('font-size', '24px');

        await redeemCode(page, credentials.familyCode);
        await expect(profile(page, NEIGHBOUR)).toBeVisible();
        await expectNothingCut(page);

        await profile(page, NEIGHBOUR).click();
        await expect(eraseKey(page)).toBeVisible();
        await expectNothingCut(page);
        await expectPadSpacing(page);

        await backButton(page).click();
        await profile(page, credentials.adminName).click();
        await typePin(page, credentials.temporaryPin);
        await expect(heading(page, LABELS.chooseNewPin)).toBeVisible();
        await expectNothingCut(page);
        const pin = pinOtherThan(credentials.temporaryPin);
        await typePin(page, pin);
        await expect(backButton(page)).toBeVisible();
        await expectNothingCut(page);
        await typePin(page, pin);
        await expect(home(page)).toBeVisible();
        await expectNothingCut(page);
      });
    }
  }
});

import { expect, type Page, test } from '@playwright/test';
import { type Credentials, freshClanAdmin } from '../support/clan';
import {
  chooseTwice,
  codeField,
  DIGITS,
  enterButton,
  eraseKey,
  home,
  key,
  pinOtherThan,
  profile,
  reachPinPad,
  redeemCode,
  tabTo,
  typePin,
  watchConsole,
} from '../support/entry';
import { LABELS } from '../support/labels';

const sessionCookie = async (page: Page) =>
  (await page.context().cookies()).find((c) => c.name === '__Host-session');

/** A code of the right shape that nobody was given: 50 bits make a match unthinkable. */
const INVALID_CODE = 'ZZZZZ-ZZZZZ';

test.describe('screens that need no Clan', () => {
  test('E01-REQ-39: asks for the Family code in Spanish, without horizontal scroll', async ({
    page,
  }) => {
    const errors = watchConsole(page);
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

  test('E01-REQ-21, E01-REQ-139: an invalid code shows the message and no reason', async ({
    page,
  }) => {
    const errors = watchConsole(page);
    await page.goto('/');

    for (const code of [INVALID_CODE, 'corto']) {
      await redeemCode(page, code);
      await expect(page.getByText(LABELS.invalidCode)).toBeVisible();
      await expect(page.getByText(/anulad|no existe|family_code_invalid/i)).toHaveCount(0);
      await expect(codeField(page)).toBeVisible();
    }
    expect(errors).toEqual([]);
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
  });

  test('E01-REQ-98: a load of more than 10 seconds offers to retry', async ({ page }) => {
    await page.clock.install();
    // The API never answers.
    await page.route('**/api/**', () => {});
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const retry = page.getByRole('button', { name: LABELS.retry });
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
    await expect(page.getByRole('button', { name: LABELS.retry })).toBeVisible();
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

  test('E01-REQ-19, 23, 24, 35, 90: enters, chooses a PIN, leaves and enters again', async ({
    page,
  }) => {
    const errors = watchConsole(page);
    const newPin = pinOtherThan(credentials.temporaryPin);

    await page.goto('/');
    await redeemCode(page, credentials.familyCode.replace('-', '').toLowerCase());
    await profile(page, credentials.adminName).click();
    await typePin(page, credentials.temporaryPin);

    await expect(page.getByText(LABELS.chooseNewPin)).toBeVisible();
    await expect(home(page)).toHaveCount(0);
    await chooseTwice(page, newPin);
    await expect(home(page)).toBeVisible();
    await expect(page.getByText(LABELS.homePlaceholder)).toBeVisible();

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

    await page.getByRole('button', { name: LABELS.signOut }).click();
    // The device keeps its pass: it goes back to the profiles, not to the code.
    await expect(profile(page, credentials.adminName)).toBeVisible();
    await expect(codeField(page)).toHaveCount(0);
    expect(await sessionCookie(page)).toBeUndefined();

    await page.reload();
    await profile(page, credentials.adminName).click();
    await typePin(page, newPin);
    await expect(home(page)).toBeVisible();
    await expect(page.getByText(LABELS.chooseNewPin)).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('E01-REQ-24: the choice of PIN cannot be skipped by reloading', async ({ page }) => {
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

  test('E01-REQ-23: a wrong PIN shows «Prueba otra vez» and empties the pad', async ({ page }) => {
    const errors = watchConsole(page);
    await reachPinPad(page, credentials);

    await typePin(page, pinOtherThan(credentials.temporaryPin));

    await expect(page.getByText(LABELS.wrongPin)).toBeVisible();
    await expect(home(page)).toHaveCount(0);
    expect(await sessionCookie(page)).toBeUndefined();
    await typePin(page, credentials.temporaryPin);
    await expect(page.getByText(LABELS.chooseNewPin)).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('E01-REQ-142: a login whose pass is gone goes back to the Family code', async ({ page }) => {
    await reachPinPad(page, credentials);
    await page.context().clearCookies();

    await typePin(page, credentials.temporaryPin);

    await expect(codeField(page)).toBeVisible();
    await expect(home(page)).toHaveCount(0);
  });

  test('E01-REQ-94: the PIN pad takes the physical keyboard and sends the fourth digit', async ({
    page,
  }) => {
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

  test('E01-REQ-94, E01-REQ-96: the PIN pad works with Tab, Enter and Space', async ({ page }) => {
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

  test('E01-REQ-95, E01-REQ-96: PIN keys have the size, spacing, colours and focus ring of DESIGN.md', async ({
    page,
  }) => {
    await reachPinPad(page, credentials);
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

    const one = key(page, '1');
    // `pin-key`: `cream` with `ink`, in the `number` typography.
    await expect(one).toHaveCSS('background-color', 'rgb(255, 244, 224)');
    await expect(one).toHaveCSS('color', 'rgb(43, 34, 51)');
    await expect(one).toHaveCSS('font-family', /Pixelify Sans/);
    await expect(one).toHaveCSS('font-size', '24px');

    await tabTo(page, one);
    // `focus-ring`: 4 px in `sea`, `ink` or `sun` according to the background.
    await expect(one).toHaveCSS('outline-style', 'solid');
    await expect(one).toHaveCSS('outline-width', '4px');
    await expect(one).toHaveCSS('outline-color', /^rgb\((45, 106, 159|43, 34, 51|255, 211, 92)\)$/);
  });

  test('E01-REQ-96: works with reduced motion, with no endless animation', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const errors = watchConsole(page);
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
});

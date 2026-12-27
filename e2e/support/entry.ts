/** Steps of the entry flow. Elements are found by role and accessible name only. */
import { expect, type Locator, type Page } from '@playwright/test';
import type { Credentials } from './clan';
import { LABELS } from './labels';

export const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

export const codeField = (page: Page) =>
  page.getByRole('textbox', { name: LABELS.familyCodeField });
export const enterButton = (page: Page) =>
  page.getByRole('button', { name: LABELS.enter, exact: true });
export const key = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
export const eraseKey = (page: Page) => key(page, LABELS.erase);
export const profile = (page: Page, name: string) => page.getByRole('button', { name });
export const heading = (page: Page, name: string) =>
  page.getByRole('heading', { name, exact: true });
export const backButton = (page: Page) => page.getByRole('button', { name: LABELS.back });
export const retryButton = (page: Page) => page.getByRole('button', { name: LABELS.retry });
export const home = (page: Page) => page.getByRole('heading', { name: LABELS.home });

export async function typePin(page: Page, pin: string) {
  for (const digit of pin) await key(page, digit).click();
}

export async function redeemCode(page: Page, code: string) {
  await codeField(page).fill(code);
  await enterButton(page).click();
}

/** At the PIN pad of the clan admin, or of the profile with that name. */
export async function reachPinPad(page: Page, credentials: Credentials, name?: string) {
  await page.goto('/');
  await redeemCode(page, credentials.familyCode);
  await profile(page, name ?? credentials.adminName).click();
  await expect(eraseKey(page)).toBeVisible();
}

export async function chooseTwice(page: Page, pin: string) {
  await expect(page.getByText(LABELS.chooseNewPin)).toBeVisible();
  await typePin(page, pin);
  await expect(page.getByText(LABELS.repeatPin, { exact: true })).toBeVisible();
  await typePin(page, pin);
}

/** «Salir» is on «Yo», which the avatar button of Casa opens (rulings 1.2). */
export async function signOut(page: Page) {
  await page.getByRole('button', { name: LABELS.me, exact: true }).click();
  await page.getByRole('button', { name: LABELS.signOut, exact: true }).click();
}

/** Strong PINs under E01-REQ-25, different from those given. */
export const pinOtherThan = (...taken: string[]) =>
  ['4071', '6284', '8305', '7392'].find((pin) => !taken.includes(pin)) as string;

/** Moves the focus with Tab alone until it is on `target`. */
export async function tabTo(page: Page, target: Locator) {
  for (let presses = 0; presses < 40; presses += 1) {
    if (await target.evaluate((element) => element === document.activeElement)) return;
    await page.keyboard.press('Tab');
  }
  await expect(target, 'reachable with Tab').toBeFocused();
}

/** Both reads of a visit without a session and without a pass. */
export const FIRST_VISIT = ['/api/me', '/api/profiles'];

/**
 * Collects console errors and uncaught exceptions. Chromium itself logs every 401 answer:
 * `expect401` says which paths may give one from then on, until the next call. None at first.
 */
export function watchConsole(page: Page) {
  const errors: string[] = [];
  let expected: readonly string[] = [];
  page.on('console', (message) => {
    if (message.type() !== 'error') return;
    const { url } = message.location();
    const is401 = /^Failed to load resource: .*status of 401\b/.test(message.text());
    if (is401 && expected.includes(new URL(url).pathname)) return;
    errors.push(`${message.text()} ${url}`);
  });
  page.on('pageerror', (error) => errors.push(error.message));
  return {
    errors,
    expect401: (...paths: string[]) => {
      expected = paths;
    },
  };
}

/** What the browser setting for text at 200 % does: every `rem` is worth double. */
export async function doubleTextSize(page: Page) {
  const devtools = await page.context().newCDPSession(page);
  await devtools.send('Page.setFontSizes', { fontSizes: { standard: 32 } });
}

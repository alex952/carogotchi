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
export const home = (page: Page) => page.getByRole('heading', { name: LABELS.home });

/** The avatar of the header may be a button or a link. */
export const headerAvatar = (page: Page) =>
  page
    .getByRole('button', { name: LABELS.headerAvatar })
    .or(page.getByRole('link', { name: LABELS.headerAvatar }));

export async function typePin(page: Page, pin: string) {
  for (const digit of pin) await key(page, digit).click();
}

export async function redeemCode(page: Page, code: string) {
  await codeField(page).fill(code);
  await enterButton(page).click();
}

export async function reachPinPad(page: Page, credentials: Credentials) {
  await page.goto('/');
  await redeemCode(page, credentials.familyCode);
  await profile(page, credentials.adminName).click();
  await expect(eraseKey(page)).toBeVisible();
}

export async function chooseTwice(page: Page, pin: string) {
  await expect(page.getByText(LABELS.chooseNewPin)).toBeVisible();
  await typePin(page, pin);
  await typePin(page, pin);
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

/**
 * Collects console errors and uncaught exceptions. Chromium itself logs every 401 answer, and
 * the flow has expected ones (no pass yet, wrong code, wrong PIN): only those are ignored.
 */
export function watchConsole(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (message) => {
    const expected = /^Failed to load resource: .*status of 401\b/.test(message.text());
    if (message.type() === 'error' && !expected) errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

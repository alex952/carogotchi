/**
 * Steps of the browser tests of slice A of story 1.3. The screens are those of «Screens» in
 * `apps/api/test/CONTRACTS-1.3.md`.
 */
import { type Browser, expect, type Locator, type Page } from '@playwright/test';
import { useOwnAddress } from './client';
import { backButton, button, heading, redeemCode } from './entry';
import { headingOne, openMe } from './families';
import { LABELS } from './labels';

/** A second phone, at «Elegir perfil» of the Family with that code. */
export async function phoneOfFamily(browser: Browser, baseURL: string, code: string) {
  const context = await browser.newContext({ baseURL });
  await useOwnAddress(context, baseURL);
  const page = await context.newPage();
  await page.goto('/');
  await redeemCode(page, code);
  await expect(heading(page, LABELS.chooseProfile)).toBeVisible();
  return page;
}

/** From Casa to «Mi Familia», by way of «Yo». */
export async function openMyFamily(page: Page) {
  await openMe(page);
  await button(page, LABELS.myFamily).click();
  await expect(headingOne(page, LABELS.myFamily)).toBeVisible();
}

/** The innermost list item with that name: a Member, also inside the item of their Family. */
export const memberItem = (page: Page, name: string) =>
  page
    .getByRole('listitem')
    .filter({ has: page.getByText(name, { exact: true }) })
    .last();

/** Taps the name of a Member, which unfolds their card inside the same item. */
export async function openCard(page: Page, name: string): Promise<Locator> {
  const item = memberItem(page, name);
  const toggle = button(item, name);
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  return item;
}

export const memberName = (scope: Page | Locator) =>
  scope.getByRole('textbox', { name: LABELS.memberNameField, exact: true });

/** Unfolds the form of a new Member, writes the name and taps «Añadir». */
export async function addMemberNamed(scope: Page | Locator, name: string) {
  await button(scope, LABELS.addMember).click();
  await memberName(scope).fill(name);
  await button(scope, LABELS.add).click();
}

/** Writes a new name in an open card and saves it. */
export async function renameTo(card: Locator, name: string) {
  await button(card, LABELS.renameMember).click();
  await memberName(card).fill(name);
  await button(card, LABELS.save).click();
}

/** The screen that shows a temporary PIN once, in place of the list. Returns the PIN. */
export async function shownPin(page: Page, name: string): Promise<string> {
  await expect(headingOne(page, name)).toBeVisible();
  // By role: the screen that this one covers keeps its heading, hidden from everybody.
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
  await expect(page.getByText(LABELS.codeSeenOnce)).toBeVisible();
  const digits = page.getByText(/^\s*\d{4}\s*$/);
  await expect(digits).toHaveCount(1);
  await expect(backButton(page)).toBeVisible();
  await expect(button(page, LABELS.copyCode)).toHaveCount(0);
  await expect(button(page, LABELS.addMember)).toHaveCount(0);
  return (await digits.innerText()).trim();
}

/** Not on the page either, hidden parts included, once its screen is left. */
export async function expectNoPin(page: Page, pin: string) {
  await expect(page.getByText(LABELS.codeSeenOnce)).toHaveCount(0);
  expect(await page.locator('body').textContent()).not.toMatch(wholePin(pin));
  await expectPinNotKept(page, pin);
}

/** Ids are digits and letters too: a PIN counts only as a whole value. */
const wholePin = (pin: string) => new RegExp(`(?<![0-9a-f])${pin}(?![0-9a-f])`);

/**
 * The PIN is not in the address, in the state of the history nor in anything that the browser
 * stores, which holds also while it shows. The port of the address is left out: it has four digits
 * of its own.
 */
export async function expectPinNotKept(page: Page, pin: string) {
  const kept = await page.evaluate(() =>
    JSON.stringify([
      location.pathname + location.search + location.hash,
      history.state,
      { ...localStorage },
      { ...sessionStorage },
      document.cookie,
    ]),
  );
  expect(kept).not.toMatch(wholePin(pin));
  const stores = await page.evaluate(async () => [
    ...(await indexedDB.databases()).map(({ name }) => name),
    ...(await caches.keys()),
  ]);
  expect(stores).toEqual([]);
  const cookies = await page.context().cookies();
  expect(cookies.map(({ value }) => value)).not.toContain(pin);
}

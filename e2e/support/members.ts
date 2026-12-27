/**
 * Steps of the browser tests of slice A of story 1.3. The screens are those of «Screens» in
 * `apps/api/test/CONTRACTS-1.3.md`.
 */
import { expect, type Locator, type Page } from '@playwright/test';
import { backButton, button } from './entry';
import { headingOne, openMe } from './families';
import { LABELS } from './labels';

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
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.getByText(LABELS.codeSeenOnce)).toBeVisible();
  const digits = page.getByText(/^\s*\d{4}\s*$/);
  await expect(digits).toHaveCount(1);
  await expect(backButton(page)).toBeVisible();
  await expect(button(page, LABELS.copyCode)).toHaveCount(0);
  await expect(button(page, LABELS.addMember)).toHaveCount(0);
  return (await digits.innerText()).trim();
}

/**
 * The PIN is not on the page, in the address, in the state of the history nor in anything that the
 * browser stores. The port of the address is left out: it has four digits of its own.
 */
export async function expectNoPin(page: Page, pin: string) {
  await expect(page.getByText(LABELS.codeSeenOnce)).toHaveCount(0);
  const shown = await page.locator('body').innerText();
  const kept = await page.evaluate(() =>
    JSON.stringify([
      location.pathname + location.search + location.hash,
      history.state,
      { ...localStorage },
      { ...sessionStorage },
      document.cookie,
    ]),
  );
  // Ids are digits and letters too: a PIN counts only as a whole value.
  expect(`${shown}\n${kept}`).not.toMatch(new RegExp(`(?<![0-9a-f])${pin}(?![0-9a-f])`));
  const stores = await page.evaluate(async () => [
    ...(await indexedDB.databases()).map(({ name }) => name),
    ...(await caches.keys()),
  ]);
  expect(stores).toEqual([]);
  const cookies = await page.context().cookies();
  expect(cookies.map(({ value }) => value)).not.toContain(pin);
}

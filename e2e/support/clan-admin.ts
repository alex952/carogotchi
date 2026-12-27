/**
 * Steps of the browser tests of slice B of story 1.2: administration of the clan.
 *
 * Rulings 1.2, «Accepted from the slice B implementation»: the code and session buttons of a Family
 * are always visible, and tapping its name unfolds its Members. ASSUMED, because no document draws
 * the screen: a Family is one list item, and so is a Member inside it.
 */
import { expect, type Locator, type Page } from '@playwright/test';
import { button, headingOne, meButton, openMe } from './families';
import { LABELS } from './labels';

/** A complete Family code, as it is shown once. */
export const CODE = /[0-9A-HJKMNP-TV-Z]{5}-[0-9A-HJKMNP-TV-Z]{5}/;

const exact = (scope: Page | Locator, name: string) =>
  scope.getByRole('button', { name, exact: true });

/** From Casa to Clan (administración), by way of «Yo». */
export async function openClan(page: Page, clanName: string) {
  await expect(meButton(page)).toBeVisible();
  await openMe(page);
  await button(page, LABELS.administerClan).click();
  await expect(headingOne(page, clanName)).toBeVisible();
}

/** The innermost list item with that text and one of those buttons. */
const itemOf = (page: Page, text: string, buttons: RegExp) =>
  page
    .getByRole('listitem')
    .filter({ has: page.getByText(text, { exact: true }) })
    .filter({ has: page.getByRole('button', { name: buttons }) })
    .last();

/** The item of a Family, whose code and session buttons are there before anything is tapped. */
export async function findFamily(page: Page, name: string): Promise<Locator> {
  const item = itemOf(page, name, /^(Emitir código|Emitir otro)$/);
  await expect(exact(item, name)).toBeVisible();
  await expect(exact(item, LABELS.closeSessions)).toBeVisible();
  return item;
}

/** Taps the name of a Family, which unfolds its Members. */
export async function unfoldMembers(page: Page, family: string): Promise<Locator> {
  const item = await findFamily(page, family);
  await exact(item, family).click();
  await expect(exact(item, family)).toHaveAttribute('aria-expanded', 'true');
  return item;
}

/** The row of a Member who can be named or dismissed, once their Family is unfolded. */
export async function findMember(page: Page, name: string): Promise<Locator> {
  const row = itemOf(page, name, /^(Hacer|Quitar) administrador$/);
  await expect(row, `the row of «${name}»`).toBeVisible();
  return row;
}

export const dialog = (page: Page) => page.getByRole('dialog').or(page.getByRole('alertdialog'));

export const dialogButton = (page: Page, name: string) => exact(dialog(page), name);

/** A dialog with the question, and the safe button focused (E01-REQ-101). */
export async function expectDialog(page: Page, question: string, goOn: string) {
  await expect(dialog(page)).toBeVisible();
  await expect(dialog(page)).toContainText(question);
  await expect(dialog(page).getByRole('button')).toHaveCount(2);
  await expect(dialogButton(page, goOn)).toBeVisible();
  await expect(dialogButton(page, LABELS.no)).toBeFocused();
}

/** The code on the screen that shows it once, with «Solo se ve ahora» and «Copiar». */
export async function shownCode(page: Page): Promise<string> {
  await expect(page.getByText(LABELS.codeSeenOnce)).toBeVisible();
  await expect(button(page, LABELS.copyCode)).toBeVisible();
  const body = page.locator('body');
  await expect.poll(() => body.innerText()).toMatch(CODE);
  return CODE.exec(await body.innerText())?.[0] as string;
}

export async function expectNoCode(page: Page) {
  await expect(page.getByText(LABELS.codeSeenOnce)).toHaveCount(0);
  expect(await page.locator('body').innerText()).not.toMatch(CODE);
}

export async function createFamily(page: Page, name: string) {
  await button(page, LABELS.createFamily).click();
  await page.getByRole('textbox', { name: LABELS.familyNameField, exact: true }).fill(name);
  await button(page, LABELS.create).click();
}

export async function renameClan(page: Page, name: string) {
  await button(page, LABELS.renameClan).click();
  await page.getByRole('textbox', { name: LABELS.clanNameField, exact: true }).fill(name);
  await button(page, LABELS.save).click();
}

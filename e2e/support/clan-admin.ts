/**
 * Steps of the browser tests of slice B of story 1.2: administration of the clan.
 *
 * ASSUMED, because no document draws Clan (administración): the name and the controls of a Family
 * sit together in one list item, section or screen of their own, and so do the name and the role
 * button of a Member. What is not there yet is opened by tapping the name.
 */
import { expect, type Locator, type Page } from '@playwright/test';
import { button, headingOne, meButton, openMe } from './families';
import { LABELS } from './labels';

/** A complete Family code, as it is shown once. */
export const CODE = /[0-9A-HJKMNP-TV-Z]{5}-[0-9A-HJKMNP-TV-Z]{5}/;

const BLOCKS = 'li, tr, section, article, details, [role="group"], [role="region"], main, body';

const exact = (scope: Page | Locator, name: string) =>
  scope.getByRole('button', { name, exact: true });

/** From Casa to Clan (administración), by way of «Yo». */
export async function openClan(page: Page, clanName: string) {
  await expect(meButton(page)).toBeVisible();
  await openMe(page);
  await button(page, LABELS.administerClan).click();
  await expect(headingOne(page, clanName)).toBeVisible();
}

/** The innermost block that holds the text and one of those buttons. */
const blockOf = (page: Page, text: string, buttons: RegExp) =>
  page
    .locator(BLOCKS)
    .filter({ has: page.getByText(text, { exact: true }) })
    .filter({ has: page.getByRole('button', { name: buttons }) })
    .last();

async function open(page: Page, text: string, buttons: RegExp): Promise<Locator> {
  const block = blockOf(page, text, buttons);
  const label = page.getByText(text, { exact: true }).first();
  await expect(block.or(label).first()).toBeVisible();
  if ((await block.count()) === 0) await label.click();
  await expect(block, `the controls of «${text}»`).toBeVisible();
  return block;
}

export const openFamily = (page: Page, name: string) =>
  open(page, name, /^(Emitir código|Emitir otro|Cerrar sesiones)$/);

/** The row of a Member, once their Family is open. */
export const openMember = (page: Page, name: string) =>
  open(page, name, /^(Hacer|Quitar) administrador$/);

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

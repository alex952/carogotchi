/**
 * Steps of the browser tests of slice B of story 1.3. The screens are those of «Screens» in
 * `apps/api/test/CONTRACTS-1.3.md`.
 */
import { expect, type Page } from '@playwright/test';
import { findFamily } from './clan-admin';
import { localSql, retireProfile } from './database';
import { button } from './entry';
import { LABELS } from './labels';

const DAY = 86_400_000;

/** Noon UTC of that day of December 2026: the same date in every time zone of Europe. */
export const december = (day: number) => Date.UTC(2026, 11, day, 12);

const familyId = (family: string) =>
  `SELECT id FROM families WHERE name_key = '${family.toLowerCase()}'`;

/**
 * As `retireProfile`, at that instant. The codes of their Family are dated a day before the oldest
 * retirement that the tests write, so that one was active then. Of one Member only.
 */
export function retireOn(family: string, displayName: string, at: number): void {
  retireProfile(displayName);
  localSql(
    `UPDATE member_retirements SET retired_at = ${at} WHERE member_id IN ` +
      `(SELECT id FROM members WHERE display_name = '${displayName}'); ` +
      `UPDATE family_codes SET created_at = ${december(1) - DAY} ` +
      `WHERE family_id IN (${familyId(family)})`,
  );
}

/** As if somebody had annulled the code of the Family a moment ago. */
export function annulFamilyCode(family: string): void {
  localSql(
    `UPDATE family_codes SET status = 'annulled', ended_at = ${Date.now()} ` +
      `WHERE status = 'active' AND family_id IN (${familyId(family)})`,
  );
}

/** As if another phone of the clan admin had reactivated them. Of one Member only. */
export function reactivateProfile(displayName: string): void {
  const who = `display_name = '${displayName}'`;
  localSql(
    `UPDATE member_retirements SET reactivated_at = MAX(retired_at, ${Date.now()}) ` +
      `WHERE reactivated_at IS NULL AND member_id IN (SELECT id FROM members WHERE ${who}); ` +
      `UPDATE members SET status = 'active', pin_salt = '${'0'.repeat(32)}', ` +
      `pin_hmac = '${'0'.repeat(64)}', pin_temporary = 1, version = version + 1 WHERE ${who}`,
  );
}

export const retiredToggle = (page: Page) => button(page, LABELS.retiredMembers);

/** Unfolds «Miembros retirados» in Clan (administración). */
export async function openRetired(page: Page) {
  await expect(retiredToggle(page)).toHaveAttribute('aria-expanded', 'false');
  await retiredToggle(page).click();
  await expect(retiredToggle(page)).toHaveAttribute('aria-expanded', 'true');
}

/** The item of a retired Member: the one with that name and «Reactivar». */
export const retiredItem = (page: Page, name: string) =>
  page
    .getByRole('listitem')
    .filter({ has: page.getByText(name, { exact: true }) })
    .filter({ has: page.getByRole('button', { name: LABELS.reactivate, exact: true }) })
    .last();

/** Unfolds the Members of a Family, unless the screen came back with them unfolded. */
export async function seeMembers(page: Page, family: string) {
  const item = await findFamily(page, family);
  const toggle = button(item, family);
  if ((await toggle.getAttribute('aria-expanded')) === 'false') await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  return item;
}

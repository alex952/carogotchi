/** Steps of the browser tests of story 2.5. Screens: `apps/api/test/CONTRACTS-2.5.md`. */
import { expect, type Locator, type Page } from '@playwright/test';
import { STATS, statMeter } from './care';
import { dialogButton, expectDialog } from './clan-admin';
import { localSql } from './database';
import { button, chooseTwice, profile, redeemCode, typePin } from './entry';
import { headingOne } from './families';
import { LABELS } from './labels';
import { memberItem, openCard, shownPin } from './members';
import { retiredItem } from './retirement';

/** The Family that these tests create and remove, with its invented code and Members. */
export const FAMILY = { name: 'Olivo Trece', code: '1313FRZN13' };
export const TUTOR = 'Ada Trece';
export const KID = 'Leo Trece';
export const PIN = '4071';
export const PET = 'Brote';

const DAY = 86_400_000;

const idOf = (member: string) => `(SELECT id FROM members WHERE display_name = '${member}')`;

/**
 * As if the open retirement had started `days` earlier: it and every instant of the Carogotchis go
 * back by the same amount. No browser test controls the clock of the server.
 */
export function ageRetirement(member: string, days: number): void {
  const shift = days * DAY;
  const instants = [
    'last_updated_at',
    'created_at',
    'hatched_at',
    'evolved_at',
    'sad_since',
    'last_warmed_at',
  ];
  localSql(
    `UPDATE member_retirements SET retired_at = retired_at - ${shift} ` +
      `WHERE reactivated_at IS NULL AND member_id IN ${idOf(member)}; ` +
      `UPDATE carogotchis SET ${instants.map((at) => `${at} = ${at} - ${shift}`).join(', ')} ` +
      `WHERE member_id IN ${idOf(member)}`,
  );
}

/** Unfolds the card of a Member, unless the screen came back with it unfolded. */
export async function seeCard(page: Page, name: string): Promise<Locator> {
  const item = memberItem(page, name);
  const toggle = button(item, name);
  if ((await toggle.getAttribute('aria-expanded')) === 'false') return openCard(page, name);
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  return item;
}

/** «Retirar» in the card of that Member, and the answer to its question. */
export async function retire(page: Page, name: string) {
  const card = await openCard(page, name);
  await button(card, LABELS.retire).click();
  await expectDialog(page, LABELS.retireQuestion(name), LABELS.retire);
  await dialogButton(page, LABELS.retire).click();
}

/** «Reactivar» in «Miembros retirados», unfolded. Returns the temporary PIN. */
export async function reactivate(page: Page, name: string) {
  await button(retiredItem(page, name), LABELS.reactivate).click();
  await expectDialog(page, LABELS.reactivateQuestion(name), LABELS.reactivate);
  await dialogButton(page, LABELS.reactivate).click();
  return shownPin(page, name);
}

/** From a first visit: the Member enters with the temporary PIN and chooses theirs. */
export async function comeBack(page: Page, name: string, temporary: string) {
  await page.goto('/');
  await redeemCode(page, FAMILY.code);
  await profile(page, name).click();
  await typePin(page, temporary);
  await chooseTwice(page, temporary === '6284' ? PIN : '6284');
  await expect(headingOne(page, LABELS.home)).toBeVisible();
}

/** The segments of the four meters, as the screen shows them. */
export async function readMeters(page: Page) {
  const segments: Record<string, number> = {};
  for (const stat of STATS) {
    const meter = statMeter(page, stat);
    await expect(meter).toBeVisible();
    segments[stat] = Number(await meter.getAttribute('aria-valuenow'));
  }
  return segments;
}

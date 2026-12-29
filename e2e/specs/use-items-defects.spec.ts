/**
 * Defects of story 4.2 found by QA and review: what a failed use leaves in view, double taps, late
 * answers and where the focus ends. Screens in `apps/api/test/CONTRACTS-4.2.md`.
 */
import { expect, type Locator, type Page, test } from '@playwright/test';
import { CARE, retry, said } from '../support/adoption';
import { openBackpack, openSheet, tabBar, tile } from '../support/backpack';
import { freshClanAdmin } from '../support/clan';
import { useOwnAddress } from '../support/client';
import { addFamily, addMembers, giveItems, removeFamily } from '../support/database';
import { doubleTextSize } from '../support/entry';
import { LABELS } from '../support/labels';
import {
  ALL_NINE,
  ask,
  enter,
  FAMILY,
  FOOD,
  GIL,
  give,
  itemOption,
  NOA,
  openCareSheet,
  PIN,
  yes,
} from '../support/use-items';

test.skip(!!process.env.E2E_BASE_URL, 'needs the local operator secret and a local database');
test.beforeEach(({ context, baseURL }) => useOwnAddress(context, baseURL as string));

test.beforeEach(async ({ request, baseURL }) => {
  // Starts the Clan on an empty database.
  await freshClanAdmin(request, baseURL as string);
  addFamily(FAMILY.name, FAMILY.code);
  addMembers(FAMILY.name, [NOA, GIL], PIN);
});
test.afterEach(() => removeFamily(FAMILY.name));

/** Casa with that many of `FOOD`, and the list already read. */
async function atHome(page: Page, others: Readonly<Record<string, number>> = {}) {
  give();
  giveItems(NOA, { ...others, [FOOD.id]: 3 });
  await enter(page);
  await expect(page.getByRole('meter')).toHaveCount(4);
}

const failNext = (page: Page) => page.route(`**${CARE}`, (route) => route.abort(), { times: 1 });

async function feedFromCasa(page: Page, quantity = 3) {
  await openCareSheet(page, 'feed');
  await itemOption(page, 'feed', FOOD, quantity).click();
}

async function useFromBackpack(page: Page, quantity = 3) {
  await openSheet(page, FOOD, quantity);
  await ask(page, FOOD);
  await yes(page, FOOD).click();
}

/* ---------- «Reintentar» and the bar of the tabs ---------- */

/** The whole button is over the bar, and it is what a finger on its middle touches. */
async function expectOverTheBar(page: Page, target: Locator) {
  const bar = await tabBar(page).boundingBox();
  await expect
    .poll(() =>
      target.evaluate((element, barTop) => {
        const { top, bottom, left, width, height } = element.getBoundingClientRect();
        const hit = document.elementFromPoint(left + width / 2, top + height / 2);
        return {
          above: Math.max(0, Math.round(-top)),
          under: Math.max(0, Math.round(bottom - barTop)),
          touched: !!hit && element.contains(hit),
        };
      }, bar?.y ?? 0),
    )
    .toEqual({ above: 0, under: 0, touched: true });
}

for (const [width, height, doubled] of [
  [360, 740, false],
  [320, 480, false],
  [1280, 800, false],
  [360, 740, true],
] as const) {
  const where = `at ${width}×${height}${doubled ? ' with text at 200 %' : ''}`;

  for (const screen of ['Casa', 'Mochila'] as const) {
    test(`${where}, «Reintentar» of a failed use in ${screen} is over the bar without scrolling`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      if (doubled) await doubleTextSize(page);
      // Mochila full: its message is then under the fold.
      await atHome(page, screen === 'Mochila' ? ALL_NINE : {});
      if (screen === 'Mochila') await openBackpack(page);
      await failNext(page);

      await (screen === 'Casa' ? feedFromCasa(page) : useFromBackpack(page));

      await expect(said(page, LABELS.actionFailed)).toBeVisible();
      await expectOverTheBar(page, retry(page));
    });
  }
}

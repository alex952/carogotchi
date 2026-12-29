/**
 * Defects of story 4.2 found by QA and review: what a failed use leaves in view, double taps, late
 * answers and where the focus ends. Screens in `apps/api/test/CONTRACTS-4.2.md`.
 */
import { expect, type Locator, type Page, test } from '@playwright/test';
import { CARE, retry, said } from '../support/adoption';
import {
  backpack,
  backpackTab,
  closeSheet,
  homeTab,
  openBackpack,
  openSheet,
  stopTheClock,
  tabBar,
  tile,
} from '../support/backpack';
import { careKey } from '../support/care';
import { freshClanAdmin } from '../support/clan';
import { useOwnAddress } from '../support/client';
import { addFamily, addMembers, giveItems, removeFamily } from '../support/database';
import { doubleTextSize, home } from '../support/entry';
import { LABELS } from '../support/labels';
import {
  ALL_NINE,
  ask,
  careSheet,
  caresOf,
  enter,
  FAMILY,
  FOOD,
  GIL,
  give,
  itemOption,
  NOA,
  no,
  openCareSheet,
  optionsOf,
  PIN,
  stopped,
  TOY,
  untilThere,
  useButton,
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

/* ---------- A double tap that falls on the bar ---------- */

test('at 360×740, the second tap of a double one on the last option does not leave Casa', async ({
  page,
}) => {
  await atHome(page);
  const sent = caresOf(page);
  await openCareSheet(page, 'feed');
  const last = optionsOf(page, 'feed').last();
  await stopped(last);
  await expect(last).not.toHaveAttribute('aria-disabled', 'true');
  const box = await last.boundingBox();
  const tab = await backpackTab(page).boundingBox();
  if (!box || !tab) throw new Error('not on screen');
  // On the right half of the option, where «Mochila» is once the sheet has gone.
  const x = Math.max(box.x + box.width * 0.75, tab.x + 8);
  const y = Math.min(box.y + box.height - 4, Math.max(box.y + 4, tab.y + 8));
  expect(x < box.x + box.width && y >= tab.y, 'control: the option lies over the tab').toBe(true);

  await page.mouse.click(x, y);
  await page.waitForTimeout(150);
  await page.mouse.click(x, y);
  await page.waitForTimeout(600);

  await expect(home(page)).toBeVisible();
  await expect(backpack(page)).toHaveCount(0);
  expect(sent).toHaveLength(1);
});

test('after a choice the bar takes no tap for 400 ms, and does take the keyboard', async ({
  page,
}) => {
  await page.clock.install();
  await atHome(page, { [TOY.id]: 2 });
  await stopTheClock(page);
  /** The free option of the sheet of that key. */
  const chooseIn = async (key: 'feed' | 'play') => {
    await careKey(page, key).click();
    await untilThere(page, careSheet(page, key));
    await page.clock.runFor(500);
    await optionsOf(page, key).first().click();
    await expect(careSheet(page, key)).toHaveCount(0);
  };

  await chooseIn('feed');
  await page.clock.runFor(300);
  await backpackTab(page).click();
  await expect(home(page), 'at 300 ms the tap does nothing').toBeVisible();
  await page.clock.runFor(150);
  await backpackTab(page).click();
  await expect(backpack(page)).toBeVisible();
  await homeTab(page).click();
  await expect(home(page)).toBeVisible();

  await page.clock.runFor(1000);
  await chooseIn('play');
  await backpackTab(page).press('Enter');
  await expect(backpack(page)).toBeVisible();
});

test('nor after the «No» of a question', async ({ page }) => {
  await page.clock.install();
  await atHome(page);
  await openBackpack(page);
  await stopTheClock(page);
  await tile(page, FOOD, 3).click();
  await untilThere(page, useButton(page, FOOD));
  await useButton(page, FOOD).click();
  await untilThere(page, no(page, FOOD));
  await no(page, FOOD).click();
  await untilThere(page, closeSheet(page, FOOD));
  await closeSheet(page, FOOD).click();

  await homeTab(page).click();

  await expect(backpack(page)).toBeVisible();
  await page.clock.runFor(450);
  await homeTab(page).click();
  await expect(home(page)).toBeVisible();
});

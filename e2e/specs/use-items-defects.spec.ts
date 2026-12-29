/**
 * Defects of story 4.2 found by QA and review: what a failed use leaves in view, double taps, late
 * answers and where the focus ends. Screens in `apps/api/test/CONTRACTS-4.2.md`.
 */
import { existsSync } from 'node:fs';
import { CARE, retry, said } from '../support/adoption';
import {
  backpack,
  backpackTab,
  closeSheet,
  granted,
  homeTab,
  listenFor,
  newsTab,
  openBackpack,
  openSheet,
  stopTheClock,
  tabBar,
  tabsReady,
  tile,
  untilSaid,
  winNext,
  wonText,
} from '../support/backpack';
import { careKey, PET } from '../support/care';
import { freshClanAdmin } from '../support/clan';
import { useOwnAddress } from '../support/client';
import { addFamily, addMembers, giveItems, removeFamily } from '../support/database';
import { button, doubleTextSize, home, profile, signOut, typePin } from '../support/entry';
import { LABELS } from '../support/labels';
import {
  type BrowserContext,
  devices,
  expect,
  type Locator,
  type Page,
  test,
  webkit,
} from '../support/test';
import {
  ALL_NINE,
  ask,
  careSheet,
  caresOf,
  closeCareSheet,
  countArrivals,
  enter,
  FAMILY,
  FOOD,
  freeOption,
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

/** Casa with three of `FOOD`, besides those others, and the list already read. */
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
    test(`${where}, «Reintentar» of a failed use in ${screen} is over the bar without scrolling`, {
      tag: '@desktop',
    }, async ({ page }) => {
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

test('at 360×740, the second tap of a double one on the last option does not leave Casa', {
  tag: '@desktop',
}, async ({ page }) => {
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

test('after a choice the bar takes no tap for 400 ms, and does take the keyboard', {
  tag: '@desktop',
}, async ({ page }) => {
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

/* ---------- A win whose answer comes late ---------- */

/**
 * The server does the next care at once, and its answer, with that item won, waits until `release`,
 * which resolves once the page has had it.
 */
async function holdWin(page: Page) {
  const gate = () => {
    let open = () => {};
    const opened = new Promise<void>((resolve) => {
      open = resolve;
    });
    return { open, opened };
  };
  const [sent, released, answered] = [gate(), gate(), gate()];
  // Not `times`: once no route is left, the browser lets go of what one still holds.
  let held = false;
  await page.route(`**${CARE}`, async (route) => {
    if (held) return route.fallback();
    held = true;
    const response = await route.fetch();
    const body = await response.json();
    sent.open();
    await released.opened;
    await route.fulfill({ response, json: { ...body, granted: [granted(TOY)] } });
    answered.open();
  });
  return {
    sent: sent.opened,
    release: async () => {
      released.open();
      await answered.opened;
    },
  };
}

test('a win that answers after the 10 s, with Casa still open, puts the dot on, and «Reintentar» tells it once', async ({
  page,
}) => {
  await page.clock.install();
  await atHome(page);
  await stopTheClock(page);
  const held = await holdWin(page);
  await careKey(page, 'clean').click();
  await held.sent;
  await page.clock.runFor(10_100);
  await untilSaid(page, LABELS.actionFailed);
  const arrivals = await countArrivals(page, wonText(TOY));

  await held.release();

  await untilThere(page, newsTab(page));
  await winNext(page, CARE, TOY);
  await retry(page).click();
  await untilSaid(page, wonText(TOY));
  expect(await listenFor(page, 6000, [wonText(TOY)])).toHaveLength(1);
  expect(await arrivals()).toBe(1);
  await expect(newsTab(page)).toBeVisible();
});
test('a late win of the Member before does not take away the dot of the one who is here', async ({
  page,
}) => {
  give({}, GIL);
  await atHome(page);
  const held = await holdWin(page);
  await careKey(page, 'clean').click();
  await held.sent;
  await signOut(page);
  await profile(page, GIL).click();
  await typePin(page, PIN);
  await expect(page.getByRole('meter')).toHaveCount(4);
  await winNext(page, CARE, TOY);
  await careKey(page, 'clean').click();
  await expect(newsTab(page)).toBeVisible();

  await held.release();
  await page.waitForTimeout(500);

  await expect(newsTab(page)).toBeVisible();
});

/* ---------- Where the focus goes back to ---------- */

/** Safari does not give the focus to a button that is clicked: nor does `click()` of an element. */
async function safariClick(target: Locator) {
  await expect(target).not.toHaveAttribute('aria-disabled', 'true');
  await target.page().evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await target.evaluate((element) => (element as HTMLElement).click());
}

async function focusReturnsInCasa(page: Page) {
  await atHome(page, { [TOY.id]: 2 });
  const key = careKey(page, 'feed');
  await safariClick(key);
  await safariClick(closeCareSheet(page, 'feed'));
  await expect(key, 'after «Cerrar»').toBeFocused();
  await safariClick(key);
  await expect(careSheet(page, 'feed')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(key, 'after Esc').toBeFocused();
  await safariClick(key);
  await safariClick(itemOption(page, 'feed', FOOD, 3));
  await expect(careSheet(page, 'feed')).toHaveCount(0);
  await expect(key, 'after a use').toBeFocused();
  // Until its answer comes no other key does anything.
  await expect(key).not.toHaveClass(/button-pressed/);

  await failNext(page);
  await safariClick(careKey(page, 'play'));
  await safariClick(itemOption(page, 'play', TOY, 2));
  await expect(said(page, LABELS.actionFailed)).toBeVisible();
  await expect(careKey(page, 'play'), 'after a use that fails').toBeFocused();

  const name = button(page, PET);
  await safariClick(name);
  await safariClick(button(page.getByRole('dialog'), LABELS.close));
  await expect(name, 'after «Cambiar nombre»').toBeFocused();
}

async function focusReturnsInMochila(page: Page) {
  await tabsReady(page);
  await openBackpack(page);
  const item = tile(page, FOOD, 2);
  await safariClick(item);
  await safariClick(closeSheet(page, FOOD));
  await expect(item, 'after «Cerrar»').toBeFocused();
  await safariClick(item);
  await expect(button(page.getByRole('dialog'), LABELS.close)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(item, 'after Esc').toBeFocused();
}

test('a sheet opened without focus gives it back to what opened it', async ({ page }) => {
  await focusReturnsInCasa(page);
  await focusReturnsInMochila(page);
});

test('a sheet opened in the same frame in which another one closed stays open', async ({
  page,
}) => {
  await atHome(page);
  await openCareSheet(page, 'feed');
  const key = await careKey(page, 'feed').elementHandle();

  // The browser tells a dialog of its closing at the next frame: by then the key has been touched.
  const hadGone = await closeCareSheet(page, 'feed').evaluate(async (close, opener) => {
    (close as HTMLElement).click();
    for (let turn = 0; close.isConnected && turn < 100; turn += 1) await Promise.resolve();
    const gone = !close.isConnected;
    (opener as HTMLElement).click();
    return gone;
  }, key);

  expect(hadGone, 'control: the first sheet had gone').toBe(true);
  await page.waitForTimeout(300);
  await expect(careSheet(page, 'feed')).toBeVisible();
});

/**
 * WebKit drops the `__Host-` cookies over plain `http://localhost`, so the test keeps them for it:
 * it sends them with each request to the API and takes what the answers set.
 */
async function keepCookies(context: BrowserContext) {
  const jar = new Map<string, string>();
  await context.route('**/api/**', async (route) => {
    const cookie = [...jar].map(([name, value]) => `${name}=${value}`).join('; ');
    const response = await route.fetch({
      headers: { ...(await route.request().allHeaders()), cookie },
    });
    for (const { name, value } of response.headersArray()) {
      if (name.toLowerCase() !== 'set-cookie') continue;
      const [pair = ''] = value.split(';');
      const at = pair.indexOf('=');
      const [key, kept] = [pair.slice(0, at), pair.slice(at + 1)];
      if (!kept || /max-age=0/i.test(value)) jar.delete(key);
      else jar.set(key, kept);
    }
    await route.fulfill({ response });
  });
}

test('in WebKit, a sheet opened by pointer gives the focus back to what opened it', async ({
  baseURL,
}) => {
  // CI installs Chromium alone: there, the test above stands for Safari.
  test.skip(!existsSync(webkit.executablePath()), 'WebKit is not installed');
  const browser = await webkit.launch();
  try {
    const context = await browser.newContext({
      ...devices['iPhone 13'],
      viewport: { width: 360, height: 740 },
      baseURL,
      locale: 'es-ES',
    });
    await useOwnAddress(context, baseURL as string);
    await keepCookies(context);
    const page = await context.newPage();
    await atHome(page);
    const key = careKey(page, 'feed');
    await key.tap();
    // A sheet comes up in steps, and between two of them it looks still: a tap would miss «Cerrar».
    await stopped(closeCareSheet(page, 'feed'));
    await closeCareSheet(page, 'feed').tap();
    await expect(key, 'after «Cerrar»').toBeFocused();
    await key.tap();
    await expect(careSheet(page, 'feed')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(key, 'after Esc').toBeFocused();
    await openBackpack(page);
    const item = tile(page, FOOD, 3);
    await item.tap();
    await stopped(closeSheet(page, FOOD));
    await closeSheet(page, FOOD).tap();
    await expect(item, 'after «Cerrar» in Mochila').toBeFocused();
  } finally {
    await browser.close();
  }
});

for (const [what, key, choose] of [
  ['with an item', 'feed', (page: Page) => itemOption(page, 'feed', FOOD, 3)],
  ['free, from its sheet', 'feed', (page: Page) => freeOption(page, 'feed')],
  ['without a sheet', 'clean', null],
] as const) {
  test(`after a «Reintentar» of a care ${what}, the focus goes to its key`, async ({ page }) => {
    await atHome(page);
    await failNext(page);
    await careKey(page, key).click();
    if (choose) await choose(page).click();
    await expect(said(page, LABELS.actionFailed)).toBeVisible();

    await retry(page).click();

    await expect(retry(page)).toHaveCount(0);
    await expect(careKey(page, key)).toBeFocused();
    await expect(careKey(page, key)).not.toHaveClass(/button-pressed/);
    await expect(careKey(page, key)).toBeFocused();
  });
}

test('at 320×480 with text at 200 %, the focused «No» of the question is whole inside it', {
  tag: '@desktop',
}, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 480 });
  await doubleTextSize(page);
  await atHome(page);
  await openBackpack(page);
  await openSheet(page, FOOD, 3);
  await ask(page, FOOD);
  await expect(no(page, FOOD)).toBeFocused();

  const cut = await no(page, FOOD).evaluate((element) => {
    const dialog = element.closest('dialog') as HTMLDialogElement;
    const top = dialog.getBoundingClientRect().top + dialog.clientTop;
    const box = element.getBoundingClientRect();
    return {
      overflows: dialog.scrollHeight > dialog.clientHeight,
      above: Math.max(0, Math.round(top - box.top)),
      below: Math.max(0, Math.round(box.bottom - (top + dialog.clientHeight))),
    };
  });

  expect(cut, 'it overflows, and «No» is in view all the same').toEqual({
    overflows: true,
    above: 0,
    below: 0,
  });
});

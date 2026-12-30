/**
 * Defects of the epic E06 found by its review and its QA in a real browser. Rules R128 to R132 of
 * `apps/api/test/CONTRACTS-6.3.md`; steps and Families in `support/social.ts`.
 */

import { commands, failure, retry, said } from '../support/adoption';
import { clanTab, homeTab, ITEMS, stopTheClock } from '../support/backpack';
import { careKey } from '../support/care';
import { freshClanAdmin } from '../support/clan';
import { useOwnAddress } from '../support/client';
import { drawnInDesign, touch } from '../support/collection';
import {
  addFamily,
  addMembers,
  giveItems,
  givePet,
  giveUses,
  type PetSeed,
  removeFamily,
} from '../support/database';
import { expectOfflineBand, offlineBand } from '../support/entry-notices';
import { meButton } from '../support/families';
import { LABELS } from '../support/labels';
import { comeBackToTheApp, expectInSight } from '../support/pin-session';
import {
  askToGive,
  atClan,
  back,
  boxOf,
  card,
  clanTitle,
  EMOTES,
  emoteOption,
  emoteSheet,
  enter,
  expectOpen,
  expectUses,
  FAMILY,
  families,
  GIL,
  giveKey,
  HELP,
  HELPS,
  HOLD_MS,
  helpOf,
  helpsSent,
  IRIS,
  listed,
  NOA,
  OTHER_FAMILY,
  openSends,
  openVisit,
  PIN,
  pageTaken,
  refuseHelp,
  refuseSend,
  SENDS,
  type Send,
  SIZES,
  sendKey,
  sendOf,
  sendsOf,
  unfold,
} from '../support/social';
import { expect, type Locator, type Page, test } from '../support/test';

test.skip(!!process.env.E2E_BASE_URL, 'needs the local operator secret and a local database');
test.beforeEach(({ context, baseURL }) => useOwnAddress(context, baseURL as string));

test.beforeEach(async ({ request, baseURL }) => {
  // Starts the Clan on an empty database.
  await freshClanAdmin(request, baseURL as string);
  addFamily(FAMILY.name, FAMILY.code);
  addMembers(FAMILY.name, [NOA, GIL], PIN);
  addFamily(OTHER_FAMILY.name, OTHER_FAMILY.code);
  addMembers(OTHER_FAMILY.name, [IRIS], PIN);
});
test.afterEach(() => {
  removeFamily(FAMILY.name);
  removeFamily(OTHER_FAMILY.name);
});

const MUSGO = 'Musgo';
/** It takes any help and any food. */
const HUNGRY = { food: 2000, hygiene: 2000, happiness: 2000, energy: 4000 };
const [FOOD] = ITEMS as [(typeof ITEMS)[number]];
const [HOLA] = EMOTES as [(typeof EMOTES)[number]];
const SENT = { gift: LABELS.giftSent, emote: LABELS.emoteSent } as const;

/** The visit of the only one that Iris has, by Noa. */
async function visiting(page: Page, seed: PetSeed = { stats: HUNGRY }) {
  givePet(IRIS, { name: MUSGO, ...seed });
  giveItems(NOA, { [FOOD.id]: 3 });
  await atClan(page);
  await unfold(page, OTHER_FAMILY.name, IRIS);
  await openVisit(page, families(page).getByRole('button', { name: MUSGO }).first(), MUSGO);
}

/** What opens, or what closes, takes no touch until then. Nothing on the page shows it. */
const letGo = (page: Page) => page.waitForTimeout(HOLD_MS + 100);

/** On the desktop, only what a wide window can tell. */
const tag = (width: number) => (width > 600 ? '@desktop' : []);

test.describe('what is said of a gift or an Emote (R128)', () => {
  /** With its button just over the bar, where what is said has no room. */
  const overTheBar = (page: Page, kind: Send) =>
    sendOf(page, kind).evaluate((element) => {
      const bar = document.querySelector('.tab-bar')?.getBoundingClientRect().top ?? 0;
      window.scrollBy({
        top: element.getBoundingClientRect().bottom + 8 - bar,
        behavior: 'instant',
      });
    });

  /** From the visit until it is on its way. */
  async function send(page: Page, kind: Send, how: 'touch' | 'keyboard') {
    if (how === 'touch') {
      if (kind === 'gift') {
        await askToGive(page, FOOD, 3, MUSGO);
        await giveKey(page, FOOD, MUSGO).click();
      } else {
        await openSends(page, 'emote');
        await letGo(page);
        await emoteOption(page, HOLA.name).click();
      }
      return;
    }
    await sendOf(page, kind).evaluate((element: HTMLElement) =>
      element.focus({ preventScroll: true }),
    );
    await page.keyboard.press('Enter');
    if (kind === 'gift') {
      await page.keyboard.press('Enter');
      await letGo(page);
      await giveKey(page, FOOD, MUSGO).focus();
    } else {
      await expect(emoteOption(page, HOLA.name)).toBeFocused();
    }
    await page.keyboard.press('Enter');
  }

  async function expectBothInSight(page: Page, kind: Send, text: string) {
    await expect(said(page, text)).toBeVisible();
    for (const one of SENDS) await expectInSight(sendOf(page, one));
    await expectInSight(said(page, text));
    await expect(sendOf(page, kind)).toBeFocused();
    // What is said goes over the three buttons (R175).
    await expectInSight(sendOf(page, 'date'));
  }

  for (const [width, height] of SIZES) {
    for (const kind of SENDS) {
      for (const how of ['touch', 'keyboard'] as const) {
        test(`E06-REQ-84: at ${width}×${height}, «${LABELS[`${kind}Row`]}» by ${how}: the button, its uses and the message are in sight, and it is still under the finger`, {
          tag: tag(width),
        }, async ({ page }) => {
          await page.setViewportSize({ width, height });
          await visiting(page);
          await overTheBar(page, kind);
          const before = await boxOf(sendOf(page, kind));
          const finger = before.y + before.height / 2;

          await send(page, kind, how);

          await expectBothInSight(page, kind, SENT[kind]);
          const left = kind === 'gift' ? 0 : 4;
          await expectUses(page, kind, left, kind === 'gift' ? 1 : 5);
          const now = await boxOf(sendOf(page, kind));
          expect(now.y, 'nothing else has come under the finger').toBeLessThan(finger);
          expect(now.y + now.height).toBeGreaterThan(finger);
        });
      }
    }

    test(`E06-REQ-79, E06-REQ-84: at ${width}×${height}, so are they without uses and with «Reintentar»`, {
      tag: tag(width),
    }, async ({ page }) => {
      await page.setViewportSize({ width, height });
      giveUses(NOA, 'gift', 1);
      await visiting(page);
      await overTheBar(page, 'gift');
      await touch(sendKey(page, 'gift', 0));
      await expect(said(page, LABELS.comeBackTomorrow)).toBeVisible();
      await expectInSight(sendOf(page, 'gift'));
      await expectInSight(said(page, LABELS.comeBackTomorrow));

      await refuseSend(page, 'emote', failure(409, 'conflict'));
      await send(page, 'emote', 'touch');
      await expect(retry(page)).toBeVisible();
      await expectBothInSight(page, 'emote', LABELS.actionFailed);
      await expectInSight(retry(page));
    });
  }

  test('E06-REQ-79, E06-REQ-84: «Emote» of an egg too', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 480 });
    givePet(IRIS, { warmth: 3 });
    await atClan(page);
    await unfold(page, OTHER_FAMILY.name, IRIS);
    await openVisit(page, listed(page, LABELS.egg), LABELS.egg);
    await overTheBar(page, 'emote');

    await send(page, 'emote', 'touch');

    await expect(said(page, LABELS.emoteSent)).toBeVisible();
    await expectInSight(sendOf(page, 'emote'));
    await expectInSight(said(page, LABELS.emoteSent));
  });

  for (const [width, height] of [
    [360, 740],
    [1280, 800],
  ] as const) {
    test(`E06-REQ-79, E07-REQ-26: at ${width}×${height} the three buttons are whole as the visit opens, and stay where they are`, {
      tag: tag(width),
    }, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await visiting(page);

      expect(await page.evaluate(() => window.scrollY)).toBe(0);
      for (const kind of SENDS) await expectInSight(sendOf(page, kind));
      const { y } = await boxOf(sendOf(page, 'gift'));
      await Promise.all([pageTaken(page), comeBackToTheApp(page)]);
      expect((await boxOf(sendOf(page, 'gift'))).y).toBe(y);
      // R173: and «Cita» with them.
      await expectInSight(sendOf(page, 'date'));
    });
  }
});

test.describe('two quick touches on «Atrás» (R129)', () => {
  for (const [how, leave] of [
    ['«Atrás»', (page: Page) => back(page).click()],
    ['the back of the browser', (page: Page) => page.goBack()],
  ] as const) {
    test(`E06-REQ-21: by ${how}, Clan takes no touch for 400 ms, and the keyboard does not wait`, async ({
      page,
    }) => {
      await page.clock.install();
      await visiting(page);
      await stopTheClock(page);
      await leave(page);
      await expect(clanTitle(page)).toBeVisible();

      await touch(meButton(page));
      await page.clock.runFor(50);
      await expect(clanTitle(page), 'and not «Yo»').toBeVisible();
      await homeTab(page).click();
      await page.clock.runFor(150);
      await touch(meButton(page));
      await touch(listed(page, OTHER_FAMILY.name));
      await page.clock.runFor(50);
      await expect(clanTitle(page)).toBeVisible();
      await expectOpen(listed(page, OTHER_FAMILY.name));

      await listed(page, OTHER_FAMILY.name).press('Enter');
      await page.clock.runFor(50);
      await expectOpen(listed(page, OTHER_FAMILY.name), false);
      await page.clock.runFor(HOLD_MS);
      await meButton(page).click();
      await page.clock.runFor(50);
      await expect(clanTitle(page)).toHaveCount(0);
    });
  }

  test('E06-REQ-21: a real double one stays in Clan', async ({ page }) => {
    givePet(IRIS, { name: MUSGO, stats: { ...HUNGRY, food: 0 }, wellbeing: 'sick' });
    await atClan(page);
    await openVisit(page, card(page, MUSGO), MUSGO);
    // Where «Yo» is once Clan has come.
    const { x, y, height } = await boxOf(back(page));
    const finger = [x + 16, y + height / 2] as const;

    await page.mouse.click(...finger);
    await page.waitForTimeout(150);
    await page.mouse.click(...finger);

    await letGo(page);
    await expect(clanTitle(page)).toBeVisible();
  });

  test('E06-REQ-21: from its tab Clan does not wait', async ({ page }) => {
    await page.clock.install();
    await visiting(page);
    await homeTab(page).click();
    await expect(clanTitle(page)).toHaveCount(0);
    await stopTheClock(page);
    await clanTab(page).click();
    await expect(clanTitle(page)).toBeVisible();

    await meButton(page).click();
    await page.clock.runFor(50);

    await expect(clanTitle(page)).toHaveCount(0);
  });
});

test.describe('a key that is held (R130)', () => {
  /** As the system repeats it: every press after the first one says that it is a repeat. */
  async function holdKey(page: Page, key: 'Enter' | 'Space') {
    for (let times = 0; times < 20; times += 1) {
      await page.keyboard.down(key);
      await page.waitForTimeout(60);
    }
    await page.keyboard.up(key);
    await page.waitForTimeout(300);
  }

  for (const key of ['Enter', 'Space'] as const) {
    test(`E06-REQ-52: ${key} on a help sends one, and a new press does not wait`, async ({
      page,
    }) => {
      await visiting(page, { stats: { ...HUNGRY, food: 0 }, wellbeing: 'sick' });
      const sent = helpsSent(page);
      await helpOf(page, 'feed').focus();

      await holdKey(page, key);

      expect(sent).toHaveLength(1);
      await expect(said(page, LABELS.helped.feed(MUSGO))).toBeVisible();
      await page.keyboard.press(key);
      await expect.poll(() => sent.length).toBe(2);
    });

    test(`E06-REQ-83: ${key} on «Emote» opens its sheet and sends nothing, and on one of the six sends one`, async ({
      page,
    }) => {
      await visiting(page);
      const sent = sendsOf(page, 'emote');
      await sendOf(page, 'emote').focus();

      await holdKey(page, key);

      await expect(emoteOption(page, HOLA.name)).toBeFocused();
      expect(sent).toHaveLength(0);
      await holdKey(page, key);
      await expect(said(page, LABELS.emoteSent)).toBeVisible();
      await expect(emoteSheet(page)).toHaveCount(0);
      expect(sent).toHaveLength(1);
      await expectUses(page, 'emote', 4, 5);
    });

    test(`E02-REQ-83: ${key} on a key of Casa cares once`, async ({ page }) => {
      givePet(IRIS, { name: MUSGO, stats: { ...HUNGRY, food: 0, energy: 7000 } });
      await enter(page, IRIS, OTHER_FAMILY.code);
      const sent = commands(page);
      await careKey(page, 'feed').focus();

      await holdKey(page, key);

      expect(sent).toHaveLength(1);
      await page.keyboard.press(key);
      await expect.poll(() => sent.length).toBe(2);
    });
  }
});

test.describe('the band without a connection (R131)', () => {
  /** With each thing of the pet that could come over it behind the band. */
  async function expectNothingOverTheBand(page: Page) {
    await page.context().setOffline(true);
    await expectOfflineBand(page);
    for (const what of ['.pet-scene', '.badge']) {
      await page.locator(`.pet-screen ${what}`).evaluate((element) => {
        const { top, height } = element.getBoundingClientRect();
        window.scrollBy({ top: top + Math.min(height / 2, 60) - 20, behavior: 'instant' });
      });
      // The whole width of the band, which is that of the window.
      const over = await offlineBand(page).evaluate((band) => {
        const { bottom, right } = band.getBoundingClientRect();
        const found = new Set<string>();
        for (let x = 2; x < right; x += 6) {
          for (let y = 2; y < bottom; y += 6) {
            const top = document.elementFromPoint(x, y);
            if (!band.contains(top)) found.add(String(top?.getAttribute('class')));
          }
        }
        return [...found];
      });
      expect(over, `over the band, with ${what} behind`).toEqual([]);
    }
    await page.context().setOffline(false);
  }

  const SICK: PetSeed = { stats: { ...HUNGRY, food: 0 }, wellbeing: 'sick' };

  test('E01-REQ-159: Casa at 320×480, scrolled', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 480 });
    givePet(IRIS, { name: MUSGO, ...SICK });
    await enter(page, IRIS, OTHER_FAMILY.code);

    await expectNothingOverTheBand(page);
  });

  test('E01-REQ-159: a visit at 320×480, scrolled', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 480 });
    await visiting(page, SICK);

    await expectNothingOverTheBand(page);
  });
});

test('E06-REQ-56: too many requests, and then a «Reintentar» without an answer: only what has just failed is said', async ({
  page,
}) => {
  await page.clock.install();
  await visiting(page);
  await refuseHelp(page, failure(429, 'rate_limited', { retryAfterSeconds: 60 }));
  await helpOf(page, 'feed').click();
  await expect(page.getByText(LABELS.rateLimited)).toBeVisible();
  const sent = helpsSent(page);
  // It never answers.
  await page.route(`**${HELP}`, () => {});

  await retry(page).click();
  await expect.poll(() => sent.length).toBe(1);
  await page.clock.runFor(10_500);

  await expect(said(page, LABELS.actionFailed)).toBeVisible();
  await expect(page.getByText(LABELS.rateLimited)).toHaveCount(0);
  await expect(retry(page)).toBeVisible();
});

test.describe('forced colours (R132)', () => {
  const INK = 'rgb(43, 34, 51)';

  /** The colours of the line of an icon, which is drawn in `ink`, and that of the text beside it. */
  const lineOf = (control: Locator, map: readonly string[] | undefined) =>
    control.evaluate((element, rows) => {
      const icon = element.querySelector('svg');
      const line = [...(icon?.querySelectorAll('rect') ?? [])].filter((pixel) => {
        const [x, y] = [Number(pixel.getAttribute('x')), Number(pixel.getAttribute('y'))];
        return !rows || rows[y]?.[x] === 'K';
      });
      return {
        line: [...new Set(line.map((pixel) => getComputedStyle(pixel).fill))],
        text: getComputedStyle(element).color,
      };
    }, map);

  /** «Atrás», the three helps and «Reintentar». */
  async function linesOf(page: Page) {
    await visiting(page);
    await refuseHelp(page, failure(409, 'conflict'));
    await helpOf(page, 'feed').click();
    await expect(retry(page)).toBeVisible();
    return [
      await lineOf(back(page), undefined),
      await lineOf(retry(page), undefined),
      ...(await Promise.all(
        HELPS.map((help) => lineOf(helpOf(page, help), drawnInDesign(`help-${help}`))),
      )),
    ];
  }

  test('E06-REQ-52: dark: the line of «Atrás», «Reintentar» and the helps is of the colour of the text', async ({
    page,
  }) => {
    await page.emulateMedia({ forcedColors: 'active', colorScheme: 'dark' });

    for (const { line, text } of await linesOf(page)) {
      expect(text).toBe('rgb(255, 255, 255)');
      expect(line).toEqual([text]);
    }
  });

  for (const [what, media] of [
    ['light', { forcedColors: 'active', colorScheme: 'light' }],
    ['none, on a dark system', { forcedColors: 'none', colorScheme: 'dark' }],
  ] as const) {
    test(`E06-REQ-52: ${what}: it is ink, as always`, async ({ page }) => {
      await page.emulateMedia(media);

      for (const { line } of await linesOf(page)) expect(line).toEqual([INK]);
    });
  }
});

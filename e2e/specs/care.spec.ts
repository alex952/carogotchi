/**
 * Story 2.3: the Carogotchi is cared for, gets sad, falls ill and recovers. Screens in
 * `apps/api/test/CONTRACTS-2.3.md`; texts in `support/labels.ts`.
 */

import {
  announced,
  CARE,
  commands,
  failure,
  hold,
  LIST,
  loseAnswer,
  post,
  rectsOf,
  retry,
  said,
} from '../support/adoption';
import { backpackTab, carodexTab, clanTab, homeTab, wallTab } from '../support/backpack';
import {
  badgeShape,
  careKey,
  changePet,
  countInMeter,
  expectMeters,
  FAMILY,
  hasIconOf,
  IVO,
  isMarked,
  type KeyName,
  labelsOut,
  listenToAnnouncements,
  MIDDLE,
  markedKeys,
  NOA,
  PET,
  type PetState,
  PIN,
  paintOf,
  petButton,
  petImage,
  petRing,
  raiseButton,
  readList,
  STATS,
  scene,
  segmentColours,
  statMeter,
  storedCare,
  thickKeys,
  tokenColour,
  watchBackground,
} from '../support/care';
import { freshClanAdmin } from '../support/clan';
import { useOwnAddress } from '../support/client';
import {
  addFamily,
  addMembers,
  givePet,
  localRow,
  type PetSeed,
  reachDailyLimit,
  removeFamily,
} from '../support/database';
import { button, doubleTextSize, profile, redeemCode, tabTo, typePin } from '../support/entry';
import {
  expectDisabledStyle,
  expectNothingDimmed,
  expectOfflineBand,
} from '../support/entry-notices';
import { expectStill, expectUncut, meButton, sidewaysScroll } from '../support/families';
import { LABELS } from '../support/labels';
import { comeBackToTheApp } from '../support/pin-session';
import { layer, layers, sprite } from '../support/scene';
import { expectTook, lasted, shape, watchScene } from '../support/scene-states';
import { expect, type Page, test } from '../support/test';

test.skip(!!process.env.E2E_BASE_URL, 'needs the local operator secret and a local database');
test.beforeEach(({ context, baseURL }) => useOwnAddress(context, baseURL as string));

test.beforeEach(async ({ request, baseURL }) => {
  // Starts the Clan on an empty database.
  await freshClanAdmin(request, baseURL as string);
  addFamily(FAMILY.name, FAMILY.code);
  addMembers(FAMILY.name, [NOA, IVO], PIN);
});
test.afterEach(() => removeFamily(FAMILY.name));

const give = (seed: PetSeed = {}, member = NOA) => givePet(member, { name: PET, ...seed });

/** From a first visit to Casa with the Carogotchi in sight. `adoption.ts` enters «Olivo Ocho». */
async function enter(page: Page, name = NOA) {
  await page.goto('/');
  await redeemCode(page, FAMILY.code);
  await profile(page, name).click();
  await typePin(page, PIN);
  await expect(page.getByRole('meter')).toHaveCount(4);
}

/** A touch on a key that is not available: Playwright takes `aria-disabled` for disabled. */
const touch = (page: Page, key: KeyName) => careKey(page, key).click({ force: true });

test.describe('the care of each day', () => {
  test('E02-REQ-81, E02-REQ-61, E02-REQ-84: «Comer» raises Comida', { tag: '@ci' }, async ({
    page,
  }) => {
    give({ stats: { ...MIDDLE, food: 2000 } });
    await enter(page);
    await expectMeters(page, { food: 2 });
    const sent = commands(page);

    await careKey(page, 'feed').click();

    await expectMeters(page, { food: 4 });
    expect(sent).toHaveLength(1);
    expect(Number(storedCare(NOA)?.food)).toBeGreaterThan(4800);
    await page.reload();
    await expectMeters(page, { food: 4 });
  });

  test('E02-REQ-81: feeding the baby of another through the API is forbidden', {
    tag: '@ci',
  }, async ({ page }) => {
    give({ stats: MIDDLE });
    give({ stats: { ...MIDDLE, food: 2000 } }, IVO);
    const his = storedCare(IVO);
    await enter(page);
    const mine = await page.evaluate(async (path) => (await fetch(path)).json(), LIST);
    const id = localRow(
      'SELECT c.id FROM carogotchis c JOIN members m ON m.id = c.member_id ' +
        `WHERE m.display_name = '${IVO}'`,
    )?.id;
    expect(mine.carogotchis[0].id).not.toBe(id);

    const command = { commandId: crypto.randomUUID(), action: 'feed' };
    expect(await post(page, `${LIST}/${id}/care`, command)).toEqual({
      status: 403,
      code: 'forbidden',
    });
    expect(storedCare(IVO)).toEqual(his);
  });

  test('E02-REQ-62, E02-REQ-63, E02-REQ-64, E02-REQ-86: bath, play, sleep and «Arriba»', {
    tag: '@desktop',
  }, async ({ page }) => {
    give({ stats: { food: 4000, hygiene: 1500, happiness: 2000, energy: 4000 } });
    await enter(page);

    await careKey(page, 'clean').click();
    await expectMeters(page, { hygiene: 5 });
    await careKey(page, 'play').click();
    await expectMeters(page, { happiness: 4, energy: 3 });
    const at = await careKey(page, 'sleep').boundingBox();
    await careKey(page, 'sleep').click();

    await expect(petImage(page, 'está dormido')).toBeVisible();
    await expect(careKey(page, 'sleep')).toHaveCount(0);
    expect(await careKey(page, 'wake').boundingBox()).toEqual(at);
    await expect(raiseButton(page, 'energy')).toHaveCount(0);
    expect(storedCare(NOA)?.asleep).toBe(1);

    await careKey(page, 'wake').click();
    await expect(petImage(page, 'está bien')).toBeVisible();
    await expect(careKey(page, 'wake')).toHaveCount(0);
    await expect(careKey(page, 'sleep')).toBeVisible();
    await expect(raiseButton(page, 'energy')).toBeVisible();
  });

  test('E02-REQ-93, E02-REQ-88: after 56 h alone it is sick, «Curar» is marked and heals it', async ({
    page,
  }) => {
    give({
      stats: { food: 7200, hygiene: 7200, happiness: 7200, energy: 7200 },
      minutesAlone: 3400,
    });
    await enter(page);
    await expect(petImage(page, 'está malito')).toBeVisible();
    await expect.poll(() => markedKeys(page)).toEqual(['heal']);
    const body = await page.locator('body').innerText();
    expect(body, 'no countdown, percentage or blame').not.toMatch(
      /\d+\s*%|\d+:\d\d|faltan|quedan|hace \d|hace (mucho|tiempo)|abandon|olvid|descuid/i,
    );

    await careKey(page, 'heal').click();

    await expect(said(page, LABELS.healed)).toBeVisible();
    await expect(petImage(page, 'está bien')).toBeVisible();
    await expectMeters(page, { food: 2, hygiene: 2, happiness: 2, energy: 2 });
    await expect.poll(() => markedKeys(page)).toEqual([]);
    await careKey(page, 'feed').click();
    await expectMeters(page, { food: 4 });
  });
});

test.describe('the meters and the keys', () => {
  test('E02-REQ-82: four meters in order, with their names; low ones in `brick` with the sign of a warning', async ({
    page,
  }) => {
    give({
      stats: { food: 1440, hygiene: 1441, happiness: 0, energy: 7200 },
      wellbeing: 'sad',
    });
    await enter(page);

    const meters = page.getByRole('meter');
    await expect(meters).toHaveCount(STATS.length);
    for (const [index, stat] of STATS.entries()) {
      await expect(meters.nth(index)).toHaveAccessibleName(LABELS.meters[stat]);
      await expect(meters.nth(index)).toHaveAttribute('aria-valuemin', '0');
      await expect(meters.nth(index)).toHaveAttribute('aria-valuemax', '5');
      await expect(page.getByText(LABELS.meters[stat], { exact: true }).first()).toBeVisible();
    }
    await expectMeters(page, { food: 1, hygiene: 2, happiness: 0, energy: 5 });
    const signs = page.locator('.stat-level .warning-sign');
    await expect(signs.filter({ visible: true })).toHaveCount(2);
    expect(await countInMeter(page, 'food', 'brick')).toBeGreaterThan(0);
    expect(await countInMeter(page, 'hygiene', 'brick')).toBe(0);
    expect(await countInMeter(page, 'energy', 'brick')).toBe(0);
    expect(await countInMeter(page, 'energy', 'forest')).toBeGreaterThan(0);
  });

  for (const [what, meter, filled, seed] of [
    ['stat', LABELS.meters.hygiene, 2, { stats: { ...MIDDLE, hygiene: 2000 } }],
    ['low stat', LABELS.meters.food, 1, { stats: { ...MIDDLE, food: 1000 }, wellbeing: 'sad' }],
  ] as const) {
    test(`E02-REQ-82: with forced colours, the filled segments of a ${what} differ from the empty ones`, {
      tag: '@desktop',
    }, async ({ page }) => {
      await page.emulateMedia({ forcedColors: 'active' });
      give(seed);
      await enter(page);

      const colours = await segmentColours(page, meter);

      expect(new Set(colours.slice(0, filled)).size).toBe(1);
      expect(new Set(colours.slice(filled)).size).toBe(1);
      expect(colours[0]).not.toBe(colours.at(-1));
    });
  }

  test('E02-REQ-82: with forced colours, the filled segments of the warmth differ from the empty ones', {
    tag: '@desktop',
  }, async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    givePet(NOA, { warmth: 2 });
    await page.goto('/');
    await redeemCode(page, FAMILY.code);
    await profile(page, NOA).click();
    await typePin(page, PIN);
    await expect(page.getByRole('meter', { name: LABELS.warmth, exact: true })).toBeVisible();

    const colours = await segmentColours(page, LABELS.warmth);

    expect(new Set(colours.slice(0, 2)).size).toBe(1);
    expect(new Set(colours.slice(2)).size).toBe(1);
    expect(colours[0]).not.toBe(colours.at(-1));
  });

  const PAIRS = { food: 'feed', hygiene: 'clean', happiness: 'play', energy: 'sleep' } as const;

  test('E02-REQ-82: the button beside each meter marks its key for 2 s, without blinking', {
    tag: '@desktop',
  }, async ({ page }) => {
    give({ stats: MIDDLE });
    await enter(page);
    const sent = commands(page);
    const [cream, sun] = [await tokenColour(page, 'cream'), await tokenColour(page, 'sun')];

    for (const stat of STATS) {
      const key = careKey(page, PAIRS[stat]);
      const rest = await paintOf(key);
      const box = await key.boundingBox();
      const colours = watchBackground(key, 3500);
      await raiseButton(page, stat).click();
      await expect.poll(() => markedKeys(page), { timeout: 1500 }).toEqual([PAIRS[stat]]);
      expect(await key.boundingBox(), 'it keeps its size').toEqual(box);
      expect(await colours, 'a blink would go back to cream in between').toEqual([
        cream,
        sun,
        cream,
      ]);
      expect(await paintOf(key)).toBe(rest);
      // The button is a sibling of the meter, not around it.
      await expect(raiseButton(page, stat).getByRole('meter')).toHaveCount(0);
    }
    expect(sent).toEqual([]);
  });

  test('E02-REQ-82: the mark of a meter lasts 2 s from the last touch', async ({ page }) => {
    await page.clock.install();
    give({ stats: MIDDLE });
    await enter(page);

    await raiseButton(page, 'food').click();
    await page.clock.runFor(1500);
    await raiseButton(page, 'food').click();
    await page.clock.runFor(1500);
    expect(await markedKeys(page)).toEqual(['feed']);
    await page.clock.runFor(600);
    expect(await markedKeys(page)).toEqual([]);
  });

  test('E02-REQ-82, E02-REQ-83: a key that is not available keeps its look when a meter marks it', async ({
    page,
  }) => {
    give({ stats: { food: 7200, hygiene: 7200, happiness: 7200, energy: 7200 } });
    await enter(page);

    for (const stat of STATS) {
      const key = careKey(page, PAIRS[stat]);
      await raiseButton(page, stat).click();
      await expect(key).toHaveCSS('border-top-width', '4px', { timeout: 1500 });
      await expectDisabledStyle(key);
      await expect(key).toHaveCSS('border-top-width', '2px');
    }
  });

  test('a touch on a meter or on a well one clears a message, never a «Reintentar»', async ({
    page,
  }) => {
    give({ stats: MIDDLE });
    await enter(page);
    for (const touched of [raiseButton(page, 'food'), petButton(page, 'está bien')]) {
      await touch(page, 'heal');
      await expect(said(page, LABELS.isHealthy)).toBeVisible();
      await touched.click();
      await expect(page.getByText(LABELS.isHealthy)).toHaveCount(0);
    }

    const sent = commands(page);
    await page.route(`**${CARE}`, (route) => route.abort(), { times: 1 });
    await careKey(page, 'feed').click();
    await expect(retry(page)).toBeVisible();
    for (const touched of [raiseButton(page, 'food'), petButton(page, 'está bien')]) {
      await touched.click();
      await expect(said(page, LABELS.actionFailed)).toBeVisible();
      await expect(retry(page)).toBeVisible();
    }
    await retry(page).click();
    await expectMeters(page, { food: 5 });
    expect(sent[1]).toEqual(sent[0]);
  });

  test('E02-REQ-83: five keys, always in the same order and in one row', {
    tag: '@desktop',
  }, async ({ page }) => {
    give({ stats: MIDDLE });
    await enter(page);

    const boxes = [];
    for (const key of ['feed', 'clean', 'play', 'sleep', 'heal'] as const) {
      await expect(careKey(page, key)).toBeVisible();
      boxes.push(await careKey(page, key).boundingBox());
    }
    await expect(careKey(page, 'wake')).toHaveCount(0);
    await expect(button(page, LABELS.warmth)).toHaveCount(0);
    expect(new Set(boxes.map((box) => Math.round(box?.y ?? -1))).size).toBe(1);
    const lefts = boxes.map((box) => box?.x ?? -1);
    expect(lefts).toEqual([...lefts].sort((a, b) => a - b));
    for (const box of boxes) expect(box?.height).toBeGreaterThanOrEqual(64);
    await expectDisabledStyle(careKey(page, 'heal'));
    await expect(careKey(page, 'feed')).not.toHaveAttribute('aria-disabled', 'true');
    for (const key of ['feed', 'clean', 'play', 'sleep', 'heal'] as const) {
      await expect(careKey(page, key)).not.toHaveAttribute('disabled');
    }
  });

  const FULL = { food: 7200, hygiene: 7200, happiness: 7200, energy: 7200 };
  const REFUSALS: [string, KeyName, string, PetSeed][] = [
    ['feed when full', 'feed', LABELS.notHungry, { stats: FULL }],
    ['bath when clean', 'clean', LABELS.alreadyClean, { stats: FULL }],
    ['play when happy', 'play', LABELS.enoughPlay, { stats: FULL }],
    ['play when tired', 'play', LABELS.isTired, { stats: { ...MIDDLE, energy: 2000 } }],
    ['play when sick', 'play', LABELS.isSick, { stats: MIDDLE, wellbeing: 'sick' }],
    ['sleep when rested', 'sleep', LABELS.notSleepy, { stats: FULL }],
    ['feed asleep', 'feed', LABELS.isAsleep, { stats: MIDDLE, asleep: true }],
    ['bath asleep', 'clean', LABELS.isAsleep, { stats: MIDDLE, asleep: true }],
    ['play asleep', 'play', LABELS.isAsleep, { stats: MIDDLE, asleep: true }],
    ['heal when well', 'heal', LABELS.isHealthy, { stats: MIDDLE }],
  ];
  for (const [name, key, text, seed] of REFUSALS) {
    test(`E02-REQ-85, E02-REQ-83: ${name} says «${text}» and sends nothing`, async ({ page }) => {
      give(seed);
      await enter(page);
      const sent = commands(page);
      await expectDisabledStyle(careKey(page, key));

      await touch(page, key);

      await expect(said(page, text)).toBeVisible();
      await expect(announced(page, text)).toBeAttached();
      expect(sent).toEqual([]);
    });
  }

  /** The screen offers the key; another device has changed the Carogotchi meanwhile. */
  const OVERTAKEN: [string, KeyName, string, PetSeed, string][] = [
    ['not_needed of food', 'feed', LABELS.notHungry, { stats: MIDDLE }, 'food = 7200'],
    ['not_needed of hygiene', 'clean', LABELS.alreadyClean, { stats: MIDDLE }, 'hygiene = 7200'],
    ['not_needed of play', 'play', LABELS.enoughPlay, { stats: MIDDLE }, 'happiness = 7200'],
    ['too_tired', 'play', LABELS.isTired, { stats: MIDDLE }, 'energy = 2000'],
    ['sick', 'play', LABELS.isSick, { stats: MIDDLE }, "wellbeing = 'sick'"],
    ['not_needed of sleep', 'sleep', LABELS.notSleepy, { stats: MIDDLE }, 'energy = 7200'],
    ['asleep', 'feed', LABELS.isAsleep, { stats: MIDDLE }, 'asleep = 1'],
    ['asleep to sleep', 'sleep', LABELS.isAsleep, { stats: MIDDLE }, 'asleep = 1'],
    ['awake', 'wake', LABELS.alreadyAwake, { stats: MIDDLE, asleep: true }, 'asleep = 0'],
    [
      'not_sick',
      'heal',
      LABELS.isHealthy,
      { stats: MIDDLE, wellbeing: 'sick' },
      "wellbeing = 'well'",
    ],
  ];
  for (const [reason, key, text, seed, change] of OVERTAKEN) {
    test(`E02-REQ-85: a \`state_changed\` ${reason} reads again and says «${text}»`, async ({
      page,
    }) => {
      give(seed);
      await enter(page);
      const sent = commands(page);
      await expect(careKey(page, key)).not.toHaveAttribute('aria-disabled', 'true');
      changePet(NOA, change);

      await careKey(page, key).click();

      await expect(said(page, text)).toBeVisible();
      await expect(retry(page)).toHaveCount(0);
      if (key === 'wake') await expect(careKey(page, 'wake')).toHaveCount(0);
      else if (key === 'sleep' && change === 'asleep = 1') {
        await expect(careKey(page, 'wake')).toBeVisible();
      } else await expect(careKey(page, key)).toHaveAttribute('aria-disabled', 'true');
      expect(sent).toHaveLength(1);
    });
  }
});

test.describe('what each key can do comes only from the server', () => {
  /** Answers the list with `actions` that no rule gives for these meters. */
  async function answerWith(page: Page, changes: object) {
    const list = await readList(page);
    const [pet] = list.carogotchis;
    const serverNow = list.serverNow + 1000;
    const carogotchis = [{ ...pet, ...changes, version: pet.version + 1 }];
    await page.route(`**${LIST}`, (route) =>
      route.fulfill({ json: { ...list, serverNow, carogotchis } }),
    );
    await comeBackToTheApp(page);
  }

  test('E02-REQ-83, E02-REQ-85: neither the availability nor the reason is worked out', async ({
    page,
  }) => {
    give({ stats: MIDDLE });
    await enter(page);
    await answerWith(page, {
      meters: { food: 5, hygiene: 0, happiness: 5, energy: 1 },
      actions: {
        warm: 'not_egg',
        feed: 'ok',
        clean: 'not_needed',
        play: 'too_tired',
        sleep: 'not_needed',
        wake: 'awake',
        heal: 'ok',
      },
    });

    await expectMeters(page, { food: 5, energy: 1 });
    for (const key of ['feed', 'heal'] as const) {
      await expect(careKey(page, key)).not.toHaveAttribute('aria-disabled', 'true');
    }
    for (const [key, text] of [
      ['clean', LABELS.alreadyClean],
      ['play', LABELS.isTired],
      ['sleep', LABELS.notSleepy],
    ] as const) {
      await expectDisabledStyle(careKey(page, key));
      await touch(page, key);
      await expect(said(page, text)).toBeVisible();
    }
  });

  test('E02-REQ-88: only a key that the server allows is marked', async ({ page }) => {
    give({ stats: { ...MIDDLE, food: 1000, hygiene: 1000 }, wellbeing: 'sad' });
    await enter(page);
    await expect.poll(() => markedKeys(page)).toEqual(['feed', 'clean']);
    const [pet] = (await readList(page)).carogotchis;
    await answerWith(page, { actions: { ...pet.actions, clean: 'not_needed' } });

    await expect.poll(() => markedKeys(page)).toEqual(['feed']);
    expect(await thickKeys(page)).toEqual(['feed']);
  });
});

test.describe('the scene', () => {
  // E03: each state has its sky and its ground (CONTRACTS-3.2, «The scene at rest»).
  const SCENES: [PetState, string, PetSeed][] = [
    ['está bien', 'sky', { stats: MIDDLE }],
    ['está triste', 'mist', { stats: { ...MIDDLE, food: 1000 }, wellbeing: 'sad' }],
    ['está malito', 'sky', { stats: { ...MIDDLE, food: 0 }, wellbeing: 'sick' }],
    ['está dormido', 'night', { stats: MIDDLE, asleep: true }],
  ];

  test('E02-REQ-87, E02-REQ-89: four states told by the sky, the badge and the name', async ({
    page,
  }) => {
    give(SCENES[0]?.[2]);
    await enter(page);
    const badges: string[] = [];

    for (const [state, sky, seed] of SCENES) {
      give(seed);
      await page.reload();
      await expect(petImage(page, state)).toBeVisible();
      await expect(scene(page)).toHaveCSS('background-color', await tokenColour(page, sky));
      await expect(scene(page).getByRole('img')).toHaveCount(1);
      await expect(page.getByRole('img', { name: new RegExp(`^${PET}, cría, `) })).toHaveCount(1);
      await expect(scene(page).locator('.pet-screen__ground')).toHaveCSS(
        'background-color',
        await tokenColour(page, sky === 'night' ? 'forest' : 'leaf'),
      );
      badges.push(await badgeShape(page));
    }

    expect(badges[0], 'no badge when well').toBe('');
    for (const badge of badges.slice(1)) expect(badge).not.toBe('');
    expect(new Set(badges).size).toBe(4);
  });

  const PRIORITY: [string, PetState, string, PetSeed][] = [
    [
      'asleep and sad',
      'está dormido',
      'night',
      { stats: { ...MIDDLE, food: 0 }, asleep: true, wellbeing: 'sad' },
    ],
    [
      'asleep and sick',
      'está dormido',
      'night',
      { stats: { ...MIDDLE, food: 0 }, asleep: true, wellbeing: 'sick' },
    ],
    [
      'sick with low stats',
      'está malito',
      'sky',
      { stats: { food: 0, hygiene: 0, happiness: 0, energy: 0 }, wellbeing: 'sick' },
    ],
  ];
  for (const [name, state, sky, seed] of PRIORITY) {
    test(`E02-REQ-87: ${name} shows only «${state}»`, async ({ page }) => {
      const alone = SCENES.find(([shown]) => shown === state)?.[2];
      give(alone);
      await enter(page);
      const badge = await badgeShape(page);

      give(seed);
      await page.reload();
      await expect(petImage(page, state)).toBeVisible();
      await expect(scene(page)).toHaveCSS('background-color', await tokenColour(page, sky));
      expect(await badgeShape(page), 'the badge of that state alone').toBe(badge);
    });
  }

  test('E02-REQ-89: an adult says «adulto»', async ({ page }) => {
    give({ stage: 'adult', stats: MIDDLE });
    await enter(page);

    await expect(petImage(page, 'está bien', 'adulto')).toBeVisible();
    await expect(petButton(page, 'está bien', 'adulto')).toBeVisible();
    await expect(page.getByRole('meter')).toHaveCount(4);
  });
});

test.describe('the key that is needed', () => {
  const NEEDED: [string, KeyName[], PetSeed][] = [
    ['well', [], { stats: MIDDLE }],
    ['sad for food', ['feed'], { stats: { ...MIDDLE, food: 1000 }, wellbeing: 'sad' }],
    ['sad for hygiene', ['clean'], { stats: { ...MIDDLE, hygiene: 1000 }, wellbeing: 'sad' }],
    ['sad for happiness', ['play'], { stats: { ...MIDDLE, happiness: 1000 }, wellbeing: 'sad' }],
    ['sad for energy', ['sleep'], { stats: { ...MIDDLE, energy: 1000 }, wellbeing: 'sad' }],
    [
      'sad for food and happiness',
      ['feed', 'play'],
      { stats: { ...MIDDLE, food: 1000, happiness: 1000 }, wellbeing: 'sad' },
    ],
    [
      'sad and only unhappy, too tired',
      ['sleep'],
      { stats: { ...MIDDLE, happiness: 1000, energy: 2000 }, wellbeing: 'sad' },
    ],
    [
      'sad and everything low',
      ['feed', 'clean', 'sleep'],
      { stats: { food: 1000, hygiene: 1000, happiness: 1000, energy: 1000 }, wellbeing: 'sad' },
    ],
    ['sick', ['heal'], { stats: { ...MIDDLE, food: 0 }, wellbeing: 'sick' }],
    [
      'sick and asleep',
      ['heal'],
      { stats: { ...MIDDLE, food: 0 }, wellbeing: 'sick', asleep: true },
    ],
    ['sad and asleep', [], { stats: { ...MIDDLE, food: 1000 }, wellbeing: 'sad', asleep: true }],
  ];
  for (const [name, keys, seed] of NEEDED) {
    test(`E02-REQ-88: ${name} marks ${keys.join(', ') || 'nothing'}`, async ({ page }) => {
      give(seed);
      await enter(page);
      // After the two blinks the mark stays.
      await page.waitForTimeout(2500);

      expect(await markedKeys(page)).toEqual(keys);
      expect(await thickKeys(page), 'nothing on a key that cannot be used').toEqual(keys);
    });
  }

  test('E02-REQ-88: it blinks when it starts to be needed, and then stays', async ({ page }) => {
    give({ stats: MIDDLE });
    await enter(page);
    const key = careKey(page, 'feed');
    const cream = await tokenColour(page, 'cream');
    const sun = await tokenColour(page, 'sun');
    changePet(NOA, "food = 1000, wellbeing = 'sad', sad_since = last_updated_at");
    const colours = watchBackground(key, 4000);

    await comeBackToTheApp(page);

    const seen = await colours;
    const afterMark = seen.slice(seen.indexOf(sun));
    expect(seen).toContain(sun);
    expect(afterMark, 'blinks to cream').toContain(cream);
    expect(seen.at(-1)).toBe(sun);
    expect(await isMarked(key)).toBe(true);
  });
});

test.describe('the drawing', () => {
  const drawing = (page: Page) => sprite(scene(page));
  const actionLayer = (page: Page, name: string) => layer(page, name);

  /** The image does not move: only the sprite changes its frames. */
  async function playsWithoutMoving(page: Page, animation: string, touch: () => Promise<void>) {
    const image = scene(page).getByRole('img');
    const rest = await image.boundingBox();
    const seen = await watchScene(page);

    await touch();
    await page.waitForTimeout(2500);

    const segments = await seen();
    expect(segments.map((segment) => segment.animation)).toEqual(['idle', animation, 'idle']);
    expect(lasted(segments, 1)).toBeLessThanOrEqual(2100);
    expect(await image.boundingBox()).toEqual(rest);
  }

  test('E02-REQ-84: an accepted action makes it eat for 2 s at most', async ({ page }) => {
    give({ stats: MIDDLE });
    await enter(page);

    await playsWithoutMoving(page, 'eat', () => careKey(page, 'feed').click());

    await expect(said(page, LABELS.results.feed)).toHaveCount(0);
  });

  test('E02-REQ-84: with motion, the layer of the action takes the place of its icon', async ({
    page,
  }) => {
    give({ stats: { ...MIDDLE, food: 2000 } });
    await enter(page);
    const key = careKey(page, 'feed');

    await key.click();

    await expect(actionLayer(page, 'crumbs')).toBeVisible();
    expect(await hasIconOf(page, key)).toBe(false);
    await expect(actionLayer(page, 'crumbs')).toHaveCount(0);
    expect(await hasIconOf(page, key)).toBe(false);
  });

  test('E02-REQ-84: with less motion, `crumbs` is seen for 2 s in place of the icon', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    give({ stats: { ...MIDDLE, food: 2000 } });
    await enter(page);
    const key = careKey(page, 'feed');
    const seen = await watchScene(page);

    await key.click();

    await expect(actionLayer(page, 'crumbs')).toBeVisible();
    expect(await hasIconOf(page, key)).toBe(false);
    await expect(actionLayer(page, 'crumbs')).toHaveCount(0, { timeout: 3000 });
    expectTook(lasted(await seen(), 1), 2000, '`crumbs`');
  });

  test('a touch on a well one makes it happy and calls nobody', async ({ page }) => {
    give({ stats: MIDDLE });
    await enter(page);
    // What Casa reads by itself when it opens has already gone out.
    await page.waitForTimeout(300);
    const requests: string[] = [];
    page.on('request', (request) => requests.push(request.url()));

    await playsWithoutMoving(page, 'happy', () => petButton(page, 'está bien').click());

    expect(requests.filter((url) => url.includes('/api/'))).toEqual([]);
  });

  for (const [name, state, animation, seed] of [
    ['sad', 'está triste', 'sad', { stats: { ...MIDDLE, food: 1000 }, wellbeing: 'sad' }],
    ['sick', 'está malito', 'ill', { stats: { ...MIDDLE, food: 0 }, wellbeing: 'sick' }],
    ['asleep', 'está dormido', 'sleep', { stats: MIDDLE, asleep: true }],
  ] as const) {
    test(`a touch on one that is ${name} does nothing`, async ({ page }) => {
      give(seed);
      await enter(page);
      const sent = commands(page);
      await expect(drawing(page)).toHaveAttribute('data-animation', animation);
      const seen = await watchScene(page);

      await petImage(page, state).click({ force: true });
      await page.waitForTimeout(1000);

      expect((await seen()).map((segment) => segment.animation)).toEqual([animation]);
      expect(sent).toEqual([]);
    });
  }

  test('E02-REQ-84: asleep, an accepted action does not wake the drawing', async ({ page }) => {
    give({ stats: { ...MIDDLE, food: 0 }, asleep: true, wellbeing: 'sick' });
    await enter(page);
    const seen = await watchScene(page);

    await careKey(page, 'heal').click();
    await expect(actionLayer(page, 'bandage')).toBeVisible();
    await expect(actionLayer(page, 'bandage')).toHaveCount(0);

    expect(new Set((await seen()).map((segment) => segment.animation))).toEqual(new Set(['sleep']));
    await expect(said(page, LABELS.healed)).toBeVisible();
    await expect(petImage(page, 'está dormido')).toBeVisible();
  });

  test('an egg is not a button', async ({ page }) => {
    givePet(NOA, { warmth: 2 });
    await page.goto('/');
    await redeemCode(page, FAMILY.code);
    await profile(page, NOA).click();
    await typePin(page, PIN);

    await expect(page.getByRole('img', { name: LABELS.eggAlt(2), exact: true })).toBeVisible();
    await expect(button(page, LABELS.eggAlt(2))).toHaveCount(0);
  });
});

test.describe('while a key waits for its answer', () => {
  test('E02-REQ-84: it stays sunken, the others send nothing and nothing is predicted', {
    tag: '@desktop',
  }, async ({ page }) => {
    give({ stats: { ...MIDDLE, food: 2000, hygiene: 2000 } });
    await enter(page);
    const key = careKey(page, 'feed');
    const rest = await key.boundingBox();
    const sent = commands(page);
    const release = await hold(page, CARE);
    const seen = await watchScene(page);

    await key.click();
    await expect.poll(() => sent.length).toBe(1);

    await expect.poll(async () => (await key.boundingBox())?.y).toBeCloseTo((rest?.y ?? 0) + 4, 0);
    await expect(key).toHaveCSS('box-shadow', 'none');
    await key.click({ force: true });
    await careKey(page, 'clean').click({ force: true });
    await touch(page, 'heal');
    await expect(page.getByText(LABELS.isHealthy)).toHaveCount(0);
    expect(await hasIconOf(page, key), 'nothing is shown as done').toBe(false);
    await page.waitForTimeout(1500);
    expect((await seen()).map(shape)).toEqual(['baby:idle sky-day []']);
    await expectMeters(page, { food: 2, hygiene: 2 });
    expect(sent).toHaveLength(1);

    release();
    await expectMeters(page, { food: 4, hygiene: 2 });
    await expect(key, 'it comes up again').not.toHaveCSS('box-shadow', 'none');
    expect(sent).toHaveLength(1);
  });

  for (const [how, answer] of [
    ['the network fails', null],
    ['the server answers conflict', failure(409, 'conflict')],
    ['the server answers internal', failure(500, 'internal')],
  ] as const) {
    test(`E02-REQ-92, E02-REQ-78: when ${how}, «Reintentar» sends the same commandId`, async ({
      page,
    }) => {
      give({ stats: { ...MIDDLE, food: 2000 } });
      await enter(page);
      const sent = commands(page);
      await page.route(`**${CARE}`, (route) => (answer ? route.fulfill(answer) : route.abort()), {
        times: 1,
      });

      await careKey(page, 'feed').click();

      await expect(said(page, LABELS.actionFailed)).toBeVisible();
      await expectMeters(page, { food: 2 });
      await expect(careKey(page, 'feed'), 'the key is up').not.toHaveCSS('box-shadow', 'none');
      await retry(page).click();
      await expectMeters(page, { food: 4 });
      expect(sent).toHaveLength(2);
      expect(sent[1]).toEqual(sent[0]);
    });
  }

  test('E02-REQ-92: a lost answer and «Reintentar» have one effect', async ({ page }) => {
    give({ stats: { ...MIDDLE, food: 0 }, wellbeing: 'sick' });
    await enter(page);
    const sent = commands(page);
    await loseAnswer(page, CARE);

    await careKey(page, 'feed').click();
    await expect(said(page, LABELS.actionFailed)).toBeVisible();
    await expectMeters(page, { food: 0 });
    await retry(page).click();

    await expectMeters(page, { food: 2 });
    expect(sent[1]).toEqual(sent[0]);
    expect(storedCare(NOA)?.version).toBe(2);
  });

  test('E02-REQ-92: without an answer for 10 s it offers «Reintentar»', async ({ page }) => {
    give({ stats: { ...MIDDLE, food: 2000 } });
    await enter(page);
    const sent = commands(page);
    await page.route(`**${CARE}`, () => {}, { times: 1 });

    await careKey(page, 'feed').click();

    await expect(said(page, LABELS.actionFailed)).toBeVisible({ timeout: 15_000 });
    await retry(page).click();
    await expectMeters(page, { food: 4 });
    expect(sent[1]).toEqual(sent[0]);
  });
});

test.describe('the daily limit', () => {
  for (const [key, seed] of [
    ['feed', { stats: MIDDLE }],
    ['wake', { stats: MIDDLE, asleep: true }],
    ['heal', { stats: { ...MIDDLE, food: 0 }, wellbeing: 'sick' }],
  ] as const) {
    test(`E02-REQ-139: «${LABELS.keys[key]}» says «Por hoy ya está» and the keys stay`, async ({
      page,
    }) => {
      give(seed);
      reachDailyLimit(NOA);
      await enter(page);
      const before = storedCare(NOA);

      await careKey(page, key).click();

      await expect(said(page, LABELS.dailyLimit)).toBeVisible();
      await expect(retry(page)).toHaveCount(0);
      await expect(careKey(page, key)).not.toHaveAttribute('aria-disabled', 'true');
      await expect(careKey(page, key), 'the key is up').not.toHaveCSS('box-shadow', 'none');
      expect(storedCare(NOA)).toEqual(before);
    });
  }
});

test.describe('a second device', () => {
  let other: Page;

  test.beforeEach(async ({ browser, baseURL }) => {
    const context = await browser.newContext();
    await useOwnAddress(context, baseURL as string);
    other = await context.newPage();
  });
  test.afterEach(() => other.context().close());

  test('E02-REQ-90: sees the care when it comes back, without renewing the session', async ({
    page,
  }) => {
    give({ stats: { ...MIDDLE, food: 2000, hygiene: 2000 } });
    await other.clock.install();
    await enter(page);
    await enter(other);
    const refreshes: (string | undefined)[] = [];
    other.on('request', (request) => {
      if (new URL(request.url()).pathname === LIST) refreshes.push(request.headers()['x-refresh']);
    });

    await careKey(page, 'feed').click();
    await expectMeters(page, { food: 4 });
    await comeBackToTheApp(other);

    await expectMeters(other, { food: 4 });
    await careKey(page, 'clean').click();
    await expectMeters(page, { hygiene: 5 });
    await other.clock.fastForward(61_000);
    await expectMeters(other, { hygiene: 5 });
    expect(new Set(refreshes)).toEqual(new Set(['auto']));
  });

  test('E02-REQ-91: an older answer never takes the meters back', async ({ page }) => {
    give({ stats: { ...MIDDLE, food: 2000 } });
    await enter(page);
    const old = await page.evaluate(async (path) => {
      const response = await fetch(path, { headers: { 'x-refresh': 'auto' } });
      return response.text();
    }, LIST);
    await careKey(page, 'feed').click();
    await expectMeters(page, { food: 4 });
    let served = 0;
    await page.route(`**${LIST}`, (route) => {
      served += 1;
      return route.fulfill({ contentType: 'application/json', body: old });
    });

    await comeBackToTheApp(page);
    await expect.poll(() => served).toBeGreaterThan(0);
    // Time for the page to paint what it has just read, if it wrongly did.
    await page.waitForTimeout(500);

    await expectMeters(page, { food: 4 });
  });

  test('E02-REQ-91: with the same version, the answer with the lower serverNow is dropped', async ({
    page,
  }) => {
    give({ stats: { ...MIDDLE, food: 2000 } });
    await enter(page);
    const list = await readList(page);
    const [pet] = list.carogotchis;
    let served = 0;
    const answer = async (later: number, food: number) => {
      const serverNow = list.serverNow + later;
      const carogotchis = [{ ...pet, meters: { ...pet.meters, food } }];
      await page.unroute(`**${LIST}`);
      await page.route(`**${LIST}`, (route) => {
        served += 1;
        return route.fulfill({ json: { ...list, serverNow, carogotchis } });
      });
      served = 0;
      await comeBackToTheApp(page);
      await expect.poll(() => served).toBeGreaterThan(0);
    };

    await answer(60_000, 1);
    await expectMeters(page, { food: 1 });
    await answer(30_000, 2);
    // Time for the page to paint what it has just read, if it wrongly did.
    await page.waitForTimeout(500);
    await expectMeters(page, { food: 1 });
    await answer(90_000, 0);
    await expectMeters(page, { food: 0 });
  });

  test('E02-REQ-90: each 60 s with the page in sight, and not while it is hidden', async ({
    page,
  }) => {
    await page.clock.install();
    give({ stats: MIDDLE });
    await enter(page);
    let reads = 0;
    page.on('request', (request) => {
      if (new URL(request.url()).pathname === LIST) reads += 1;
    });
    const hide = (hidden: boolean) =>
      page.evaluate((value) => {
        Object.defineProperty(document, 'visibilityState', {
          configurable: true,
          get: () => (value ? 'hidden' : 'visible'),
        });
      }, hidden);

    await hide(true);
    await page.clock.runFor(125_000);
    expect(reads).toBe(0);
    await hide(false);
    await page.clock.runFor(60_000);
    await expect.poll(() => reads).toBe(1);
  });

  test('both heal: the second one reads «Está sano» and sees it well', async ({ page }) => {
    give({ stats: { ...MIDDLE, food: 0 }, wellbeing: 'sick' });
    await enter(page);
    await enter(other);
    await careKey(page, 'heal').click();
    await expect(said(page, LABELS.healed)).toBeVisible();

    await careKey(other, 'heal').click();

    await expect(said(other, LABELS.isHealthy)).toBeVisible();
    await expect(petImage(other, 'está bien')).toBeVisible();
    await expectMeters(other, { food: 2 });
  });
});

test.describe('less motion', () => {
  const WAYS = [
    ['prefers-reduced-motion', (page: Page) => page.emulateMedia({ reducedMotion: 'reduce' })],
    [
      '«Menos movimiento»',
      (page: Page) => page.addInitScript(() => localStorage.setItem('less-motion', 'true')),
    ],
  ] as const;
  for (const [how, set] of WAYS) {
    test(`with ${how}, nothing moves and each result is said in words`, async ({ page }) => {
      await set(page);
      give({ stats: { food: 2000, hygiene: 2000, happiness: 2000, energy: 4000 } });
      await enter(page);
      await expectStill(page);

      for (const [key, words, animation, shown] of [
        ['feed', LABELS.results.feed, 'idle', ['crumbs']],
        ['clean', LABELS.results.clean, 'idle', ['bubbles']],
        ['play', LABELS.results.play, 'idle', ['sparkle']],
        ['sleep', LABELS.results.sleep, 'sleep', ['zzz']],
        ['wake', LABELS.results.wake, 'idle', []],
      ] as const) {
        await careKey(page, key).click();
        await expect(said(page, words)).toBeVisible();
        await expect(announced(page, words)).toBeAttached();
        await expect(sprite(scene(page))).toHaveAttribute('data-animation', animation);
        await expect(layers(page)).toHaveCount(shown.length);
        for (const name of shown) await expect(layer(page, name)).toBeVisible();
        await expectStill(page);
      }
      await petButton(page, 'está bien').click();
      await expect(sprite(scene(page))).toHaveAttribute('data-animation', 'idle');
      await expectStill(page);
    });
  }

  for (const [how, set] of WAYS) {
    test(`with ${how}, the needed key appears already marked, and «Curar» says «¡Ya está bien!»`, async ({
      page,
    }) => {
      await set(page);
      give({ stats: { ...MIDDLE, food: 0 }, wellbeing: 'sick' });
      await enter(page);

      for (let look = 0; look < 6; look += 1) {
        expect(await isMarked(careKey(page, 'heal'))).toBe(true);
        await page.waitForTimeout(250);
      }
      await expectStill(page);
      await careKey(page, 'heal').click();
      await expect(said(page, LABELS.healed)).toBeVisible();
      await expectStill(page);
    });
  }

  for (const [how, reducedMotion, lines] of [
    ['with less motion, «Calor» says «Más calentito»', 'reduce', 1],
    ['with motion, «Calor» says nothing extra', 'no-preference', 0],
  ] as const) {
    test(how, async ({ page }) => {
      await page.emulateMedia({ reducedMotion });
      givePet(NOA, { warmth: 1 });
      await page.goto('/');
      await redeemCode(page, FAMILY.code);
      await profile(page, NOA).click();
      await typePin(page, PIN);

      await button(page, LABELS.warmth).click();

      await expect(page.getByRole('img', { name: LABELS.eggAlt(2), exact: true })).toBeVisible();
      // Time for the words to come, if they wrongly did: the drawing can change before them.
      await page.waitForTimeout(500);
      if (lines) await expect(said(page, LABELS.results.warm)).toBeVisible();
      else await expect(page.getByText(LABELS.results.warm)).toHaveCount(0);
    });
  }
});

test.describe('keyboard and screen reader', () => {
  test('E03: the focus is seen over the night of a sleeper, in `sun`', {
    tag: '@desktop',
  }, async ({ page }) => {
    give({ stats: MIDDLE, asleep: true });
    await enter(page);

    await tabTo(page, petButton(page, 'está dormido'));

    // Around the whole sky, inside its border (R385).
    const sun = await tokenColour(page, 'sun');
    await expect.poll(() => petRing(page)).toBe(`inside 4px ${sun}`);
    await expect(petButton(page, 'está dormido')).toHaveCSS('outline-style', 'none');
  });

  for (const colorScheme of ['light', 'dark'] as const) {
    test(`E03 (R385): the ring is around the sky, and is seen with forced colours on a ${colorScheme} page`, async ({
      page,
    }) => {
      give({ stats: MIDDLE });
      await enter(page);
      const pet = petButton(page, 'está bien');
      await expect(scene(page)).toHaveCSS('outline-style', 'none');
      await tabTo(page, pet);
      await expect(scene(page)).toHaveCSS('outline-style', 'solid');
      await expect(pet).toHaveCSS('outline-style', 'none');

      await page.emulateMedia({ forcedColors: 'active', colorScheme });
      const text = await page.evaluate(() => getComputedStyle(document.body).color);
      await expect(scene(page)).toHaveCSS('outline-color', text);
    });
  }

  test('E02-REQ-83, E02-REQ-89, E04-REQ-26: the focus goes «Yo», the name, the drawing, the meters, the keys and the tabs', {
    tag: '@desktop',
  }, async ({ page }) => {
    give({ stats: MIDDLE });
    await enter(page);
    const order = [
      // Story 2.4: the name opens «Cambiar nombre».
      button(page, PET),
      petButton(page, 'está bien'),
      ...STATS.map((stat) => raiseButton(page, stat)),
      ...(['feed', 'clean', 'play', 'sleep', 'heal'] as const).map((key) => careKey(page, key)),
      homeTab(page),
      backpackTab(page),
      clanTab(page),
      wallTab(page),
      carodexTab(page),
    ];

    await tabTo(page, meButton(page));
    for (const next of order) {
      await page.keyboard.press('Tab');
      await expect(next).toBeFocused();
    }
  });

  test('E02-REQ-89: cares with the keyboard and announces each meter that changes, in order', {
    tag: '@desktop',
  }, async ({ page }) => {
    // «Jugar» takes 720 of Energía: 4400 are four segments and 3680, three.
    give({ stats: { ...MIDDLE, happiness: 2000, energy: 4400 } });
    await enter(page);
    const sent = commands(page);
    const heard = await listenToAnnouncements(page);
    await tabTo(page, careKey(page, 'play'));

    await page.keyboard.press('Enter');

    await expectMeters(page, { happiness: 4, energy: 3 });
    const happiness = LABELS.meterChange('Alegría', 4);
    const energy = LABELS.meterChange('Energía', 3);
    await expect.poll(heard).toContain(energy);
    const all = await heard();
    expect(all).toContain(happiness);
    expect(all.indexOf(happiness)).toBeLessThan(all.indexOf(energy));
    for (const line of [happiness, energy]) {
      await expect(page.getByText(line, { exact: true }), 'one line each').toHaveCount(1);
    }
    expect(all, 'a meter that does not change is not announced').not.toContain('Comida, ');
    expect(sent).toHaveLength(1);

    await tabTo(page, careKey(page, 'heal'));
    await page.keyboard.press('Space');
    await expect(announced(page, LABELS.isHealthy)).toBeAttached();
    await expect(careKey(page, 'heal')).toBeFocused();
    expect(sent).toHaveLength(1);
  });
});

test.describe('at 320 px with a default font size of 32 px', () => {
  test('E02-REQ-82, E02-REQ-83: meters in 2×2 and five keys, without sideways scroll', {
    tag: '@desktop',
  }, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await doubleTextSize(page);
    give({ stats: { ...MIDDLE, food: 0 }, wellbeing: 'sick' });
    await enter(page);

    const meters = [];
    for (const stat of STATS) {
      await expectUncut(page.getByText(LABELS.meters[stat], { exact: true }).first());
      meters.push(await statMeter(page, stat).boundingBox());
    }
    const [food, hygiene, happiness, energy] = meters.map((box) => box ?? { x: -1, y: -1 });
    expect(food?.x).toBeLessThan(hygiene?.x ?? 0);
    expect(happiness?.x).toBeLessThan(energy?.x ?? 0);
    expect(Math.max(food?.y ?? 0, hygiene?.y ?? 0)).toBeLessThan(
      Math.min(happiness?.y ?? 0, energy?.y ?? 0),
    );
    const keys = [];
    for (const key of ['feed', 'clean', 'play', 'sleep', 'heal'] as const) {
      await expectUncut(careKey(page, key));
      keys.push(await careKey(page, key).boundingBox());
    }
    expect(new Set(keys.map((box) => Math.round(box?.y ?? -1))).size).toBe(1);
    for (const box of keys) {
      expect(box?.height).toBeGreaterThanOrEqual(64);
      expect(box?.width).toBeGreaterThanOrEqual(48);
    }
    expect(await sidewaysScroll(page)).toBeLessThanOrEqual(0);

    await touch(page, 'play');
    await expectUncut(said(page, LABELS.isSick));
    expect(await sidewaysScroll(page)).toBeLessThanOrEqual(0);
  });
});

test.describe('on a narrow phone', () => {
  const KEYS = ['feed', 'clean', 'play', 'sleep', 'heal'] as const;

  for (const large of [false, true]) {
    test(`E02-REQ-82, E02-REQ-83: no label is cut, also on a marked key${
      large ? ', with a default font size of 32 px' : ''
    }`, { tag: '@desktop' }, async ({ page }) => {
      give({ stats: MIDDLE });
      if (large) await doubleTextSize(page);
      await enter(page);

      for (const width of [320, 330, 345, 359, 360, 380, 401]) {
        await page.setViewportSize({ width, height: 740 });
        for (const stat of STATS) {
          await raiseButton(page, stat).click();
          await expect.poll(() => markedKeys(page), { timeout: 1500 }).toHaveLength(1);
          expect(await labelsOut(page, KEYS), `at ${width} px`).toEqual([]);
          const name = page.getByText(LABELS.meters[stat], { exact: true }).first();
          await expect(name).toHaveCSS('font-size', large ? '28px' : '14px');
          const lines = await name.evaluate((element) => {
            const range = document.createRange();
            range.selectNode(element.lastChild ?? element);
            return range.getClientRects().length;
          });
          expect(lines, `«${LABELS.meters[stat]}» in one line at ${width} px`).toBe(1);
        }
        for (const key of KEYS) {
          expect((await careKey(page, key).boundingBox())?.width).toBeGreaterThanOrEqual(48);
        }
        expect(await sidewaysScroll(page)).toBeLessThanOrEqual(0);
      }
    });
  }
});

test.describe('offline', () => {
  test('E02-REQ-92: without a connection the keys are disabled and send nothing', async ({
    page,
  }) => {
    give({ stats: MIDDLE });
    await enter(page);
    const sent = commands(page);

    await page.context().setOffline(true);

    await expectOfflineBand(page);
    for (const key of ['feed', 'clean', 'play', 'sleep', 'heal'] as const) {
      await expectDisabledStyle(careKey(page, key));
      await touch(page, key);
    }
    await expectNothingDimmed(page);
    await expectMeters(page, { food: 3 });
    expect(sent).toEqual([]);
    await page.context().setOffline(false);
    await expect(careKey(page, 'feed')).not.toHaveAttribute('aria-disabled', 'true');
  });
});

test('the loading egg is plain: cream with a band of moss', async ({ page }) => {
  let asked = false;
  await page.route(`**${LIST}`, () => {
    asked = true;
  });
  await page.goto('/');
  await redeemCode(page, FAMILY.code);
  await profile(page, NOA).click();
  await typePin(page, PIN);
  // The PIN screen also says «Un momento…» while it enters.
  await expect.poll(() => asked).toBe(true);
  await expect(said(page, LABELS.loading)).toBeVisible();

  // DESIGN.md, «Reglas»: the drawing of a creature is 32×32, and anything else is an icon.
  const drawing = page.locator('svg[viewBox="0 0 32 32"]');
  await expect(drawing).toHaveCount(1);
  const rects = await rectsOf(drawing);

  expect([...new Set(rects.map(({ token }) => token))].sort()).toEqual([
    'cream',
    'forest',
    'ink',
    'leaf',
  ]);
  const moss = rects.filter(({ token }) => token === 'leaf' || token === 'forest');
  expect(Math.min(...moss.map(({ y }) => y))).toBeGreaterThanOrEqual(22);
});

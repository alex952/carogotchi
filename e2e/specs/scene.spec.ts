/**
 * Story 3.1: the art is text, and Musguín is seen in Casa. Screens in
 * `apps/api/test/CONTRACTS-3.1.md`; names in `support/labels.ts`.
 */

import {
  adoptButton,
  answerNotNew,
  baby,
  egg,
  expectBorn,
  hold,
  home,
  LIST,
  nest,
  openNaming,
  petName,
  readyButton,
  warmKey,
} from '../support/adoption';
import { backpackTab, carodexTab, clanTab, homeTab, wallTab } from '../support/backpack';
import {
  careKey,
  countOf,
  expectMeters,
  MIDDLE,
  petButton,
  petImage,
  tokenColour,
} from '../support/care';
import { freshClanAdmin } from '../support/clan';
import { useOwnAddress } from '../support/client';
import { parseCsp } from '../support/csp';
import {
  addFamily,
  addMembers,
  givePet,
  MINUTES_TO_GROW,
  makeFamilyAdmin,
  type PetSeed,
  removeFamily,
} from '../support/database';
import { button, doubleTextSize, profile, redeemCode, tabTo, typePin } from '../support/entry';
import { expectStill, meButton, sidewaysScroll } from '../support/families';
import { addPet, growButton, grownHeading, okayButton, petRow } from '../support/growth-names';
import { LABELS } from '../support/labels';
import { openCard, openMyFamily } from '../support/members';
import { comeBackToTheApp } from '../support/pin-session';
import {
  animationName,
  COLUMNS,
  classed,
  expectSprite,
  FAMILY,
  ID,
  KID,
  layer,
  layers,
  measure,
  middles,
  NO_SHEET,
  PET,
  PIN,
  paintedImage,
  positionsAt,
  screen,
  sideFor,
  sprite,
  spriteRequests,
  styleOf,
  TUTOR,
  tabsIntoScene,
  timingOf,
  watchImages,
  withSpecies,
} from '../support/scene';
import { expect, type Page, test } from '../support/test';

test.skip(!!process.env.E2E_BASE_URL, 'needs the local operator secret and a local database');
test.beforeEach(({ context, baseURL }) => useOwnAddress(context, baseURL as string));

test.beforeEach(async ({ request, baseURL }) => {
  // Starts the Clan on an empty database.
  await freshClanAdmin(request, baseURL as string);
  addFamily(FAMILY.name, FAMILY.code);
  addMembers(FAMILY.name, [TUTOR, KID], PIN);
  makeFamilyAdmin(TUTOR);
});
test.afterEach(() => removeFamily(FAMILY.name));

/** From a first visit to Casa of that Member. */
async function enter(page: Page, name = KID) {
  await page.goto('/');
  await redeemCode(page, FAMILY.code);
  await profile(page, name).click();
  await typePin(page, PIN);
  await expect(home(page)).toBeVisible();
}

const give = (seed: PetSeed = {}) => givePet(KID, { name: PET, ...seed });

const atHome = async (page: Page, seed: PetSeed = {}) => {
  give({ stats: MIDDLE, ...seed });
  await enter(page);
  await expect(sprite(screen(page))).toBeVisible();
};

/** The ways to ask for less motion. */
const WAYS = [
  ['prefers-reduced-motion', (page: Page) => page.emulateMedia({ reducedMotion: 'reduce' })],
  [
    '«Menos movimiento»',
    (page: Page) => page.addInitScript(() => localStorage.setItem('less-motion', 'true')),
  ],
] as const;

test('E03-REQ-32, E03-REQ-31: the sheet of Musguín is served as image/png and Casa paints it', {
  tag: ['@ci', '@desktop'],
}, async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  const violations: string[] = [];
  page.on('console', (message) => {
    if (message.text().includes('Content Security Policy')) violations.push(message.text());
  });
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', ({ violatedDirective, blockedURI }) =>
      console.error(`Content Security Policy: ${violatedDirective} ${blockedURI}`),
    );
  });
  const served = page.waitForResponse(
    (response) => new URL(response.url()).pathname === `/sprites/${ID}-baby.png`,
  );

  await atHome(page);

  const sheet = await served;
  expect(sheet.status()).toBe(200);
  expect(sheet.headers()['content-type']).toContain('image/png');
  const drawing = sprite(screen(page));
  await expect(drawing).toContainClass(`sheet-${ID}-baby`);
  expect(await paintedImage(drawing)).toMatchObject({
    pathname: `/sprites/${ID}-baby.png`,
    width: 128,
    height: 192,
  });
  expect((await drawing.boundingBox())?.width).toBe(192);
  expect(violations).toEqual([]);
});

test.describe('Casa and the nest', () => {
  test('E03-REQ-28, E03-REQ-78: «Sin Carogotchi» is the egg of the nest, still, behind the layer `nest`', async ({
    page,
  }) => {
    await enter(page);
    await expect(nest(page)).toBeVisible();

    const drawing = sprite(screen(page));
    await expectSprite(drawing, ID, 'egg', 'wobble');
    await expect(drawing).toContainClass('sprite-still sprite-home');
    expect(await animationName(drawing)).toBe('none');
    await expect(layer(page, 'nest')).toBeVisible();
    await expect(layers(page)).toHaveCount(1);
    await expect(page.locator('[data-scene="sky-day"]')).toHaveCount(1);
    // In front of the egg: after it in the same stack.
    const after = await drawing.evaluate((element) => {
      const front = element.parentElement?.querySelector('[data-layer="nest"]');
      return (
        !!front && !!(element.compareDocumentPosition(front) & Node.DOCUMENT_POSITION_FOLLOWING)
      );
    });
    expect(after).toBe(true);
    await expect(screen(page).getByRole('img')).toHaveCount(1);
    await expect(button(page, LABELS.nestAlt)).toHaveCount(0);
  });

  test('E03-REQ-07, E03-REQ-29: an egg plays `wobble` with its pause of 1 s', async ({ page }) => {
    givePet(KID, { warmth: 2 });
    await enter(page);
    await expect(egg(page, 2)).toBeVisible();

    const drawing = sprite(screen(page));
    await expectSprite(drawing, ID, 'egg', 'wobble');
    await expect(drawing).not.toContainClass('sprite-still');
    await expect(layer(page, 'nest')).toHaveCount(0);
    await expect(page.locator('[data-scene="sky-day"]')).toHaveCount(1);
    expect(await animationName(drawing)).toBe('wobble-pause');
    expect(await timingOf(drawing)).toEqual({ duration: 1800, iterations: Infinity });
    expect(await positionsAt(drawing, [...middles(4, 200), 1300, 1750])).toEqual([
      ...COLUMNS,
      0,
      0,
    ]);
    await expect(button(page, LABELS.eggAlt(2))).toHaveCount(0);
  });

  test('E03-REQ-23, E03-REQ-24, E03-REQ-28, E03-REQ-29: a baby is a crisp sprite over `sky-day` that plays `idle`', async ({
    page,
  }) => {
    await atHome(page);
    await expect(baby(page, PET)).toBeVisible();

    const drawing = sprite(screen(page));
    await expectSprite(drawing, ID, 'baby', 'idle');
    await expect(drawing).toContainClass('sprite-home');
    await expect(drawing).toHaveAttribute('aria-hidden', 'true');
    await expect(drawing).not.toHaveAttribute('style');
    expect(await styleOf(drawing, 'image-rendering')).toBe('pixelated');
    expect(await styleOf(drawing, 'background-size')).toBe('400% 600%');
    expect(await styleOf(drawing, 'background-position-y')).toBe('0%');
    expect(await styleOf(drawing, 'background-image')).toMatch(
      new RegExp(`/sprites/${ID}-baby\\.png\\?v=[0-9a-f]{8}"\\)$`),
    );
    expect(await animationName(drawing)).toBe('frames-2');
    expect(await timingOf(drawing)).toEqual({ duration: 1000, iterations: Infinity });
    expect(await positionsAt(drawing, middles(2, 500))).toEqual(COLUMNS.slice(0, 2));

    // Back to front: background, shadow and Carogotchi, inside the image.
    const order = await screen(page)
      .getByRole('img')
      .evaluate((image) =>
        [...image.querySelectorAll('.scene, .pet-shadow, .sprite')].map((part) =>
          ['scene', 'pet-shadow', 'sprite'].find((name) => part.classList.contains(name)),
        ),
      );
    expect(order).toEqual(['scene', 'pet-shadow', 'sprite']);
    await expect(screen(page).locator('.scene.scene-sky-day')).toHaveCount(1);
    await expect(page.locator('[data-scene="sky-day"]')).toHaveCount(1);
    await expect(layers(page)).toHaveCount(0);
    await expect(screen(page).getByRole('img')).toHaveCount(1);
    await expect(petButton(page, 'está bien')).toBeVisible();
    await expect(page.locator('canvas')).toHaveCount(0);
  });

  for (const [name, state, seed, animation, background, shown] of [
    [
      'sad',
      'está triste',
      { stats: { ...MIDDLE, food: 1000 }, wellbeing: 'sad' },
      'sad',
      'sky-rain',
      ['rain'],
    ],
    [
      'sick',
      'está malito',
      { stats: { ...MIDDLE, food: 0 }, wellbeing: 'sick' },
      'ill',
      'sky-day',
      ['blanket', 'thermometer'],
    ],
    ['asleep', 'está dormido', { asleep: true }, 'sleep', 'sky-night', ['zzz']],
  ] as const) {
    test(`E03-REQ-28, E03-REQ-29: ${name}, it plays \`${animation}\` over \`${background}\``, async ({
      page,
    }) => {
      await atHome(page, seed);

      await expect(petImage(page, state)).toBeVisible();
      await expectSprite(sprite(screen(page)), ID, 'baby', animation);
      await expect(page.locator(`[data-scene="${background}"]`)).toHaveCount(1);
      await expect(layers(page)).toHaveCount(shown.length);
      for (const [at, expected] of shown.entries()) {
        await expect(layers(page).nth(at)).toHaveAttribute('data-layer', expected);
      }
    });
  }

  test('E03-REQ-28: an adult has the sheet of the adult', async ({ page }) => {
    await atHome(page, { stage: 'adult' });

    await expect(petImage(page, 'está bien', 'adulto')).toBeVisible();
    await expectSprite(sprite(screen(page)), ID, 'adult', 'idle');
    expect(await paintedImage(sprite(screen(page)))).toMatchObject({ width: 128, height: 192 });
  });

  test('E03-REQ-28: the loading screen keeps its own egg and asks for no sheet (D-E03-11)', async ({
    page,
  }) => {
    const requests = spriteRequests(page);
    const release = await hold(page, LIST);
    await page.goto('/');
    await redeemCode(page, FAMILY.code);
    await profile(page, KID).click();
    await typePin(page, PIN);

    await expect(page.locator('svg[viewBox="0 0 32 32"]')).toHaveCount(1);
    await expect(page.getByTestId('pet-sprite')).toHaveCount(0);
    expect(requests.pngs()).toEqual([]);
    release();
    await expect(nest(page)).toBeVisible();
    await expect(page.locator('svg[viewBox="0 0 32 32"]')).toHaveCount(0);
  });
});

test.describe('«Sus Carogotchis»', () => {
  for (const stage of ['baby', 'adult'] as const) {
    test(`E03-REQ-23, E03-REQ-25, E03-REQ-28: each Carogotchi is a still sprite at ×2, the ${stage} and the egg`, {
      tag: '@desktop',
    }, async ({ page }) => {
      give({ stage, stats: MIDDLE });
      addPet(KID);
      const requests = spriteRequests(page);
      await enter(page, TUTOR);
      await openMyFamily(page);

      const card = await openCard(page, KID);

      for (const [row, kind, animation, name] of [
        [
          petRow(card, PET),
          stage,
          'idle',
          LABELS.petAlt(PET, stage === 'baby' ? 'cría' : 'adulto', 'está bien'),
        ],
        [petRow(card, LABELS.egg), 'egg', 'wobble', LABELS.eggAlt(0)],
      ] as const) {
        const drawing = sprite(row);
        await expectSprite(drawing, ID, kind, animation);
        await expect(drawing).toContainClass('sprite-x2 sprite-still');
        expect(await animationName(drawing)).toBe('none');
        expect(await drawing.boundingBox()).toMatchObject({ width: 64, height: 64 });
        const image = row.getByRole('img', { name, exact: true });
        await expect(image.getByTestId('pet-sprite')).toHaveCount(1);
        await expect(row.locator('.scene, [data-layer]')).toHaveCount(0);
      }
      await expect(card.locator('.pet-screen')).toHaveCount(0);
      await expect
        .poll(() => requests.pngs())
        .toEqual(expect.arrayContaining([`${ID}-${stage}.png`, `${ID}-egg.png`]));
    });
  }
});

test.describe('hatching and growing', () => {
  const MOTION = [['with motion', async (_: Page) => {}], ...WAYS] as const;

  for (const [how, set] of MOTION) {
    test(`E03-REQ-28: ${how}, hatching is the egg and the baby, then Casa`, async ({ page }) => {
      await set(page);
      givePet(KID, { warmth: 5 });
      await enter(page);
      await openNaming(page);
      await expectSprite(sprite(screen(page)), ID, 'egg', 'wobble');
      await expect(sprite(screen(page))).toContainClass('sprite-still');
      const seen = await watchImages(page);
      await answerNotNew(page);

      await petName(page).fill(PET);
      await readyButton(page).click();

      await expectBorn(page, PET);
      // With motion the egg hatches in its own sheet, and Casa has the baby after it.
      const [images, names] =
        how === 'with motion'
          ? [
              ['egg:wobble:still', 'egg:hatch:free', 'baby:idle:free'],
              ['none', 'frames-4', 'frames-2'],
            ]
          : [
              ['egg:wobble:still', 'baby:idle:still', 'baby:idle:free'],
              ['none', 'none', 'none'],
            ];
      await expect.poll(async () => (await seen()).map(({ image }) => image)).toEqual(images);
      expect((await seen()).map((image) => image.animationName)).toEqual(names);
    });

    test(`E03-REQ-28: ${how}, growing is still images of the baby and the adult, then Casa`, async ({
      page,
    }) => {
      await set(page);
      await atHome(page, { growthMinutes: MINUTES_TO_GROW });
      const seen = await watchImages(page);

      await growButton(page).click();

      await expect(grownHeading(page)).toBeVisible();
      // At the end the adult always loses `sprite-still`; with less motion it looks the same.
      await expect
        .poll(async () => (await seen()).map(({ image }) => image))
        .toEqual(['baby:idle:free', 'baby:idle:still', 'adult:idle:still', 'adult:idle:free']);
      await okayButton(page).click();
      await expect(home(page)).toBeVisible();
      await expectSprite(sprite(screen(page)), ID, 'adult', 'idle');
      await expect(sprite(screen(page))).not.toContainClass('sprite-still');
    });
  }
});

test.describe('sizes', () => {
  /** Everything is in the same square, and the ground starts at row 29. */
  async function expectLayout(page: Page, side: number) {
    await expect.poll(async () => (await measure(page)).sprite?.width).toBe(side);
    const found = await measure(page);
    const scale = side / 32;
    const { box, sprite: drawing } = found;
    if (!drawing) throw new Error('no sprite');

    expect(side, 'the step of its inner width').toBe(sideFor(found.inner, found.window));
    expect(drawing.height).toBe(side);
    expect(Math.abs(box.width - box.height), 'the screen is square').toBeLessThanOrEqual(1);
    expect(Math.abs(drawing.x + side / 2 - (box.x + box.width / 2))).toBeLessThanOrEqual(1);
    expect(Math.abs(drawing.y + side - (box.y + box.height))).toBeLessThanOrEqual(1);
    for (const same of [found.scene, ...found.layers]) expect(same).toEqual(drawing);
    expect(found.ground?.width).toBeCloseTo(box.width, 0);
    expect(found.ground?.y).toBeCloseTo(drawing.y + 29 * scale, 0);
    expect(found.shadow?.y).toBeCloseTo(drawing.y + 29 * scale, 0);
    expect(found.shadow?.width).toBeCloseTo(16 * scale, 0);
    expect(found.shadow?.height).toBeCloseTo(scale, 0);
  }

  for (const [width, side, text] of [
    [320, 160, 100],
    [360, 192, 100],
    [360, 160, 200],
    [1024, 256, 100],
  ] as const) {
    test(`E03-REQ-25, E03-REQ-26: ${side} px at ${width} px with text at ${text} %, without sideways scroll`, {
      tag: '@desktop',
    }, async ({ page }) => {
      await page.setViewportSize({ width, height: 740 });
      if (text === 200) await doubleTextSize(page);
      await atHome(page);

      await expectLayout(page, side);
      expect(await sidewaysScroll(page)).toBeLessThanOrEqual(0);
    });
  }

  test('E03-REQ-26: under 240 px of inner width it is 128 px, and CSS alone follows the window', {
    tag: '@desktop',
  }, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await atHome(page);
    await expectLayout(page, 192);

    await page.setViewportSize({ width: 240, height: 740 });

    expect((await measure(page)).inner).toBeLessThan(240);
    await expectLayout(page, 128);
    await page.setViewportSize({ width: 1024, height: 740 });
    await expectLayout(page, 256);
  });

  test('E03-REQ-25, E03-REQ-78: the nest and its layer at 320 and 360 px', {
    tag: '@desktop',
  }, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 740 });
    await enter(page);

    await expectLayout(page, 160);
    await page.setViewportSize({ width: 360, height: 740 });
    await expectLayout(page, 192);
  });

  test('E03-REQ-28: at the sides go the colours of the sky and of the ground', async ({ page }) => {
    await atHome(page);

    await expect(screen(page)).toHaveCSS('background-color', await tokenColour(page, 'sky'));
    await expect(screen(page).locator('.pet-screen__ground')).toHaveCSS(
      'background-color',
      await tokenColour(page, 'leaf'),
    );
    await expect(screen(page).locator('.pet-shadow')).toHaveCSS(
      'background-color',
      await tokenColour(page, 'forest'),
    );
  });
});

test('with forced colours, the scene keeps those of the drawing', { tag: '@desktop' }, async ({
  page,
}) => {
  await atHome(page);
  const parts = [
    [screen(page), await tokenColour(page, 'sky')],
    [screen(page).locator('.pet-screen__ground'), await tokenColour(page, 'leaf')],
    [screen(page).locator('.pet-shadow'), await tokenColour(page, 'forest')],
  ] as const;

  await page.emulateMedia({ forcedColors: 'active' });

  for (const [part, colour] of parts) await expect(part).toHaveCSS('background-color', colour);
});

test.describe('focus', () => {
  test('E03-REQ-28, E04-REQ-26: «Yo», the name, the drawing, the meters, the keys and the tabs', {
    tag: '@desktop',
  }, async ({ page }) => {
    await atHome(page);
    const meters = ['food', 'hygiene', 'happiness', 'energy'] as const;
    const order = [
      button(page, PET),
      petButton(page, 'está bien'),
      ...meters.map((stat) => button(page, LABELS.raiseWith[stat])),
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

  test('E03-REQ-28: in the nest the drawing does not take the focus', async ({ page }) => {
    await enter(page);
    await expect(adoptButton(page)).toBeVisible();
    await tabTo(page, meButton(page));

    expect(await tabsIntoScene(page)).toBe(false);
  });

  test('E03-REQ-28: with an egg the drawing does not take the focus', async ({ page }) => {
    givePet(KID, { warmth: 2 });
    await enter(page);
    await expect(warmKey(page)).toBeVisible();
    await tabTo(page, meButton(page));

    expect(await tabsIntoScene(page)).toBe(false);
  });

  test('E03-REQ-28: a refresh does not move the focus from the drawing', async ({ page }) => {
    await atHome(page);
    await tabTo(page, petButton(page, 'está bien'));
    const read = page.waitForResponse((response) => new URL(response.url()).pathname === LIST);

    await comeBackToTheApp(page);
    await read;

    await expect(petButton(page, 'está bien')).toBeFocused();
  });
});

test.describe('less motion', () => {
  for (const [how, set] of WAYS) {
    for (const [what, seed] of [
      ['the nest', null],
      ['an egg', { warmth: 2 }],
      ['a baby', { name: PET, stats: MIDDLE }],
    ] as const) {
      test(`E03-REQ-23, E03-REQ-29: with ${how}, ${what} shows its first frame and nothing moves`, async ({
        page,
      }) => {
        await set(page);
        if (seed) givePet(KID, seed);
        await enter(page);
        const drawing = sprite(screen(page));
        await expect(drawing).toBeVisible();

        for (const part of [drawing, ...(await layers(page).all())]) {
          expect(await animationName(part)).toBe('none');
          expect(await part.evaluate((element) => element.getAnimations().length)).toBe(0);
          expect(await styleOf(part, 'background-position-x')).toBe('0%');
        }
        await expectStill(page);
      });
    }
  }
});

test.describe('a Species without a sheet', () => {
  for (const [stage, animation, seed] of [
    ['egg', 'wobble', { warmth: 2 }],
    ['baby', 'idle', { name: PET, stats: MIDDLE }],
  ] as const) {
    test(`E03-REQ-30, E03-REQ-31: an unknown ${stage} uses \`unknown\` and asks for no sheet of its own`, async ({
      page,
    }) => {
      givePet(KID, seed);
      await withSpecies(page, NO_SHEET);
      const requests = spriteRequests(page);

      await enter(page);

      const drawing = sprite(screen(page));
      await expectSprite(drawing, NO_SHEET, stage, animation, `sheet-unknown-${stage}`);
      expect(await paintedImage(drawing)).toMatchObject({
        pathname: `/sprites/unknown-${stage}.png`,
        width: 128,
      });
      expect(await animationName(drawing)).not.toBe('none');
      await expect(stage === 'egg' ? egg(page, 2) : baby(page, PET)).toBeVisible();
      expect(requests.pngs()).toContain(`unknown-${stage}.png`);
      expect(
        requests.pngs().filter((name) => name.startsWith(NO_SHEET) || name.startsWith(ID)),
      ).toEqual([]);
    });
  }

  test('E03-REQ-30: a sheet that does not load gives `unknown`, once, and everything else works', async ({
    page,
  }) => {
    let asked = 0;
    await page.route(`**/${ID}-baby.png*`, (route) => {
      asked += 1;
      return route.abort();
    });
    await atHome(page, { stats: { ...MIDDLE, food: 2000 } });

    const drawing = sprite(screen(page));
    await expectSprite(drawing, ID, 'baby', 'idle', 'sheet-unknown-baby');
    await expect(drawing).not.toContainClass(`sheet-${ID}-baby`);
    await expect(baby(page, PET)).toBeVisible();
    await expect(petButton(page, 'está bien')).toBeVisible();
    await page.waitForTimeout(1000);
    const tried = asked;
    const read = page.waitForResponse((response) => new URL(response.url()).pathname === LIST);
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await read;
    await page.waitForTimeout(500);
    expect(asked, 'a refresh does not try again').toBe(tried);
    await expectMeters(page, { food: 2 });
    await careKey(page, 'feed').click();
    await expect(page.getByRole('meter', { name: LABELS.meters.food })).not.toHaveAttribute(
      'aria-valuenow',
      '2',
    );
  });

  test('E03-REQ-30: when the connection comes back, the sheet that failed is asked for again', async ({
    page,
  }) => {
    let [asked, works] = [0, false];
    let arrive = () => {};
    const arrived = new Promise<void>((resolve) => {
      arrive = resolve;
    });
    await page.route(`**/${ID}-baby.png*`, async (route) => {
      asked += 1;
      if (!works) return route.abort();
      await arrived;
      await route.continue();
    });
    await atHome(page);
    const drawing = sprite(screen(page));
    await expect(drawing).toContainClass('sheet-unknown-baby');
    const moss = await countOf(page, drawing, 'leaf');
    const reconnect = async () => {
      const tried = asked;
      await page.context().setOffline(true);
      await page.context().setOffline(false);
      await expect.poll(() => asked).toBeGreaterThan(tried);
    };

    await reconnect();
    await page.waitForTimeout(500);
    await expect(drawing, 'it fails again').toContainClass('sheet-unknown-baby');

    works = true;
    await reconnect();
    await page.waitForTimeout(300);
    await expect(drawing, 'until it comes').toContainClass('sheet-unknown-baby');
    arrive();
    await expectSprite(drawing, ID, 'baby', 'idle');
    await expect(drawing).not.toContainClass('sheet-unknown-baby');
    await expect(drawing).not.toHaveAttribute('style');
    // The class alone does not say that the browser paints it.
    await expect.poll(() => countOf(page, drawing, 'leaf')).toBeGreaterThan(moss);
  });

  test('E03-REQ-30: the change to `unknown` does not move the focus', async ({ page }) => {
    let release = () => {};
    const released = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route(`**/${ID}-baby.png*`, async (route) => {
      await released;
      await route.abort();
    });
    await atHome(page);
    await tabTo(page, petButton(page, 'está bien'));

    release();

    await expect(sprite(screen(page))).toContainClass('sheet-unknown-baby');
    await expect(petButton(page, 'está bien')).toBeFocused();
  });
});

test.describe('what is asked for', () => {
  for (const [what, seed, sheet] of [
    ['the nest', null, 'egg'],
    ['an egg', { warmth: 2 }, 'egg'],
    ['a baby', { name: PET }, 'baby'],
    ['an adult', { name: PET, stage: 'adult' }, 'adult'],
  ] as const) {
    test(`E03-REQ-31: ${what} asks only for the sheets that are seen, each with its \`?v=\``, async ({
      page,
    }) => {
      if (seed) givePet(KID, seed);
      const requests = spriteRequests(page);

      await enter(page);
      await expect(sprite(screen(page))).toBeVisible();

      const wanted = [`${ID}-${sheet}.png`, 'scenes.png', ...(seed ? [] : ['layers.png'])].sort();
      await expect.poll(() => requests.pngs()).toEqual(expect.arrayContaining(wanted));
      // `layers.png` may be asked for without a nest.
      expect(requests.pngs().filter((name) => name !== 'layers.png')).toEqual(
        wanted.filter((name) => name !== 'layers.png'),
      );
      for (const { name, v } of requests.sent.filter((request) => request.name.endsWith('.png'))) {
        expect(v, name).toMatch(/^[0-9a-f]{8}$/);
      }
      expect(requests.sent.some(({ name }) => name === 'sprites.css')).toBe(true);
      await page.waitForTimeout(500);
      const before = requests.sent.length;
      const read = page.waitForResponse((response) => new URL(response.url()).pathname === LIST);
      await comeBackToTheApp(page);
      await read;
      await page.waitForTimeout(500);
      expect(requests.sent.slice(before), 'a refresh asks for nothing again').toEqual([]);
    });
  }
});

test.describe('the style sheet', () => {
  for (const [animation, stage, y, name, duration, iterations] of [
    ['wobble', 'egg', '0%', 'wobble-pause', 1800, Infinity],
    ['hatch', 'egg', '100%', 'frames-4', 1200, 1],
    ['idle', 'baby', '0%', 'frames-2', 1000, Infinity],
    ['eat', 'baby', '20%', 'frames-4', 800, 2],
    ['sleep', 'baby', '40%', 'frames-2', 1600, Infinity],
    ['happy', 'baby', '60%', 'frames-4', 600, 2],
    ['sad', 'adult', '80%', 'frames-2', 1400, Infinity],
    ['ill', 'adult', '100%', 'frames-2', 1200, Infinity],
  ] as const) {
    test(`E03-REQ-07, E03-REQ-24: \`anim-${animation}\` has its row, frames, times and loops`, async ({
      page,
    }) => {
      await page.goto('/');
      const probe = await classed(
        page,
        `sprite stage-${stage} sheet-${ID}-${stage} anim-${animation} sprite-x2`,
      );

      expect(await styleOf(probe, 'background-position-y')).toBe(y);
      expect(await animationName(probe)).toBe(name);
      expect(await timingOf(probe)).toEqual({ duration, iterations });
      const frames = name === 'frames-2' ? 2 : 4;
      const ms = name === 'wobble-pause' ? 200 : duration / frames;
      expect(await positionsAt(probe, middles(frames, ms))).toEqual(COLUMNS.slice(0, frames));
    });
  }

  test('E03-REQ-07, E03-REQ-23: `anim-once` plays once, `wobble` without its pause, and `sprite-still` not at all', async ({
    page,
  }) => {
    await page.goto('/');
    const base = `sprite stage-baby sheet-${ID}-baby`;

    const idle = await classed(page, `${base} anim-idle anim-once`);
    const wobble = await classed(page, `sprite stage-egg sheet-${ID}-egg anim-wobble anim-once`);
    const still = await classed(page, `${base} anim-happy sprite-still`);

    expect(await timingOf(idle)).toEqual({ duration: 1000, iterations: 1 });
    expect(await animationName(wobble)).toBe('frames-4');
    expect(await timingOf(wobble)).toEqual({ duration: 800, iterations: 1 });
    expect(await animationName(still)).toBe('none');
  });

  test('E03-REQ-24, E03-REQ-25: the scales ×2, ×3, ×4, ×5, ×6 and ×8', { tag: '@desktop' }, async ({
    page,
  }) => {
    await page.goto('/');

    for (const scale of [2, 3, 4, 5, 6, 8]) {
      const probe = await classed(page, `sprite sprite-x${scale}`);
      expect(await probe.boundingBox()).toMatchObject({ width: 32 * scale, height: 32 * scale });
    }
  });

  test('E03-REQ-08, E03-REQ-10: each layer and each sky is in its row or column', async ({
    page,
  }) => {
    await page.goto('/');

    // Twelve rows since `date-hearts`, the last one (CONTRACTS-7.1.md, «Art»).
    for (const [name, row] of [
      ['crack', 8],
      ['nest', 9],
      ['date-hearts', 11],
    ] as const) {
      const probe = await classed(page, `layer layer-${name}`);
      expect(await styleOf(probe, 'background-size')).toBe('400% 1200%');
      const y = await styleOf(probe, 'background-position-y');
      expect(y).toMatch(/%$/);
      expect(Number.parseFloat(y)).toBeCloseTo((row / 11) * 100, 2);
      expect(await paintedImage(probe)).toMatchObject({ width: 128, height: 384 });
    }
    for (const [name, x] of [
      ['sky-day', '0%'],
      ['sky-rain', '50%'],
      ['sky-night', '100%'],
    ] as const) {
      const probe = await classed(page, `scene scene-${name}`);
      expect(await styleOf(probe, 'background-size')).toBe('300% 100%');
      expect(await styleOf(probe, 'background-position-x')).toBe(x);
      expect(await paintedImage(probe)).toMatchObject({ width: 96, height: 32 });
    }
  });

  test('E03-REQ-11: nothing of the scene depends on the order of the two style sheets', {
    tag: '@desktop',
  }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await atHome(page);
    const look = () =>
      screen(page).evaluate((element) =>
        [element, ...element.querySelectorAll('*')].map((part) => {
          const style = getComputedStyle(part);
          const { width, height, x, y } = part.getBoundingClientRect();
          const painted = ['background-image', 'background-position', 'background-size', 'display']
            .map((property) => style.getPropertyValue(property))
            .join('|');
          return `${part.getAttribute('class')} ${width} ${height} ${x} ${y} ${painted}`;
        }),
      );
    const before = await look();

    for (const place of ['append', 'prepend'] as const) {
      await page.evaluate(async (move) => {
        const link = document.querySelector('link[href="/sprites/sprites.css"]');
        if (!link) throw new Error('sprites.css is not linked');
        const loaded = new Promise((resolve) => link.addEventListener('load', resolve));
        document.head[move](link);
        await loaded;
      }, place);
      await expect.poll(look).toEqual(before);
    }
  });
});

test.describe('served files', () => {
  /** Every address that the style sheet asks for. */
  async function sheetsOf(page: Page): Promise<string[]> {
    const css = await page.request.get('/sprites/sprites.css');
    expect(css.headers()['content-type']).toContain('text/css');
    const found = [...(await css.text()).matchAll(/url\(\s*["']?([^"')]+)/g)];
    return [...new Set(found.map((match) => match[1] as string))];
  }

  test('E03-REQ-01, E03-REQ-31: every sheet that the style sheet names is served as image/png', async ({
    page,
  }) => {
    const sheets = await sheetsOf(page);

    // Three of each of the eight Species, their silhouettes, three of `unknown`, the layers and the skies.
    expect(sheets).toHaveLength(53);
    for (const address of sheets) {
      const response = await page.request.get(address);
      // A PNG that does not exist is answered with the page: the status says nothing.
      expect(response.headers()['content-type'], address).toContain('image/png');
    }
  });

  test('E03-REQ-31: one day for the PNG, `no-cache` for the style sheet, the same security headers', async ({
    page,
  }) => {
    test.skip(process.env.E2E_TARGET !== 'preview', 'only the built output applies `_headers`');
    const [png] = await sheetsOf(page);
    const root = (await page.request.get('/')).headers();

    for (const [address, cache] of [
      [png as string, 'public, max-age=86400'],
      ['/sprites/sprites.css', 'no-cache'],
    ] as const) {
      const headers = (await page.request.get(address)).headers();
      expect(headers['cache-control'], address).toBe(cache);
      expect(parseCsp(headers['content-security-policy'] ?? '')).toEqual(
        parseCsp(root['content-security-policy'] ?? ''),
      );
      expect(headers['x-content-type-options']).toBe('nosniff');
      expect(headers['referrer-policy']).toBe('same-origin');
    }
  });
});

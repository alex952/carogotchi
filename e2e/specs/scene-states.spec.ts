/**
 * Story 3.2: how it is, seen without reading. Screens in `apps/api/test/CONTRACTS-3.2.md`; texts in
 * `support/labels.ts`.
 */

import {
  answerNotNew,
  CARE,
  commands,
  failure,
  HATCH,
  home,
  notNew,
  openNaming,
  petName,
  readyButton,
  retry,
  said,
} from '../support/adoption';
import {
  careKey,
  changePet,
  expectMeters,
  type KeyName,
  MIDDLE,
  petButton,
  petImage,
  petRing,
  tokenColour,
} from '../support/care';
import { freshClanAdmin } from '../support/clan';
import { useOwnAddress } from '../support/client';
import {
  addFamily,
  addMembers,
  givePet,
  localSql,
  MINUTES_TO_GROW,
  makeFamilyAdmin,
  type PetSeed,
  reachDailyLimit,
  removeFamily,
  SPECIES,
} from '../support/database';
import {
  backButton,
  button,
  doubleTextSize,
  profile,
  redeemCode,
  tabTo,
  typePin,
  watchConsole,
} from '../support/entry';
import { headingOne, meButton, sidewaysScroll } from '../support/families';
import { addPet, growButton, grownHeading, okayButton, petRow } from '../support/growth-names';
import { LABELS } from '../support/labels';
import { openCard, openMyFamily } from '../support/members';
import { comeBackToTheApp } from '../support/pin-session';
import {
  animationName,
  expectSprite,
  ID,
  layer,
  layers,
  measure,
  NO_SHEET,
  overBadge,
  screen,
  sideFor,
  sprite,
  styleOf,
  timingOf,
  withSpecies,
} from '../support/scene';
import {
  answeredAt,
  answerOf,
  askedAt,
  asSeen,
  expectRoom,
  expectSound,
  expectTook,
  FAMILY,
  holdNews,
  holdOne,
  KID,
  lasted,
  loadedAt,
  type Moment,
  PET,
  PIN,
  placesOfControls,
  plain,
  pngDownloads,
  type RestState,
  type Segment,
  STATES,
  shape,
  TUTOR,
  watchScene,
} from '../support/scene-states';
import { type Browser, expect, type Page, test } from '../support/test';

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
  // Casa says nothing in its first 100 ms, so that a live region announces it. Nobody touches so soon.
  await page.waitForTimeout(150);
}

const give = (seed: PetSeed = {}) => givePet(KID, { name: PET, ...seed });

const atHome = async (page: Page, seed: PetSeed = { stats: MIDDLE }) => {
  give(seed);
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

const STILL = { running: 0, name: 'none', x: '0%' };

/** No sprite or layer of that moment has an animation, and each shows its first frame. */
function expectNothingMoves(moment: Moment) {
  expect(moment.sprite, `sprite of ${shape(moment)}`).toMatchObject(STILL);
  for (const part of moment.layerMotion) {
    expect(part, `layers of ${shape(moment)}`).toMatchObject(STILL);
  }
}

/** Watches, does that, waits for the answer and then for what is played to be over. */
async function play(
  page: Page,
  act: () => Promise<unknown>,
  total: number,
  { texts = [] as string[], ending = '/care' } = {},
): Promise<Segment[]> {
  const seen = await watchScene(page, texts);
  const answered = answerOf(page, ending);
  await act();
  await answered;
  // Long enough to see the end, and anything that should not follow it.
  await page.waitForTimeout(total + 900);
  const segments = await seen();
  expectSound(segments);
  return segments;
}

const tap = (page: Page, key: KeyName) => () => careKey(page, key).click();

test.describe('at rest', () => {
  async function expectRest(page: Page, state: RestState, stage: 'baby' | 'adult') {
    const label = stage === 'baby' ? 'cría' : 'adulto';
    const drawing = sprite(screen(page));
    await expect(petImage(page, state.words, label)).toBeVisible();
    await expectSprite(drawing, ID, stage, state.animation);
    await expect(drawing).not.toContainClass('anim-once');

    const seen = await (await watchScene(page))();
    expectSound(seen);
    expect(seen.map(plain)).toEqual([
      `${stage}:${state.animation} ${state.scene} [${state.layers.join(' ')}]`,
    ]);
    const [now] = seen as [Segment];
    expect(now.sprite).toMatchObject({
      name: 'frames-2',
      duration: state.loop,
      iterations: Infinity,
    });
    state.layers.forEach((name, at) => {
      const loop = { rain: 800, zzz: 1200 }[name];
      if (loop) {
        expect(now.layerMotion[at], name).toMatchObject({ duration: loop, iterations: Infinity });
      }
    });

    const [sky, ground, shadow] = state.colours;
    await expect(screen(page)).toHaveCSS('background-color', await tokenColour(page, sky));
    await expect(screen(page).locator('.pet-screen__ground')).toHaveCSS(
      'background-color',
      await tokenColour(page, ground),
    );
    await expect(screen(page).locator('.pet-shadow')).toHaveCSS(
      'background-color',
      await tokenColour(page, shadow),
    );
    for (const weather of ['rain', 'night']) {
      const found = await screen(page).evaluate(
        (element, name) => element.classList.contains(name),
        `pet-screen--${weather}`,
      );
      expect(found, `pet-screen--${weather}`).toBe(state.weather === weather);
    }
    await expect(screen(page).getByRole('img')).toHaveCount(1);
    await expect(petButton(page, state.words, label)).toBeVisible();
    await expect(petButton(page, state.words, label).locator('[role="img"]')).toHaveCount(1);
  }

  for (const stage of ['baby', 'adult'] as const) {
    for (const [name, state] of Object.entries(STATES)) {
      test(`E03-REQ-33, E03-REQ-34, E03-REQ-35, E03-REQ-36, E03-REQ-37, E03-REQ-54, E03-REQ-55: a ${stage} that is ${name}`, async ({
        page,
      }) => {
        await atHome(page, { ...state.seed, stage });

        await expectRest(page, state, stage);
      });
    }
  }

  test('E03-REQ-38: an egg about to hatch plays `wobble` with its pause under a still `crack`', async ({
    page,
  }) => {
    givePet(KID, { warmth: SPECIES.egg.warmthToHatch });
    await enter(page);
    await expect(layer(page, 'crack')).toBeVisible();

    const drawing = sprite(screen(page));
    await expectSprite(drawing, ID, 'egg', 'wobble');
    expect(await animationName(drawing)).toBe('wobble-pause');
    expect(await timingOf(drawing)).toEqual({ duration: 1800, iterations: Infinity });
    await expect(layers(page)).toHaveCount(1);
    await expect(layer(page, 'crack')).toContainClass('sprite-still');
    expect(await animationName(layer(page, 'crack'))).toBe('none');
    const seen = await (await watchScene(page))();
    expectSound(seen);
    expect(seen.map(shape)).toEqual(['egg:wobble sky-day [crack]']);
    await expect(screen(page).getByRole('button')).toHaveCount(0);
  });

  test('E03-REQ-35, E03-REQ-36: an egg and the nest are under the sky of the day', async ({
    page,
  }) => {
    await enter(page);
    await expect(layer(page, 'nest')).toBeVisible();
    const nest = await (await watchScene(page))();
    expect(nest.map(shape)).toEqual(['egg:wobble:still sky-day [nest]']);
    await expect(layer(page, 'nest')).toContainClass('sprite-still');

    givePet(KID, { warmth: 2 });
    await page.reload();
    await expect(sprite(screen(page))).toBeVisible();

    const egg = await (await watchScene(page))();
    expect(egg.map(shape)).toEqual(['egg:wobble sky-day []']);
    await expect(screen(page)).toHaveCSS('background-color', await tokenColour(page, 'sky'));
  });

  test('E03-REQ-33, E03-REQ-80: a refresh with another state changes the scene at once', async ({
    page,
  }) => {
    await atHome(page);
    const seen = await watchScene(page);

    changePet(KID, "food = 1000, wellbeing = 'sad', sad_since = last_updated_at");
    await comeBackToTheApp(page);
    await expect(petImage(page, 'está triste')).toBeVisible();
    await page.waitForTimeout(500);

    const segments = await seen();
    expectSound(segments);
    expect(segments.map(shape)).toEqual(['baby:idle sky-day []', 'baby:sad sky-rain [rain]']);
    expect(await styleOf(screen(page), 'transition-duration')).toBe('0s');
  });

  test('E03-REQ-33, E03-REQ-38: «Sus Carogotchis» has the first frame of each state, without layers', async ({
    page,
  }) => {
    give({ ...STATES.sick.seed });
    addPet(KID);
    localSql(
      `UPDATE carogotchis SET warmth = ${SPECIES.egg.warmthToHatch} WHERE stage = 'egg' AND ` +
        `member_id IN (SELECT id FROM members WHERE display_name = '${KID}')`,
    );
    await enter(page, TUTOR);
    await openMyFamily(page);
    let card = await openCard(page, KID);

    const still = async (name: string, stage: string, animation: string) => {
      const drawing = sprite(petRow(card, name));
      await expectSprite(drawing, ID, stage, animation);
      await expect(drawing).toContainClass('sprite-x2 sprite-still');
      expect(await animationName(drawing)).toBe('none');
      expect(await styleOf(drawing, 'background-position-x')).toBe('0%');
      await expect(petRow(card, name).locator('.scene, [data-layer]')).toHaveCount(0);
    };
    await still(PET, 'baby', 'ill');
    await still(LABELS.egg, 'egg', 'wobble');

    for (const [seed, animation] of [
      [STATES.sad.seed, 'sad'],
      [STATES['asleep and sick'].seed, 'sleep'],
    ] as const) {
      give(seed);
      await page.goto('/');
      await expect(home(page)).toBeVisible();
      await openMyFamily(page);
      card = await openCard(page, KID);
      await still(PET, 'baby', animation);
    }
  });

  test('E03-REQ-33: a Species without a sheet has the scene of its state too', async ({ page }) => {
    await withSpecies(page, NO_SHEET);
    await atHome(page, STATES.sick.seed);

    await expectSprite(sprite(screen(page)), NO_SHEET, 'baby', 'ill', 'sheet-unknown-baby');
    await expect(layer(page, 'blanket')).toBeVisible();
    await expect(layer(page, 'thermometer')).toBeVisible();
    await expect(page.locator('[data-scene="sky-day"]')).toHaveCount(1);
  });
});

/** An action on a baby: its seed, the scene before, while and after, and what it says. */
interface Action {
  readonly what: string;
  readonly req: string;
  readonly key: KeyName;
  readonly seed: PetSeed;
  readonly before: string;
  readonly after: string;
  readonly said: string;
  /** With motion. Left out when the action plays nothing. */
  readonly played?: {
    readonly shape: string;
    readonly ms: number;
    readonly sprite: { duration: number; iterations: number };
    /** The loop of the action layer, when it has more than one frame. */
    readonly layer?: number;
  };
  /** With less motion: what is seen for 2000 ms. */
  readonly stillShape?: string;
}

const HUNGRY = { stats: { ...MIDDLE, food: 2000 } };
const ACTIONS: Action[] = [
  {
    what: '`feed`',
    req: 'E03-REQ-39',
    key: 'feed',
    seed: HUNGRY,
    before: 'baby:idle sky-day []',
    after: 'baby:idle sky-day []',
    said: LABELS.results.feed,
    played: {
      shape: 'baby:eat sky-day [crumbs]',
      ms: 1600,
      sprite: { duration: 800, iterations: 2 },
      layer: 400,
    },
    stillShape: 'baby:idle sky-day [crumbs]',
  },
  {
    what: '`clean`',
    req: 'E03-REQ-40',
    key: 'clean',
    seed: { stats: { ...MIDDLE, hygiene: 2000 } },
    before: 'baby:idle sky-day []',
    after: 'baby:idle sky-day []',
    said: LABELS.results.clean,
    played: {
      shape: 'baby:happy sky-day [bubbles]',
      ms: 1200,
      sprite: { duration: 600, iterations: 2 },
      layer: 600,
    },
    stillShape: 'baby:idle sky-day [bubbles]',
  },
  {
    what: '`play`',
    req: 'E03-REQ-41',
    key: 'play',
    seed: { stats: { ...MIDDLE, happiness: 2000 } },
    before: 'baby:idle sky-day []',
    after: 'baby:idle sky-day []',
    said: LABELS.results.play,
    played: {
      shape: 'baby:happy sky-day [sparkle]',
      ms: 1200,
      sprite: { duration: 600, iterations: 2 },
      layer: 800,
    },
    stillShape: 'baby:idle sky-day [sparkle]',
  },
  {
    what: '`heal`',
    req: 'E03-REQ-42, E03-REQ-80',
    key: 'heal',
    seed: STATES.sick.seed,
    before: 'baby:ill sky-day [blanket thermometer]',
    after: 'baby:idle sky-day []',
    said: LABELS.healed,
    played: {
      shape: 'baby:happy sky-day [bandage]',
      ms: 1200,
      sprite: { duration: 600, iterations: 2 },
    },
    stillShape: 'baby:idle sky-day [bandage]',
  },
  {
    what: '`heal`, asleep,',
    req: 'E03-REQ-42, E03-REQ-80',
    key: 'heal',
    seed: STATES['asleep and sick'].seed,
    before: 'baby:sleep sky-night [zzz]',
    after: 'baby:sleep sky-night [zzz]',
    said: LABELS.healed,
    played: {
      shape: 'baby:sleep sky-night [bandage]',
      ms: 1200,
      sprite: { duration: 1600, iterations: Infinity },
    },
    stillShape: 'baby:sleep sky-night [bandage]',
  },
  {
    what: '`sleep`',
    req: 'E03-REQ-44',
    key: 'sleep',
    seed: { stats: MIDDLE },
    before: 'baby:idle sky-day []',
    after: 'baby:sleep sky-night [zzz]',
    said: LABELS.results.sleep,
  },
  {
    what: '`wake`',
    req: 'E03-REQ-44',
    key: 'wake',
    seed: STATES.asleep.seed,
    before: 'baby:sleep sky-night [zzz]',
    after: 'baby:idle sky-day []',
    said: LABELS.results.wake,
  },
];

test.describe('each action with motion', () => {
  for (const action of ACTIONS) {
    const { played } = action;
    test(`${action.req}, E03-REQ-45, E03-REQ-46: ${action.what} plays ${
      played ? `for ${played.ms} ms` : 'nothing'
    }`, async ({ page }) => {
      await atHome(page, action.seed);
      const said = [action.said];

      const segments = await play(page, tap(page, action.key), played?.ms ?? 0, { texts: said });

      const wanted = played
        ? [action.before, played.shape, action.after]
        : [action.before, action.after];
      expect(segments.map(shape)).toEqual(wanted);
      // With motion only «¡Ya está bien!» is said, from the first frame (D-E03-16).
      const speaks = action.said === LABELS.healed;
      for (const segment of segments.slice(1)) {
        expect(segment.said, shape(segment)).toEqual(speaks ? said : []);
      }
      if (!played) return;

      const [before, during, after] = segments as [Segment, Segment, Segment];
      expect(during.sprite).toMatchObject(played.sprite);
      expect(during.sprite.name).not.toBe('none');
      const added = during.layerMotion.at(-1);
      if (played.layer) {
        expect(added?.name, 'the action layer moves').not.toBe('none');
        expect(added?.duration).toBe(played.layer);
      }
      expectTook(lasted(segments, 1), played.ms, action.what);
      const answered = await answeredAt(page, '/care');
      expectTook(during.at - answered, 0, 'the wait after the answer');
      expect(after.at - answered, 'over in 2 s').toBeLessThanOrEqual(2500);
      // A new sprite and a new action layer; the rest is not replaced.
      expect(during.ids.sprite).not.toBe(before.ids.sprite);
      expect(before.ids.layers).not.toContain(during.ids.layers.at(-1));
      expect(during.ids.image).toBe(before.ids.image);
      expect(during.ids.scene).toBe(before.ids.scene);
      expect(during.ids.button).toBe(before.ids.button);
    });
  }

  test('E03-REQ-43: `warm` plays `wobble` once, without its pause, for 800 ms', async ({
    page,
  }) => {
    givePet(KID, { warmth: 1 });
    await enter(page);
    await expect(sprite(screen(page))).toBeVisible();

    const segments = await play(page, () => button(page, LABELS.warmth).click(), 800, {
      texts: [LABELS.results.warm],
    });

    expect(segments.map(shape)).toEqual(Array(3).fill('egg:wobble sky-day []'));
    const [, during, after] = segments as [Segment, Segment, Segment];
    expect(during.sprite).toMatchObject({ name: 'frames-4', duration: 800, iterations: 1 });
    expect(after.sprite).toMatchObject({ name: 'wobble-pause', iterations: Infinity });
    expectTook(lasted(segments, 1), 800, '`warm`');
    expect(segments.flatMap((segment) => segment.said)).toEqual([]);
  });

  for (const [what, seed, after] of [
    ['was sad and is well eats under the day', STATES.sad.seed, 'baby:idle sky-day []'],
    [
      'is still sad eats under the rain',
      { stats: { ...MIDDLE, food: 1000, hygiene: 1000 }, wellbeing: 'sad' },
      'baby:sad sky-rain [rain]',
    ],
  ] as const) {
    test(`E03-REQ-80: one that ${what}`, async ({ page }) => {
      await atHome(page, seed);

      const segments = await play(page, tap(page, 'feed'), 1600);

      const eating = after.includes('rain')
        ? 'baby:eat sky-rain [rain crumbs]'
        : 'baby:eat sky-day [crumbs]';
      expect(segments.map(shape)).toEqual(['baby:sad sky-rain [rain]', eating, after]);
      if (!after.includes('rain')) return;
      const rain = segments.map(({ ids }) => ids.layers[0]);
      expect(new Set(rain).size, 'the layer of the state is not replaced').toBe(1);
    });
  }

  test('E03-REQ-39: an adult plays with the same times', async ({ page }) => {
    await atHome(page, { ...HUNGRY, stage: 'adult' });

    const segments = await play(page, tap(page, 'feed'), 1600);

    expect(segments.map(shape)).toEqual([
      'adult:idle sky-day []',
      'adult:eat sky-day [crumbs]',
      'adult:idle sky-day []',
    ]);
    expectTook(lasted(segments, 1), 1600);
  });

  test('E03-REQ-50: if the system asks for less motion in the middle, all stops and the time goes on', async ({
    page,
  }) => {
    await atHome(page, HUNGRY);
    const seen = await watchScene(page);

    await careKey(page, 'feed').click();
    await expect(layer(page, 'crumbs')).toBeVisible();
    await page.emulateMedia({ reducedMotion: 'reduce' });

    for (const part of [sprite(screen(page)), layer(page, 'crumbs')]) {
      expect(await part.evaluate((element) => element.getAnimations().length)).toBe(0);
    }
    await expect(layer(page, 'crumbs')).toHaveCount(0);
    expectTook(lasted(await seen(), 1), 1600);
  });
});

test.describe('less motion', () => {
  for (const [how, set] of WAYS) {
    test(`E03-REQ-50: with ${how}, each state is the first frame of its row`, async ({ page }) => {
      await set(page);
      give(STATES.well.seed);
      await enter(page);

      for (const [name, state] of Object.entries(STATES)) {
        give(state.seed);
        await page.reload();
        await expect(petImage(page, state.words), name).toBeVisible();
        const seen = await (await watchScene(page))();
        expectSound(seen);
        expect(seen.map(plain), name).toEqual([
          `baby:${state.animation} ${state.scene} [${state.layers.join(' ')}]`,
        ]);
        expectNothingMoves(seen[0] as Segment);
      }
    });

    for (const action of ACTIONS) {
      test(`E03-REQ-51, E03-REQ-82: with ${how}, ${action.what} is still and says «${action.said}»`, async ({
        page,
      }) => {
        await set(page);
        await atHome(page, action.seed);
        const { stillShape } = action;

        const segments = await play(page, tap(page, action.key), stillShape ? 2000 : 0, {
          texts: [action.said],
        });

        expect(segments.map(plain)).toEqual(
          stillShape ? [action.before, stillShape, action.after] : [action.before, action.after],
        );
        segments.forEach(expectNothingMoves);
        // With the first frame, and it does not go with the layer.
        for (const segment of segments.slice(1)) {
          expect(segment.said, shape(segment)).toEqual([action.said]);
        }
        await expect(said(page, action.said)).toBeVisible();
        if (stillShape) expectTook(lasted(segments, 1), 2000, action.what);
      });
    }

    test(`E03-REQ-43, E03-REQ-82: with ${how}, \`warm\` plays nothing and says «Más calentito»`, async ({
      page,
    }) => {
      await set(page);
      givePet(KID, { warmth: 1 });
      await enter(page);
      await expect(sprite(screen(page))).toBeVisible();

      const segments = await play(page, () => button(page, LABELS.warmth).click(), 800, {
        texts: [LABELS.results.warm],
      });

      expect(segments.map(plain)).toEqual(['egg:wobble sky-day []']);
      segments.forEach(expectNothingMoves);
      await expect(said(page, LABELS.results.warm)).toBeVisible();
      await expect(page.getByRole('meter', { name: LABELS.warmth })).toHaveAttribute(
        'aria-valuenow',
        '2',
      );
    });

    test(`E03-REQ-49, E03-REQ-50: with ${how}, a touch only clears the message`, async ({
      page,
    }) => {
      await set(page);
      await atHome(page);
      await careKey(page, 'heal').click({ force: true });
      await expect(said(page, LABELS.isHealthy)).toBeVisible();
      const seen = await watchScene(page);

      await petButton(page, 'está bien').click();
      await page.waitForTimeout(1000);

      expect((await seen()).map(plain)).toEqual(['baby:idle sky-day []']);
      await expect(page.getByText(LABELS.isHealthy)).toHaveCount(0);
    });
  }
});

test.describe('only after the right answer', () => {
  const FED = ['baby:idle sky-day []', 'baby:eat sky-day [crumbs]', 'baby:idle sky-day []'];
  const AT_REST = ['baby:idle sky-day []'];

  test('E03-REQ-45: a slow answer plays nothing, changes no meter and keeps the key sunken', {
    tag: '@desktop',
  }, async ({ page }) => {
    await atHome(page, HUNGRY);
    const key = careKey(page, 'feed');
    const rest = await key.boundingBox();
    const held = await holdOne(page, CARE, { server: true });
    const seen = await watchScene(page, [LABELS.results.feed]);

    await key.click();
    await held.reached;
    await page.waitForTimeout(1500);

    expect((await seen()).map(shape)).toEqual(AT_REST);
    await expectMeters(page, { food: 2 });
    await expect.poll(async () => (await key.boundingBox())?.y).toBeCloseTo((rest?.y ?? 0) + 4, 0);

    held.release();
    await page.waitForTimeout(2500);
    const segments = await seen();
    expect(segments.map(shape)).toEqual(FED);
    expectTook(lasted(segments, 1), 1600);
    await expectMeters(page, { food: 4 });
  });

  for (const [how, change, after, words] of [
    ['`state_changed` of a full one', 'food = 7200', AT_REST, LABELS.notHungry],
    [
      '`state_changed` of one that fell asleep',
      'asleep = 1',
      ['baby:idle sky-day []', 'baby:sleep sky-night [zzz]'],
      LABELS.isAsleep,
    ],
  ] as const) {
    test(`E03-REQ-45: a refused command, ${how}, plays nothing`, async ({ page }) => {
      await atHome(page, HUNGRY);
      const seen = await watchScene(page);
      changePet(KID, change);

      await careKey(page, 'feed').click();
      await expect(said(page, words)).toBeVisible();
      await page.waitForTimeout(1500);

      expect((await seen()).map(shape)).toEqual(after);
    });
  }

  test('E03-REQ-45: the daily limit plays nothing', async ({ page }) => {
    await atHome(page, HUNGRY);
    reachDailyLimit(KID);
    const seen = await watchScene(page);

    await careKey(page, 'feed').click();
    await expect(said(page, LABELS.dailyLimit)).toBeVisible();
    await page.waitForTimeout(1500);

    expect((await seen()).map(shape)).toEqual(AT_REST);
  });

  for (const [how, answer] of [
    ['no connection', null],
    ['a failure of the server', failure(500, 'internal')],
  ] as const) {
    test(`E03-REQ-45: ${how} plays nothing, and «Reintentar» does play`, async ({ page }) => {
      await atHome(page, HUNGRY);
      const sent = commands(page);
      await page.route(`**${CARE}`, (route) => (answer ? route.fulfill(answer) : route.abort()), {
        times: 1,
      });
      const seen = await watchScene(page);

      await careKey(page, 'feed').click();
      await expect(said(page, LABELS.actionFailed)).toBeVisible();
      await page.waitForTimeout(1500);
      expect((await seen()).map(shape)).toEqual(AT_REST);

      await retry(page).click();
      await expect(layer(page, 'crumbs')).toBeVisible();
      await expect(layer(page, 'crumbs')).toHaveCount(0);
      expect((await seen()).map(shape)).toEqual(FED);
      expect(sent[1]).toEqual(sent[0]);
    });
  }

  test('E03-REQ-45: an answer after 10 s plays nothing, and «Reintentar» does', async ({
    page,
  }) => {
    await atHome(page, HUNGRY);
    const sent = commands(page);
    const held = await holdOne(page, CARE, { server: true });
    const seen = await watchScene(page);

    await careKey(page, 'feed').click();
    await expect(said(page, LABELS.actionFailed)).toBeVisible({ timeout: 15_000 });
    held.release();
    await page.waitForTimeout(2000);
    expect((await seen()).map(shape)).toEqual(AT_REST);

    await retry(page).click();
    await expect(layer(page, 'crumbs')).toBeVisible();
    await expect(layer(page, 'crumbs')).toHaveCount(0);
    expect((await seen()).map(shape)).toEqual(FED);
    expect(sent[1]).toEqual(sent[0]);
  });

  test('E03-REQ-45, E03-REQ-80: an answer older than what is known is played over the newest view', async ({
    page,
  }) => {
    await atHome(page, HUNGRY);
    const held = await holdOne(page, CARE, { server: true });
    const seen = await watchScene(page);
    await careKey(page, 'feed').click();
    await held.reached;
    changePet(KID, "hygiene = 1000, wellbeing = 'sad', sad_since = last_updated_at");
    await comeBackToTheApp(page);
    await expect(petImage(page, 'está triste')).toBeVisible();

    held.release();
    await expect(layer(page, 'crumbs')).toBeVisible();
    await expect(layer(page, 'crumbs')).toHaveCount(0);

    expect((await seen()).map(shape)).toEqual([
      'baby:idle sky-day []',
      'baby:sad sky-rain [rain]',
      'baby:eat sky-rain [rain crumbs]',
      'baby:sad sky-rain [rain]',
    ]);
  });

  test('E03-REQ-45, E03-REQ-46: an answer after leaving Casa plays nothing, there or later', async ({
    page,
  }) => {
    await atHome(page, HUNGRY);
    const held = await holdOne(page, CARE, { server: true });
    const seen = await watchScene(page);
    await careKey(page, 'feed').click();
    await held.reached;
    await meButton(page).click();
    await expect(headingOne(page, LABELS.me)).toBeVisible();

    held.release();
    await page.waitForTimeout(500);
    await page.goBack();
    await expect(home(page)).toBeVisible();
    await page.waitForTimeout(2000);

    const casa = (await seen()).filter((segment) => segment.stage);
    expect([...new Set(casa.map(shape))]).toEqual(AT_REST);
  });

  test('E03-REQ-46: «Yo» works while it plays, and coming back shows the state', async ({
    page,
  }) => {
    await atHome(page, HUNGRY);
    await careKey(page, 'feed').click();
    await expect(layer(page, 'crumbs')).toBeVisible();

    await meButton(page).click();
    await expect(headingOne(page, LABELS.me)).toBeVisible({ timeout: 1000 });
    const seen = await watchScene(page);
    await page.goBack();
    await expect(home(page)).toBeVisible();
    await page.waitForTimeout(2000);

    const back = (await seen()).filter((segment) => segment.stage);
    expect(back.map(shape)).toEqual(AT_REST);
  });

  test('E03-REQ-45: a session closed in the middle leaves nothing over the PIN, and coming back plays nothing', async ({
    page,
  }) => {
    await atHome(page, HUNGRY);
    // From here on: the first visit asks who it is before there is a session.
    const watched = watchConsole(page);
    const held = await holdOne(page, CARE, { server: true });
    const seen = await watchScene(page);
    await careKey(page, 'feed').click();
    await held.reached;
    localSql(
      'DELETE FROM sessions WHERE member_id IN ' +
        `(SELECT id FROM members WHERE display_name = '${KID}')`,
    );

    watched.expect401('/api/me', '/api/carogotchis', '/api/items', '/api/profiles');
    const news = await holdNews(page);
    held.release();
    await expect(layer(page, 'crumbs')).toBeVisible();
    news.release();

    await expect(screen(page)).toHaveCount(0);
    await page.waitForTimeout(2000);
    await expect(screen(page)).toHaveCount(0);
    await expect(page.locator('[data-layer]')).toHaveCount(0);
    const before = (await seen()).length;
    const who = profile(page, KID);
    if (await who.isVisible()) await who.click();
    await typePin(page, PIN);
    await expect(home(page)).toBeVisible();
    await page.waitForTimeout(2000);

    const again = (await seen()).slice(before).filter((segment) => segment.stage);
    expect(again.map(shape)).toEqual(AT_REST);
    expect(watched.errors).toEqual([]);
  });

  /** The cookies of the other profile, as when it enters in another tab of this browser. */
  async function cookiesOfTheOther(browser: Browser, baseURL: string) {
    const elsewhere = await browser.newContext({ baseURL });
    await useOwnAddress(elsewhere, baseURL);
    await enter(await elsewhere.newPage(), TUTOR);
    const cookies = await elsewhere.cookies();
    await elsewhere.close();
    return cookies;
  }

  for (const [who, isOver] of [
    ['that is over', true],
    ['of another profile', false],
  ] as const) {
    test(`E03-REQ-45, INV-10: a session ${who}, told only by the list, takes Casa away at once`, async ({
      page,
      browser,
      baseURL,
    }) => {
      const cookies = isOver ? [] : await cookiesOfTheOther(browser, baseURL as string);
      await atHome(page, HUNGRY);
      const held = await holdOne(page, CARE, { server: true });
      const seen = await watchScene(page);
      await careKey(page, 'feed').click();
      await held.reached;

      if (isOver) await page.context().clearCookies();
      else await page.context().addCookies(cookies);
      const news = await holdNews(page, { me: false });
      held.release();
      await expect(layer(page, 'crumbs')).toBeVisible();
      news.release();

      await expect(screen(page)).toHaveCount(0);
      await page.waitForTimeout(2000);
      await expect(screen(page)).toHaveCount(0);
      const segments = await seen();
      expect(segments.map((segment) => segment.stage && shape(segment))).toEqual([
        ...FED.slice(0, 2),
        undefined,
        ...segments.slice(3).map(() => undefined),
      ]);
      expect(lasted(segments, 1), 'control: before the end').toBeLessThan(1600);
    });
  }

  test('E03-REQ-45, INV-10: a session of another profile in the middle takes Casa away, and nothing goes on', async ({
    page,
    browser,
    baseURL,
  }) => {
    const cookies = await cookiesOfTheOther(browser, baseURL as string);
    await atHome(page, HUNGRY);
    const held = await holdOne(page, CARE, { server: true });
    const seen = await watchScene(page);
    await careKey(page, 'feed').click();
    await held.reached;

    // As when the other one enters in another tab.
    await page.context().addCookies(cookies);
    const news = await holdNews(page);
    held.release();
    await expect(layer(page, 'crumbs')).toBeVisible();
    news.release();

    await expect(layer(page, 'nest')).toBeVisible();
    await page.waitForTimeout(2000);
    const segments = (await seen()).filter((segment) => segment.stage);
    expect(segments.map(shape)).toEqual([...FED.slice(0, 2), 'egg:wobble:still sky-day [nest]']);
    const [, eating, nest] = segments as [Segment, Segment, Segment];
    expect(nest.at - eating.at, 'control: before the end').toBeLessThan(1600);
    await expect(page.getByText(PET)).toHaveCount(0);
  });
});

test.describe('another device in the middle of what is played', () => {
  /** Cares, and reads the change of the other device while that is played. */
  async function caringWhile(page: Page, key: 'feed' | 'heal', added: string, change: string) {
    const held = await holdOne(page, CARE, { server: true });
    const seen = await watchScene(page);
    await careKey(page, key).click();
    await held.reached;
    changePet(KID, change);
    const news = await holdNews(page);
    held.release();
    await expect(layer(page, added)).toBeVisible();
    news.release();
    await expect(layer(page, added)).toHaveCount(0);
    await page.waitForTimeout(500);
    const segments = await seen();
    expectSound(segments);
    return segments;
  }

  test('E03-REQ-80: another state changes the background and the layers at once, and the time goes on', async ({
    page,
  }) => {
    await atHome(page, HUNGRY);

    const segments = await caringWhile(
      page,
      'feed',
      'crumbs',
      "hygiene = 1000, wellbeing = 'sad', sad_since = last_updated_at",
    );

    expect(segments.map(shape)).toEqual([
      'baby:idle sky-day []',
      'baby:eat sky-day [crumbs]',
      'baby:eat sky-rain [rain crumbs]',
      'baby:sad sky-rain [rain]',
    ]);
    const [, first, second, rest] = segments as [Segment, Segment, Segment, Segment];
    expect(second.ids.sprite, 'the animation goes on').toBe(first.ids.sprite);
    expect(second.ids.layers.at(-1)).toBe(first.ids.layers.at(-1));
    expectTook(rest.at - first.at, 1600, 'all of it');
  });

  test('E03-REQ-42, E03-REQ-80: if it is asleep there, the animation is `sleep` (D-E03-21)', async ({
    page,
  }) => {
    await atHome(page, HUNGRY);

    const segments = await caringWhile(page, 'feed', 'crumbs', 'asleep = 1');

    expect(segments.map(shape)).toEqual([
      'baby:idle sky-day []',
      'baby:eat sky-day [crumbs]',
      'baby:sleep sky-night [zzz crumbs]',
      'baby:sleep sky-night [zzz]',
    ]);
    const [, first, , rest] = segments as [Segment, Segment, Segment, Segment];
    expectTook(rest.at - first.at, 1600, 'all of it');
  });

  test('E03-REQ-42: healed and asleep there, `bandage` has the place of `zzz` until it ends', async ({
    page,
  }) => {
    await atHome(page, STATES.sick.seed);

    const segments = await caringWhile(page, 'heal', 'bandage', 'asleep = 1');

    expect(segments.map(shape)).toEqual([
      'baby:ill sky-day [blanket thermometer]',
      'baby:happy sky-day [bandage]',
      'baby:sleep sky-night [bandage]',
      'baby:sleep sky-night [zzz]',
    ]);
    const [, first, , rest] = segments as [Segment, Segment, Segment, Segment];
    expectTook(rest.at - first.at, 1200, 'all of it');
  });

  test('E03-REQ-43, E03-REQ-80: an egg born there while it is warmed shows the baby, without the action', async ({
    page,
  }) => {
    givePet(KID, { warmth: 1 });
    await enter(page);
    await expect(sprite(screen(page))).toBeVisible();
    const held = await holdOne(page, CARE, { server: true });
    const seen = await watchScene(page);
    await button(page, LABELS.warmth).click();
    await held.reached;
    changePet(KID, `stage = 'baby', name = '${PET}', hatched_at = last_updated_at`);
    const news = await holdNews(page);
    held.release();
    await expect(sprite(screen(page))).toContainClass('anim-once');

    news.release();
    await expect(petImage(page, 'está bien')).toBeVisible();
    await page.waitForTimeout(1300);

    const segments = await seen();
    expectSound(segments);
    expect(segments.map(shape)).toEqual([
      'egg:wobble sky-day []',
      'egg:wobble sky-day []',
      'baby:idle sky-day []',
    ]);
    expect(segments.at(-1)?.sprite.iterations).toBe(Infinity);
  });
});

test.describe('a second action and touches during an action', () => {
  const ADDS = { feed: 'crumbs', clean: 'bubbles', heal: 'bandage' } as const;
  /** The first answer from now on is that of the first command. */
  const secondAnswer = (page: Page) => {
    let answers = 0;
    return page.waitForResponse(
      (response) => new URL(response.url()).pathname.endsWith('/care') && ++answers === 2,
    );
  };
  /** The page itself touches the second key, so that a slow test does not miss the first playing. */
  const twice = async (page: Page, first: keyof typeof ADDS, second: KeyName, total: number) => {
    const held = await holdOne(page, CARE, { server: true });
    const seen = await watchScene(page);
    await careKey(page, first).click();
    await held.reached;
    await careKey(page, second).evaluate((key: HTMLElement, name) => {
      const observer = new MutationObserver(() => {
        if (!document.querySelector(`.pet-screen [data-layer="${name}"]`)) return;
        observer.disconnect();
        // No key does anything until the first command is over, just after its layer appears.
        setTimeout(() => key.click(), 100);
      });
      observer.observe(document.body, { subtree: true, childList: true });
    }, ADDS[first]);
    const answered = secondAnswer(page);
    held.release();
    await answered;
    await page.waitForTimeout(total + 900);
    const segments = await seen();
    expectSound(segments);
    return segments;
  };

  for (const [what, first, second, seed, one, other] of [
    [
      'a second care takes the place of what is played',
      'feed',
      'clean',
      { stats: { ...MIDDLE, food: 2000, hygiene: 2000 } },
      'baby:eat sky-day [crumbs]',
      'baby:happy sky-day [bubbles]',
    ],
    [
      'two `happy` in a row start again',
      'clean',
      'play',
      { stats: { ...MIDDLE, hygiene: 2000, happiness: 2000 } },
      'baby:happy sky-day [bubbles]',
      'baby:happy sky-day [sparkle]',
    ],
    [
      'the same care twice starts again',
      'feed',
      'feed',
      HUNGRY,
      'baby:eat sky-day [crumbs]',
      'baby:eat sky-day [crumbs]',
    ],
  ] as const) {
    test(`E03-REQ-81: ${what}`, async ({ page }) => {
      await atHome(page, seed);

      const segments = await twice(page, first, second, 1600);

      expect(segments.map(shape)).toEqual([
        'baby:idle sky-day []',
        one,
        other,
        'baby:idle sky-day []',
      ]);
      const [rest, a, b] = segments as [Segment, Segment, Segment];
      expect(b.ids.sprite).not.toBe(a.ids.sprite);
      expect(b.ids.layers[0]).not.toBe(a.ids.layers[0]);
      expect([b.ids.button, b.ids.image, b.ids.scene]).toEqual([
        rest.ids.button,
        rest.ids.image,
        rest.ids.scene,
      ]);
      expectTook(lasted(segments, 2), second === 'feed' ? 1600 : 1200, 'the second one');
    });
  }

  test('E03-REQ-44, E03-REQ-81: «Dormir» ends what is played, and so does «Arriba»', async ({
    page,
  }) => {
    await atHome(page, HUNGRY);

    const slept = await twice(page, 'feed', 'sleep', 1600);

    expect(slept.map(shape)).toEqual([
      'baby:idle sky-day []',
      'baby:eat sky-day [crumbs]',
      'baby:sleep sky-night [zzz]',
    ]);

    give(STATES['asleep and sick'].seed);
    await page.reload();
    await expect(petImage(page, 'está dormido')).toBeVisible();
    const woken = await twice(page, 'heal', 'wake', 1200);
    expect(woken.map(shape)).toEqual([
      'baby:sleep sky-night [zzz]',
      'baby:sleep sky-night [bandage]',
      'baby:idle sky-day []',
    ]);
  });

  test('E03-REQ-45, E03-REQ-81: a key that waits, and then fails, lets what is played go on', async ({
    page,
  }) => {
    await atHome(page, { stats: { ...MIDDLE, food: 2000, hygiene: 2000 } });
    const seen = await watchScene(page);
    await careKey(page, 'feed').click();
    await expect(layer(page, 'crumbs')).toBeVisible();
    await page.route(`**${CARE}`, (route) => route.abort(), { times: 1 });

    await careKey(page, 'clean').click();
    await expect(said(page, LABELS.actionFailed)).toBeVisible();
    await expect(layer(page, 'crumbs')).toHaveCount(0);
    await page.waitForTimeout(800);

    const segments = await seen();
    expect(segments.map(shape)).toEqual([
      'baby:idle sky-day []',
      'baby:eat sky-day [crumbs]',
      'baby:idle sky-day []',
    ]);
    expectTook(lasted(segments, 1), 1600);
  });

  test('E03-REQ-49: a touch during a care does nothing and clears nothing (D-E03-13)', async ({
    page,
  }) => {
    await atHome(page, STATES.sick.seed);
    const seen = await watchScene(page);
    const sent = commands(page);
    await careKey(page, 'heal').click();
    await expect(layer(page, 'bandage')).toBeVisible();

    await petButton(page, 'está bien').click();
    await expect(said(page, LABELS.healed)).toBeVisible();
    await expect(layer(page, 'bandage')).toHaveCount(0);
    await page.waitForTimeout(800);

    expect((await seen()).map(shape)).toEqual([
      'baby:ill sky-day [blanket thermometer]',
      'baby:happy sky-day [bandage]',
      'baby:idle sky-day []',
    ]);
    expect(sent).toHaveLength(1);
    // Afterwards it answers again, and clears the message.
    await petButton(page, 'está bien').click();
    await expect(sprite(screen(page))).toHaveAttribute('data-animation', 'happy');
    await expect(page.getByText(LABELS.healed)).toHaveCount(0);
  });

  test('E03-REQ-49: a second touch does not start the first again (D-E03-18)', async ({ page }) => {
    await atHome(page);
    const seen = await watchScene(page);

    // Both from the page: the second has to come before the 600 ms of the first are over.
    const during = await petButton(page, 'está bien').evaluate(async (pet: HTMLElement) => {
      pet.click();
      await new Promise((resolve) => setTimeout(resolve, 200));
      const sprite = pet.querySelector<HTMLElement>('[data-testid="pet-sprite"]');
      const animation = sprite?.dataset.animation;
      pet.click();
      return animation;
    });
    expect(during, 'control: the second touch comes during the first').toBe('happy');
    await page.waitForTimeout(1500);

    const segments = await seen();
    expect(segments.map(shape)).toEqual([
      'baby:idle sky-day []',
      'baby:happy sky-day []',
      'baby:idle sky-day []',
    ]);
    expectTook(lasted(segments, 1), 600);
  });

  test('E03-REQ-81: a care takes the place of a touch', async ({ page }) => {
    await atHome(page, HUNGRY);
    const held = await holdOne(page, CARE, { server: true });
    const seen = await watchScene(page);
    await careKey(page, 'feed').click();
    await held.reached;

    // While a key waits for its answer, a touch does play.
    await petButton(page, 'está bien').click();
    await expect(sprite(screen(page))).toHaveAttribute('data-animation', 'happy');
    held.release();
    await expect(layer(page, 'crumbs')).toBeVisible();
    await expect(layer(page, 'crumbs')).toHaveCount(0);
    await page.waitForTimeout(800);

    const segments = await seen();
    expect(segments.map(shape)).toEqual([
      'baby:idle sky-day []',
      'baby:happy sky-day []',
      'baby:eat sky-day [crumbs]',
      'baby:idle sky-day []',
    ]);
    expectTook(lasted(segments, 2), 1600);
  });
});

test.describe('touching', () => {
  for (const stage of ['baby', 'adult'] as const) {
    test(`E03-REQ-49: a well ${stage} plays \`happy\` once for 600 ms and calls nobody`, async ({
      page,
    }) => {
      await atHome(page, { stats: MIDDLE, stage });
      const label = stage === 'baby' ? 'cría' : 'adulto';
      await careKey(page, 'heal').click({ force: true });
      await expect(said(page, LABELS.isHealthy)).toBeVisible();
      // What Casa reads by itself when it opens has already gone out.
      await page.waitForTimeout(300);
      const requests: string[] = [];
      page.on('request', (request) => requests.push(new URL(request.url()).pathname));
      const seen = await watchScene(page);

      await petButton(page, 'está bien', label).click();
      await page.waitForTimeout(1500);

      const segments = await seen();
      expectSound(segments);
      expect(segments.map(shape)).toEqual([
        `${stage}:idle sky-day []`,
        `${stage}:happy sky-day []`,
        `${stage}:idle sky-day []`,
      ]);
      expect(segments[1]?.sprite).toMatchObject({ duration: 600, iterations: 1 });
      expectTook(lasted(segments, 1), 600, 'the touch');
      await expect(page.getByText(LABELS.isHealthy)).toHaveCount(0);
      expect(requests.filter((path) => path.startsWith('/api/'))).toEqual([]);
    });
  }

  for (const [name, state] of Object.entries(STATES).filter(([name]) => name !== 'well')) {
    test(`E03-REQ-49: a touch on one that is ${name} does nothing`, async ({ page }) => {
      await atHome(page, state.seed);
      const sent = commands(page);
      const seen = await watchScene(page);

      await petButton(page, state.words).click();
      await page.waitForTimeout(1000);

      expect((await seen()).map(shape)).toEqual([
        `baby:${state.animation} ${state.scene} [${state.layers.join(' ')}]`,
      ]);
      expect(sent).toEqual([]);
    });
  }

  for (const press of ['Enter', 'Space']) {
    test(`E03-REQ-49, E03-REQ-54: with ${press} it is the same, and the focus stays`, {
      tag: '@desktop',
    }, async ({ page }) => {
      await atHome(page);
      await tabTo(page, petButton(page, 'está bien'));
      const seen = await watchScene(page);

      await page.keyboard.press(press);
      await page.waitForTimeout(1500);

      const segments = await seen();
      expect(segments.map(shape)).toEqual([
        'baby:idle sky-day []',
        'baby:happy sky-day []',
        'baby:idle sky-day []',
      ]);
      expect(segments.map((segment) => segment.focused)).toEqual([true, true, true]);
      await expect(petButton(page, 'está bien')).toBeFocused();
    });
  }
});

test.describe('hatching', () => {
  const naming = async (page: Page) => {
    givePet(KID, { warmth: SPECIES.egg.warmthToHatch });
    await enter(page);
    await openNaming(page);
    await expect(sprite(screen(page))).toBeVisible();
  };
  const CRACKED = 'egg:wobble:still sky-day [crack]';

  test('E03-REQ-45, E03-REQ-47: the crack before the answer, `hatch` for 1200 ms and then Casa', async ({
    page,
  }) => {
    await naming(page);
    const held = await holdOne(page, HATCH, { server: true, change: notNew });
    const keys = [LABELS.ready, LABELS.back];
    const seen = await watchScene(page, [LABELS.hello(PET)], keys);
    await petName(page).fill(PET);
    await readyButton(page).click();
    await held.reached;
    await page.waitForTimeout(1000);
    expect((await seen()).map(shape)).toEqual([CRACKED]);

    held.release();
    await expect(home(page)).toBeVisible();
    await page.waitForTimeout(800);

    const segments = await seen();
    expectSound(segments);
    expect(segments.map(shape)).toEqual([CRACKED, 'egg:hatch sky-day []', 'baby:idle sky-day []']);
    const [, hatching, born] = segments as [Segment, Segment, Segment];
    expect(hatching.sprite).toMatchObject({ name: 'frames-4', duration: 1200, iterations: 1 });
    expect(hatching.names).toEqual([LABELS.egg]);
    expect([...hatching.off].sort()).toEqual([...keys].sort());
    expect(hatching.heading).toBe(LABELS.nameIt);
    expect(born.heading).toBe(LABELS.home);
    expect(born.names[0]).toBe(LABELS.babyAlt(PET));
    expect(hatching.said).toEqual([]);
    // Not with the first frame: what Casa opens with waits 100 ms, so that it is announced.
    await expect(said(page, LABELS.hello(PET))).toBeVisible();
    expectTook(lasted(segments, 1), 1200, '`hatch`');
    expectTook(hatching.at - (await answeredAt(page, '/hatch')), 0, 'the wait after the answer');
  });

  for (const [how, set] of WAYS) {
    test(`E03-REQ-52: with ${how}, the cracked egg and the baby are two still images of 1000 ms`, async ({
      page,
    }) => {
      await set(page);
      await naming(page);
      await answerNotNew(page);
      const seen = await watchScene(page);
      await petName(page).fill(PET);
      await readyButton(page).click();
      await expect(home(page)).toBeVisible();
      await page.waitForTimeout(500);

      const segments = await seen();
      expectSound(segments);
      const images = asSeen(segments);
      expect(images.map((image) => `${image.heading}: ${plain(image)}`)).toEqual([
        `${LABELS.nameIt}: egg:wobble sky-day [crack]`,
        `${LABELS.nameIt}: baby:idle sky-day []`,
        `${LABELS.home}: baby:idle sky-day []`,
      ]);
      const [before, after, casa] = images as [Segment, Segment, Segment];
      segments.forEach(expectNothingMoves);
      expect([before.still, after.still]).toEqual([true, true]);
      expect(before.names.at(-1)).toBe(LABELS.egg);
      const answered = await answeredAt(page, '/hatch');
      expectTook(after.at - answered, 1000, 'the egg');
      expectTook(casa.at - after.at, 1000, 'the baby');
    });
  }

  test('E03-REQ-45: a hatching that fails changes nothing', async ({ page }) => {
    await naming(page);
    await page.route(`**${HATCH}`, (route) => route.abort(), { times: 1 });
    const seen = await watchScene(page);
    await petName(page).fill(PET);

    await readyButton(page).click();
    await expect(said(page, LABELS.actionFailed)).toBeVisible();
    await page.waitForTimeout(1500);

    expect((await seen()).map(shape)).toEqual([CRACKED]);
    await expect(backButton(page)).toBeVisible();
  });
});

test.describe('growing', () => {
  const READY = { name: PET, growthMinutes: MINUTES_TO_GROW };
  const GROWING = [
    ['well', STATES.well],
    ['asleep', STATES.asleep],
    ['sick', STATES.sick],
    ['sad', STATES.sad],
  ] as const;

  for (const [name, state] of GROWING) {
    const layered = (...more: string[]) => `[${[...state.layers, ...more].join(' ')}]`;

    test(`E03-REQ-45, E03-REQ-48: ${name}, the still baby, the sparkle, the still adult and its state`, async ({
      page,
    }) => {
      await atHome(page, { ...state.seed, ...READY });
      const seen = await watchScene(page);

      await growButton(page).click();
      await expect(grownHeading(page)).toBeVisible({ timeout: 2000 });
      await expect(okayButton(page)).toBeVisible({ timeout: 500 });
      await page.waitForTimeout(3000);

      const segments = await seen();
      expectSound(segments);
      expect(segments.map(shape)).toEqual([
        `baby:${state.animation} ${state.scene} ${layered()}`,
        `baby:idle:still ${state.scene} ${layered()}`,
        `baby:idle:still ${state.scene} ${layered('sparkle')}`,
        `adult:idle:still ${state.scene} ${layered()}`,
        `adult:${state.animation} ${state.scene} ${layered()}`,
      ]);
      const [, baby, sparkle, adult, end] = segments as [
        Segment,
        Segment,
        Segment,
        Segment,
        Segment,
      ];
      expectTook(baby.at - (await answeredAt(page, '/evolve')), 0, 'the wait after the answer');
      expectTook(lasted(segments, 1), 600, 'the baby');
      expectTook(lasted(segments, 2), 800, 'the sparkle');
      expectTook(lasted(segments, 3), 600, 'the adult');
      expectTook(end.at - baby.at, 2000, 'all of it');
      expect(sparkle.layerMotion.at(-1)).toMatchObject({ duration: 800 });
      expect(sparkle.layerMotion.at(-1)?.name).not.toBe('none');
      expect([...baby.names, ...sparkle.names]).toEqual(
        Array(2).fill(LABELS.petAlt(PET, 'cría', state.words)),
      );
      expect([...adult.names, ...end.names]).toEqual(
        Array(2).fill(LABELS.petAlt(PET, 'adulto', state.words)),
      );
      expect(end.sprite.name).toBe('frames-2');
    });

    for (const [how, set] of WAYS) {
      test(`E03-REQ-52: ${name}, with ${how}, the still baby and the still adult, 1000 ms each`, async ({
        page,
      }) => {
        await set(page);
        await atHome(page, { ...state.seed, ...READY });
        const seen = await watchScene(page);

        await growButton(page).click();
        await expect(grownHeading(page)).toBeVisible();
        await page.waitForTimeout(3000);

        const segments = await seen();
        expectSound(segments);
        // At the end the adult loses `sprite-still`, and it looks the same.
        expect(segments.map(plain)).toEqual([
          `baby:${state.animation} ${state.scene} ${layered()}`,
          `baby:idle ${state.scene} ${layered()}`,
          `adult:${state.animation} ${state.scene} ${layered()}`,
          `adult:${state.animation} ${state.scene} ${layered()}`,
        ]);
        const [, baby, adult, end] = segments as [Segment, Segment, Segment, Segment];
        segments.forEach(expectNothingMoves);
        expect([baby.still, adult.still, end.still]).toEqual([true, true, false]);
        const answered = await answeredAt(page, '/evolve');
        expectTook(baby.at - answered, 0, 'the wait after the answer');
        expectTook(adult.at - baby.at, 1000, 'the baby');
        expectTook(end.at - adult.at, 1000, 'the adult');
      });
    }
  }

  test('E03-REQ-46, E03-REQ-48: «¡Vale!» works at once and opens Casa with the state', async ({
    page,
  }) => {
    await atHome(page, { ...STATES.well.seed, ...READY });
    await growButton(page).click();
    await expect(grownHeading(page)).toBeVisible();
    const seen = await watchScene(page);

    await okayButton(page).click();
    await expect(home(page)).toBeVisible();
    await page.waitForTimeout(2500);

    const casa = (await seen()).filter((segment) => segment.heading === LABELS.home);
    expect(casa.map(shape)).toEqual(['adult:idle sky-day []']);
  });

  test('E03-REQ-45, E03-REQ-81: growing while it eats ends what is played', async ({ page }) => {
    await atHome(page, { ...HUNGRY, ...READY });
    await careKey(page, 'feed').click();
    await expect(layer(page, 'crumbs')).toBeVisible();

    await growButton(page).click();
    await expect(grownHeading(page)).toBeVisible();
    await expect(layer(page, 'crumbs')).toHaveCount(0);
    await okayButton(page).click();

    await expect(home(page)).toBeVisible();
    await expectSprite(sprite(screen(page)), ID, 'adult', 'idle');
    await expect(layers(page)).toHaveCount(0);
  });
});

test.describe('a new stage whose sheet is slow', () => {
  /** When the new stage is due after the answer, and the most that it waits from then on. */
  const DUE = { hatching: { motion: 1200, less: 1000 }, growing: { motion: 1400, less: 1000 } };
  const MOST = 2000;
  const NEW = { hatching: 'baby', growing: 'adult' } as const;
  type What = keyof typeof NEW;
  type How = 'motion' | 'less';

  /** Plays it all and gives what is seen, and how long after the answer the new stage comes. */
  async function reveal(page: Page, what: What, how: How, answer: () => Promise<void>) {
    if (how === 'less') await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.route(`**/${ID}-${NEW[what]}.png*`, async (route) => {
      await answer().then(
        () => route.continue().catch(() => {}),
        () => route.abort().catch(() => {}),
      );
    });
    if (what === 'hatching') {
      givePet(KID, { warmth: SPECIES.egg.warmthToHatch });
      await enter(page);
      await openNaming(page);
      await answerNotNew(page);
    } else await atHome(page, { stats: MIDDLE, name: PET, growthMinutes: MINUTES_TO_GROW });
    const seen = await watchScene(page);
    if (what === 'hatching') {
      await petName(page).fill(PET);
      await readyButton(page).click();
      await expect(home(page)).toBeVisible();
    } else {
      await growButton(page).click();
      await expect(sprite(screen(page))).toHaveAttribute('data-stage', 'adult');
    }
    const answered = await answeredAt(page, what === 'hatching' ? '/hatch' : '/evolve');
    await page.waitForTimeout(1500);
    const segments = await seen();
    expectSound(segments);
    const at = segments.findIndex(({ stage }) => stage === NEW[what]);
    const first = segments[at] as Segment;
    return { segments, at, first, answered, took: first.at - answered };
  }

  const after = (ms: number) => () => new Promise<void>((resolve) => setTimeout(resolve, ms));

  for (const what of ['hatching', 'growing'] as const) {
    for (const how of ['motion', 'less'] as const) {
      const name = `${what}, ${how === 'less' ? 'with less motion' : 'with motion'}`;

      test(`E03-REQ-47, E03-REQ-48, E03-REQ-52: ${name}, waits for a sheet that takes 2.5 s`, async ({
        page,
      }) => {
        const { segments, at, first } = await reveal(page, what, how, after(2500));

        const loaded = await loadedAt(page, `${ID}-${NEW[what]}.png`);
        expectTook(first.at - loaded, 0, 'the wait after the sheet');
        // What was seen before goes on, and what comes after lasts as always.
        const before = { hatching: 'egg', growing: 'baby' }[what];
        expect(segments.slice(0, at).every(({ stage }) => stage === before)).toBe(true);
        if (how === 'less') expectTook(lasted(segments, at), 1000, 'the new stage');
        else if (what === 'growing') expectTook(lasted(segments, at), 600, 'the adult');
      });

      test(`E03-REQ-47, E03-REQ-48, E03-REQ-52: ${name}, waits 2000 ms at most`, async ({
        page,
      }) => {
        const { took } = await reveal(page, what, how, after(7000));

        expectTook(took, DUE[what][how] + MOST, 'until the new stage');
      });

      test(`E03-REQ-30: ${name}, a sheet that fails late shows \`unknown\` then`, async ({
        page,
      }) => {
        const { took } = await reveal(page, what, how, async () => {
          await after(2000)();
          throw new Error('it does not come');
        });

        expect(took).toBeGreaterThanOrEqual(1980);
        expect(took).toBeLessThan(DUE[what][how] + MOST - 100);
        await expect(sprite(screen(page))).toContainClass(`sheet-unknown-${NEW[what]}`);
      });
    }

    test(`E03-REQ-47, E03-REQ-48: ${what}, a sheet that takes 1 s changes no time`, async ({
      page,
    }) => {
      const { took } = await reveal(page, what, 'motion', after(1000));

      expectTook(took, DUE[what].motion, 'until the new stage');
    });
  }

  test('E03-REQ-48: «¡Vale!» works while it waits, and nothing of it comes later', async ({
    page,
  }) => {
    await page.route(`**/${ID}-adult.png*`, async (route) => {
      await after(2500)();
      await route.continue().catch(() => {});
    });
    await atHome(page, { stats: MIDDLE, name: PET, growthMinutes: MINUTES_TO_GROW });
    await growButton(page).click();
    await expect(grownHeading(page)).toBeVisible();
    await page.waitForTimeout(1600);
    await expect(sprite(screen(page))).toHaveAttribute('data-stage', 'baby');
    const seen = await watchScene(page);

    await okayButton(page).click();
    await expect(home(page)).toBeVisible();
    await page.waitForTimeout(2500);

    const casa = (await seen()).filter((segment) => segment.heading === LABELS.home);
    expect(casa.map(shape)).toEqual(['adult:idle sky-day []']);
  });
});

test.describe('what is asked for', () => {
  const times = (sent: string[], name: string) => sent.filter((found) => found === name).length;

  test('E03-REQ-45: `layers.png` is there before the first action, once a page', async ({
    page,
  }) => {
    const sent = pngDownloads(page);
    await atHome(page, HUNGRY);
    await expect.poll(() => times(sent, 'layers.png')).toBe(1);
    await page.waitForTimeout(500);
    const before = [...sent];

    await careKey(page, 'feed').click();
    await expect(layer(page, 'crumbs')).toBeVisible();
    await expect(layer(page, 'crumbs')).toHaveCount(0);
    const read = answerOf(page, '/api/carogotchis');
    await comeBackToTheApp(page);
    await read;
    await page.waitForTimeout(500);

    expect(sent, 'neither an action nor a refresh brings a PNG again').toEqual(before);
  });

  test('E03-REQ-47: the sheet of the baby is asked for when hatching starts, not before', async ({
    page,
  }) => {
    givePet(KID, { warmth: SPECIES.egg.warmthToHatch });
    const sent = pngDownloads(page);
    await enter(page);
    await openNaming(page);
    await expect.poll(() => times(sent, 'layers.png')).toBe(1);
    await page.waitForTimeout(500);
    expect(sent).not.toContain(`${ID}-baby.png`);
    await answerNotNew(page);

    await petName(page).fill(PET);
    await readyButton(page).click();

    await expect(home(page)).toBeVisible();
    await expect.poll(() => times(sent, `${ID}-baby.png`)).toBe(1);
    const asked = await askedAt(page, `${ID}-baby.png`);
    expectTook(asked - (await answeredAt(page, '/hatch')), 0, 'the wait after the answer');
    expect(sent.filter((name) => /silhouette|unknown|adult/.test(name))).toEqual([]);
  });

  test('E03-REQ-48: the sheet of the adult is asked for when growing starts, not before', async ({
    page,
  }) => {
    const sent = pngDownloads(page);
    await atHome(page, { growthMinutes: MINUTES_TO_GROW, name: PET });
    await page.waitForTimeout(500);
    expect(sent).not.toContain(`${ID}-adult.png`);

    await growButton(page).click();
    await expect(grownHeading(page)).toBeVisible();

    await expect.poll(() => times(sent, `${ID}-adult.png`)).toBe(1);
    const asked = await askedAt(page, `${ID}-adult.png`);
    expectTook(asked - (await answeredAt(page, '/evolve')), 0, 'the wait after the answer');
    expect(times(sent, `${ID}-baby.png`)).toBe(1);
    expect(sent.filter((name) => /silhouette|unknown/.test(name))).toEqual([]);
  });

  test('E03-REQ-45: if `layers.png` fails, everything else works', async ({ page }) => {
    await page.route('**/sprites/layers.png*', (route) => route.abort());
    await atHome(page, HUNGRY);

    const segments = await play(page, tap(page, 'feed'), 1600);

    expect(segments.map(shape)).toEqual([
      'baby:idle sky-day []',
      'baby:eat sky-day [crumbs]',
      'baby:idle sky-day []',
    ]);
    await expectMeters(page, { food: 4 });
  });
});

test.describe('the ring of the focus', () => {
  test('E03-REQ-55: `sun` at night and `ink` otherwise, and it changes while it has the focus', {
    tag: '@desktop',
  }, async ({ page }) => {
    await atHome(page);
    await tabTo(page, petButton(page, 'está bien'));
    // It goes around the whole sky (R385 of 8.2).
    const ink = await tokenColour(page, 'ink');
    await expect.poll(() => petRing(page)).toBe(`outside 4px ${ink}`);

    for (const [change, words, token] of [
      ['asleep = 1', 'está dormido', 'sun'],
      [
        "asleep = 0, food = 1000, wellbeing = 'sad', sad_since = last_updated_at",
        'está triste',
        'ink',
      ],
      ["food = 0, wellbeing = 'sick', sad_since = NULL", 'está malito', 'ink'],
    ] as const) {
      changePet(KID, change);
      await comeBackToTheApp(page);
      await expect(petButton(page, words)).toBeFocused();
      const ring = `${token === 'sun' ? 'inside' : 'outside'} 4px ${await tokenColour(page, token)}`;
      await expect.poll(() => petRing(page)).toBe(ring);
    }
  });

  test('E03-REQ-55: at night the ring of the rest stays `ink`', { tag: '@desktop' }, async ({
    page,
  }) => {
    await atHome(page, STATES.asleep.seed);

    await tabTo(page, careKey(page, 'wake'));

    await expect(careKey(page, 'wake')).toHaveCSS('outline-color', await tokenColour(page, 'ink'));
  });
});

test.describe('layout', () => {
  async function expectSquare(page: Page, side: number) {
    await expect.poll(async () => (await measure(page)).sprite?.width).toBe(side);
    const found = await measure(page);
    for (const same of [found.scene, ...found.layers]) expect(same).toEqual(found.sprite);
    expect(found.sprite?.height).toBe(side);
    expect(await sidewaysScroll(page)).toBeLessThanOrEqual(0);
  }

  for (const [width, side, text] of [
    [320, 160, 100],
    [360, 192, 100],
    [360, 160, 200],
  ] as const) {
    const at = `at ${width} px with text at ${text} %`;

    test(`E03-REQ-34, E03-REQ-46: ${at}, every state and an action keep the square and move no control`, {
      tag: '@desktop',
    }, async ({ page }) => {
      await page.setViewportSize({ width, height: 740 });
      if (text === 200) await doubleTextSize(page);
      await atHome(page, STATES.sick.seed);
      await expect(layers(page)).toHaveCount(2);
      await expectSquare(page, side);

      await careKey(page, 'heal').click();
      await expect(layer(page, 'bandage')).toBeVisible();
      await expectSquare(page, side);
      const during = await placesOfControls(page);
      await expect(layer(page, 'bandage')).toHaveCount(0);
      expect(await placesOfControls(page)).toEqual(during);

      for (const state of [STATES.sad, STATES.asleep]) {
        give(state.seed);
        await page.reload();
        await expect(petImage(page, state.words)).toBeVisible();
        await expectSquare(page, side);
      }
    });

    test(`E03-REQ-82: ${at}, «Más calentito» makes no sideways scroll`, {
      tag: '@desktop',
    }, async ({ page }) => {
      await page.setViewportSize({ width, height: 740 });
      if (text === 200) await doubleTextSize(page);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      givePet(KID, { warmth: 1 });
      await enter(page);

      await button(page, LABELS.warmth).click();

      await expect(said(page, LABELS.results.warm)).toBeVisible();
      await expectSquare(page, side);
    });
  }

  const EGGS = [
    ['«Sin Carogotchi»', null],
    ['an egg', { warmth: 2 }],
    ['an egg about to hatch', { warmth: SPECIES.egg.warmthToHatch }],
  ] as const;
  const EVERY: readonly (readonly [string, PetSeed | null])[] = [
    ...EGGS,
    ...Object.entries(STATES).map(([name, { seed }]) => [name, { name: PET, ...seed }] as const),
  ];

  for (const [name, seed] of EVERY) {
    test(`E03-REQ-33, E03-REQ-34: ${name}, at 320 px with text at 200 %, has room for all`, {
      tag: '@desktop',
    }, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 740 });
      await doubleTextSize(page);
      if (seed) givePet(KID, seed);
      await enter(page);
      await expect(sprite(screen(page))).toBeVisible();

      await expectSquare(page, sideFor((await measure(page)).inner, 320));
      await expectRoom(page);
    });

    test(`E03-REQ-34, E03-REQ-55: ${name}, no layer is over the badge at any width`, {
      tag: '@desktop',
    }, async ({ page }) => {
      if (seed) givePet(KID, seed);
      await enter(page);
      await expect(sprite(screen(page))).toBeVisible();

      const badge = !!seed && name !== 'well';
      for (const width of [320, 360, 420, 599, 600, 1280]) {
        await page.setViewportSize({ width, height: 740 });
        expect(await overBadge(page), `at ${width} px`).toEqual({ badge, over: [] });
      }
    });
  }

  const SHOWN = [
    ...ACTIONS.filter(({ stillShape }) => stillShape).map(
      ({ what, key, seed, stillShape }) => [what, key, seed, stillShape as string] as const,
    ),
    [
      '`feed`, still sad,',
      'feed',
      { stats: { ...MIDDLE, food: 1000, hygiene: 1000 }, wellbeing: 'sad' },
      'baby:sad sky-rain [rain crumbs]',
    ],
    [
      '`clean`, still sick,',
      'clean',
      { stats: { ...MIDDLE, food: 0, hygiene: 2000 }, wellbeing: 'sick' },
      'baby:ill sky-day [blanket thermometer bubbles]',
    ],
  ] as const;
  for (const [what, key, seed, wanted] of SHOWN) {
    test(`E03-REQ-34, E03-REQ-51: ${what} at 320 px with text at 200 %, has room and leaves the badge clear`, {
      tag: '@desktop',
    }, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 740 });
      await doubleTextSize(page);
      // Its layer is then seen for 2 s, and its text too.
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await atHome(page, seed);
      const seen = await watchScene(page);

      await careKey(page, key).click();
      await expect(layers(page).last()).toHaveAttribute(
        'data-layer',
        /crumbs|bubbles|sparkle|bandage/,
      );

      const [found] = await Promise.all([overBadge(page), expectRoom(page)]);
      expect((await seen()).map(plain).at(-1), 'control: still seen').toBe(wanted);
      expect(found).toEqual({ badge: !wanted.includes(':idle'), over: [] });
    });
  }
});

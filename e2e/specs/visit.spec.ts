/**
 * Story 6.2: a Member helps the Carogotchi of another, and heals one that is sick. Screens and the
 * list of tests in `apps/api/test/CONTRACTS-6.2.md`; steps and Families in `support/social.ts`; texts in
 * `support/labels.ts`.
 */
import { announced, failure, LIST, loseAnswer, retry, said } from '../support/adoption';
import {
  clanTab,
  drawingOf,
  expectApart,
  homeTab,
  stopTheClock,
  tabBar,
  untilSaid,
  watchFor,
} from '../support/backpack';
import { expectMeters, scene } from '../support/care';
import { everyWord, reading } from '../support/carodex';
import { freshClanAdmin } from '../support/clan';
import { useOwnAddress } from '../support/client';
import { bringIntoView, drawnInDesign, shown, touch, touchesInVain } from '../support/collection';
import {
  addFamily,
  addMembers,
  givePet,
  givePets,
  giveUses,
  localRow,
  markAsSeen,
  type PetSeed,
  removeFamily,
  retireProfile,
} from '../support/database';
import { button, typePin } from '../support/entry';
import { expectDisabledStyle, expectOfflineBand } from '../support/entry-notices';
import { openMe, scrollDown, sidewaysScroll } from '../support/families';
import { DATES_TO_GO } from '../support/friendship';
import { LABELS } from '../support/labels';
import { comeBackToTheApp, expectInSight } from '../support/pin-session';
import {
  asSeen,
  expectRoom,
  expectTook,
  holdOne,
  lasted,
  plain,
  shape,
  watchScene,
} from '../support/scene-states';
import {
  alterHelp,
  altering,
  asleep,
  atClan,
  back,
  boxOf,
  CLAN,
  card,
  changeNamed,
  clanReady,
  clanTitle,
  drawn,
  enter,
  expectHelps,
  expectUses,
  expectWritten,
  FAMILY,
  families,
  forgetUses,
  GIL,
  HELP,
  HELPS,
  type Help,
  type HelpAnswer,
  HOLD_MS,
  helpAnswered,
  helpKey,
  helpOf,
  helpsReady,
  helpsSent,
  helpsWritten,
  IRIS,
  linesLeft,
  listed,
  NOA,
  OTHER_FAMILY,
  openClan,
  openVisit,
  PAGE,
  PIN,
  pageTaken,
  petIdNamed,
  petNamed,
  refuseHelp,
  requestsOf,
  row,
  SEND_KEYS,
  SIZES,
  sendAway,
  sendKey,
  sendOf,
  sessionsOf,
  sick,
  spentKeys,
  storedNamed,
  unfold,
  visitMain,
  well,
} from '../support/social';
import { expect, type Locator, type Page, test } from '../support/test';
import { closeSessionsOf, gilEnters } from '../support/use-items';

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
const EMPTY = { food: 0, hygiene: 0, happiness: 0, energy: 0 };
/** Of `MIDDLE`, that takes any help and is neither sad nor sick. */
const WELL = { food: 4000, hygiene: 4000, happiness: 4000, energy: 4000 };
const FULL = { food: 7200, hygiene: 7200, happiness: 7200, energy: 7200 };
const CURED = "food = 7200, hygiene = 7200, happiness = 7200, energy = 7200, wellbeing = 'well'";

const HELPED = {
  feed: LABELS.helped.feed(MUSGO),
  clean: LABELS.helped.clean(MUSGO),
  cheer: LABELS.helped.cheer(MUSGO),
} as const;
const FULL_ALREADY = {
  feed: LABELS.notHungry,
  clean: LABELS.alreadyClean,
  cheer: LABELS.alreadyHappy,
} as const;
const STAT_OF = { feed: 'food', clean: 'hygiene', cheer: 'happiness' } as const;
/** Everything that the page may say of a help. */
const RESULTS = [...Object.values(HELPED), LABELS.cured(MUSGO), LABELS.alreadyCured];
const REASONS = [
  ...Object.values(FULL_ALREADY),
  LABELS.isAsleep,
  LABELS.isEgg,
  LABELS.comeBackTomorrow,
  LABELS.dailyLimit,
  LABELS.gone,
];
const FAILURES: string[] = [LABELS.actionFailed, LABELS.retry];

const drawing = (
  state: Parameters<typeof LABELS.visitedPet>[3],
  stage: 'cría' | 'adulto' = 'cría',
) => LABELS.visitedPet(MUSGO, stage, IRIS, state);

/** The visit of the only one that Iris has, from the lists of the Families. */
async function visiting(page: Page, seed: PetSeed) {
  givePet(IRIS, { name: MUSGO, ...seed });
  await atClan(page);
  await openMusgo(page);
}

async function openMusgo(page: Page) {
  await unfold(page, OTHER_FAMILY.name, IRIS);
  await openVisit(page, families(page).getByRole('button', { name: MUSGO }).first(), MUSGO);
}

/** Touches it and waits for what the page says of it. */
async function give(page: Page, help: Help, left: number, text: string = HELPED[help]) {
  // One that is not available has `aria-disabled`, and can be touched.
  await touch(helpKey(page, help, left));
  await expect(said(page, text)).toBeVisible();
  await expect(announced(page, text)).toBeAttached();
}

const kindsOff = async (page: Page) => {
  const off: Help[] = [];
  for (const help of HELPS) {
    if ((await helpOf(page, help).getAttribute('aria-disabled')) === 'true') off.push(help);
  }
  return off;
};

test.describe('a rescue', () => {
  test('E06-REQ-55, E06-REQ-60: somebody of another Family helps a sick one three times and heals it, without its owner', {
    tag: '@ci',
  }, async ({ page }) => {
    givePet(IRIS, sick(MUSGO, { stats: EMPTY }));
    await atClan(page);
    await openVisit(page, card(page, MUSGO), MUSGO);
    await expectHelps(page, 3);

    await give(page, 'feed', 3);
    await expectHelps(page, 2);
    await helpsReady(page);
    await give(page, 'clean', 2);
    await expectHelps(page, 1);
    await expect(drawn(page, drawing('está malito')).first()).toBeVisible();
    await helpsReady(page);
    await give(page, 'cheer', 1, LABELS.cured(MUSGO));

    await expectHelps(page, 0);
    await expect(drawn(page, drawing('está bien')).first()).toBeVisible();
    await expect(page.getByText(HELPED.cheer), 'only that it is well').toHaveCount(0);
    expect(storedNamed(MUSGO)).toMatchObject({ wellbeing: 'well', sick_help_count: 0, version: 4 });
    const { food, hygiene, happiness, energy } = storedNamed(MUSGO) as Record<string, number>;
    // A minute may go by meanwhile, before the third one raises what is low.
    expect([happiness, energy]).toEqual([2880, 2880]);
    expect(food).toBe(2880);
    expect(hygiene).toBeGreaterThanOrEqual(4300);
    expect(helpsWritten(NOA)).toEqual({ uses: 3, facts: 3 });
    expect(sessionsOf(IRIS), 'its owner has never entered').toBe(0);
    await helpsReady(page);
    await back(page).click();
    await expect(page.getByText(LABELS.allWell, { exact: true })).toBeVisible();
  });

  test('E06-REQ-55 (D-E06-36): nothing says how many are left to heal it', async ({ page }) => {
    await visiting(page, sick(MUSGO, { stats: EMPTY }));

    for (const [at, help] of (['feed', 'clean'] as const).entries()) {
      await give(page, help, 3 - at);
      await expectHelps(page, 2 - at);
      const words = (await visitMain(page, MUSGO).innerText())
        .replaceAll(IRIS, '')
        .replace(LABELS.usesLeft(LABELS.helpsToday, 2 - at, 3), '')
        // The line of the card «Amistad» (story 7.2, R233, R255), once: it says nothing of the helps.
        .replace(DATES_TO_GO, '');
      expect(words).not.toMatch(/\d|falta|malito|queda/i);
      await helpsReady(page);
    }
  });

  test('E06-REQ-55 (D-E06-37): its owner sees the new state on opening Casa, and nothing of who did it', async ({
    page,
    browser,
    baseURL,
  }) => {
    await visiting(page, sick(MUSGO, { stats: EMPTY, sickHelps: 2 }));
    const context = await browser.newContext({ baseURL: baseURL as string });
    try {
      await useOwnAddress(context, baseURL as string);
      const owner = await context.newPage();
      await enter(owner, IRIS, OTHER_FAMILY.code);
      await expect(shown(owner, petNamed(MUSGO, 'está malito'))).toBeVisible();
      const ever = await watchFor(owner, [NOA, ...RESULTS, FAMILY.name]);

      await give(page, 'clean', 3, LABELS.cured(MUSGO));
      await reading(owner, LIST, () => comeBackToTheApp(owner));

      await expect(shown(owner, petNamed(MUSGO, 'está bien'))).toBeVisible();
      await expectMeters(owner, { food: 2, hygiene: 3, happiness: 2, energy: 2 });
      await owner.waitForTimeout(300);
      expect(await ever()).toEqual([]);
      // «Mientras no estabas» does tell who it was (E08), and a reload asks for it.
      markAsSeen(IRIS);
      await owner.reload();
      await expect(shown(owner, petNamed(MUSGO, 'está bien'))).toBeVisible();
      expect(await everyWord(owner)).not.toContain(NOA);
    } finally {
      await context.close();
    }
  });
});

test.describe('each kind', () => {
  const PLAYED = {
    feed: { motion: 'baby:eat sky-day [crumbs]', layer: 'crumbs' },
    clean: { motion: 'baby:happy sky-day [bubbles]', layer: 'bubbles' },
    cheer: { motion: 'baby:happy sky-day [sparkle]', layer: 'sparkle' },
  } as const;

  for (const help of HELPS) {
    test(`E06-REQ-52, E06-REQ-54, E06-REQ-55: «${LABELS.helps[help]}»: what it sends, plays and says, and only once it is answered`, async ({
      page,
    }) => {
      await visiting(page, { stats: WELL });
      const sent = helpsSent(page);
      const { posts } = requestsOf(page);
      const ever = await watchFor(page, [...RESULTS, ...REASONS, ...FAILURES]);
      const segments = await watchScene(page);
      const answer = await holdOne(page, HELP, { server: true });

      await helpKey(page, help).click();
      await answer.reached;
      await page.waitForTimeout(300);

      // Sunken, and nothing else has changed: the server has not said yes.
      await expect(helpOf(page, help)).toHaveClass(/pressed/);
      await expectUses(page, 'help', 3, 3);
      expect(await ever()).toEqual([]);
      expect((await segments()).map(shape)).toEqual(['baby:idle sky-day []']);
      for (const other of HELPS.filter((one) => one !== help)) {
        await expect(helpOf(page, other), 'only that one').not.toHaveClass(/pressed/);
      }
      for (const other of HELPS) await touch(helpOf(page, other));
      expect(sent, 'the three wait for it').toHaveLength(1);

      answer.release();

      await expect(said(page, HELPED[help])).toBeVisible();
      await expect(announced(page, HELPED[help])).toBeAttached();
      await expectHelps(page, 2);
      await expect(helpOf(page, help)).not.toHaveClass(/pressed/);
      // Back at rest, after the drawing and not a new read.
      await expect
        .poll(async () => (await segments()).map(shape))
        .toEqual(['baby:idle sky-day []', PLAYED[help].motion, 'baby:idle sky-day []']);
      const id = petIdNamed(MUSGO);
      expect(sent).toEqual([
        {
          id,
          commandId: expect.stringMatching(/^[0-9a-f-]{36}$/),
          memberId: String(localRow(`SELECT id FROM members WHERE display_name = '${NOA}'`)?.id),
          kind: help,
        },
      ]);
      expect(posts().map(({ path }) => path)).toEqual([`/api/carogotchis/${id}/help`]);
      expect(await ever()).toEqual([HELPED[help]]);
      expect(helpsWritten(NOA)).toEqual({ uses: 1, facts: 1 });
    });

    test(`E06-REQ-55 (R52): «${LABELS.helps[help]}» with less motion: the first frame of its layer for 2 s, and the message`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await visiting(page, { stats: WELL });
      const segments = await watchScene(page);

      await give(page, help, 3);

      const { layer } = PLAYED[help];
      await expect
        .poll(async () => asSeen(await segments()).map(plain), { timeout: 8000 })
        .toEqual(['baby:idle sky-day []', `baby:idle sky-day [${layer}]`, 'baby:idle sky-day []']);
      const seen = asSeen(await segments());
      expectTook(lasted(seen, 1), 2000, `«${layer}»`);
      expect(seen[1]?.layerMotion.every(({ running }) => running === 0)).toBe(true);
    });
  }

  test('E06-REQ-55 (R45): the one that heals plays «Curar», whichever it is, and says only that', async ({
    page,
  }) => {
    for (const help of HELPS) {
      forgetUses(NOA);
      givePet(IRIS, sick(MUSGO, { stats: EMPTY, sickHelps: 2 }));
      if (help === 'feed') await atClan(page);
      else await openClan(page);
      await openVisit(page, card(page, MUSGO), MUSGO);
      const segments = await watchScene(page);
      const ever = await watchFor(page, [...RESULTS, ...REASONS, ...FAILURES]);

      await give(page, help, 3, LABELS.cured(MUSGO));

      await expect
        .poll(async () => (await segments()).map(shape))
        .toEqual([
          'baby:ill sky-day [blanket thermometer]',
          'baby:happy sky-day [bandage]',
          'baby:idle sky-day []',
        ]);
      expect(await ever()).toEqual([LABELS.cured(MUSGO)]);
      await helpsReady(page);
    }
  });

  test('E06-REQ-55 (D-E06-55): only a recovery by a help says that it is well', async ({
    page,
  }) => {
    await visiting(page, sick(MUSGO, { stats: EMPTY }));
    // What time had left to save, and a recovery of its owner, which no help answers today.
    await alterHelp(page, (body) => ({
      ...body,
      transitions: [
        { type: 'carogotchi.became_sick', occurredAt: body.serverNow - 60_000 },
        { type: 'carogotchi.recovered', occurredAt: body.serverNow, by: 'owner' },
      ],
    }));
    const ever = await watchFor(page, [LABELS.cured(MUSGO), LABELS.alreadyCured]);

    await give(page, 'feed', 3);

    await page.waitForTimeout(300);
    expect(await ever()).toEqual([]);
  });

  test('E06-REQ-30: one that is sick takes a help with its meter full', async ({ page }) => {
    await visiting(page, sick(MUSGO, { stats: { ...FULL, energy: 0 } }));

    expect(await kindsOff(page)).toEqual([]);
    await give(page, 'feed', 3);

    expect(storedNamed(MUSGO)).toMatchObject({ sick_help_count: 1 });
  });

  test('E06-REQ-52: to one of the same Family too', async ({ page }) => {
    givePet(GIL, sick(MUSGO));
    await atClan(page);
    await openVisit(page, card(page, MUSGO, GIL), MUSGO);

    await give(page, 'feed', 3);

    await expectHelps(page, 2);
    expect(helpsWritten(NOA)).toEqual({ uses: 1, facts: 1 });
  });
});

test('E06-REQ-52 (R44): while one waits, not even one that does not fit says anything', async ({
  page,
}) => {
  await visiting(page, { stats: { ...WELL, food: 7000 } });
  const sent = helpsSent(page);
  const ever = await watchFor(page, [...RESULTS, ...REASONS, ...FAILURES]);
  const answer = await holdOne(page, HELP, { server: true });
  await helpKey(page, 'clean').click();
  await answer.reached;

  await touch(helpKey(page, 'feed'));
  await helpKey(page, 'feed').press('Enter');
  await helpKey(page, 'cheer').press('Enter');
  await page.waitForTimeout(300);

  expect(await ever()).toEqual([]);
  answer.release();
  await expect(said(page, HELPED.clean)).toBeVisible();
  expect(sent).toHaveLength(1);
});

test.describe('without uses left', () => {
  /**
   * Touches each of the three in a visit that has just been opened from there, so that nothing has been
   * said yet.
   */
  async function expectSpent(page: Page, from: Locator, name: string = MUSGO) {
    const sent = helpsSent(page);
    for (const help of HELPS) {
      await helpsReady(page);
      await back(page).click();
      await clanReady(page);
      await openVisit(page, from, name);
      await expectHelps(page, 0);
      await expect(page.getByText(LABELS.comeBackTomorrow, { exact: true })).toHaveCount(0);
      const key = helpKey(page, help, 0);
      await expectDisabledStyle(key);
      await expectWritten(key, LABELS.helps[help]);
      await expectWritten(key, LABELS.tomorrow);
      const moon = key.locator('svg').nth(1);
      expect(await drawingOf(moon, 16)).toEqual(drawnInDesign('moon'));
      expect(await boxOf(moon)).toMatchObject({ width: 16, height: 16 });
      await touch(key);
      await expect(said(page, LABELS.comeBackTomorrow)).toBeVisible();
      await expect(announced(page, LABELS.comeBackTomorrow)).toBeAttached();
    }
    await page.waitForTimeout(200);
    expect(sent).toEqual([]);
  }

  test('E06-REQ-53: the moon and «Mañana» on the three, and touching one says «Vuelve mañana» and sends nothing', async ({
    page,
  }) => {
    giveUses(NOA, 'help', 3);
    givePet(IRIS, sick(MUSGO));
    await atClan(page);
    const ever = await watchFor(page, [LABELS.dailyLimit, ...FAILURES, ...RESULTS]);
    await openVisit(page, card(page, MUSGO), MUSGO);

    await expectSpent(page, card(page, MUSGO));

    expect(await ever()).toEqual([]);
  });

  test('E06-REQ-53 (R44): the moon goes before any other reason: one asleep and one with all full', async ({
    page,
  }) => {
    giveUses(NOA, 'help', 5);
    givePets(IRIS, [asleep(MUSGO), { name: 'Brote', stats: FULL }]);
    await atClan(page);
    const ever = await watchFor(page, [LABELS.isAsleep, ...Object.values(FULL_ALREADY)]);
    await unfold(page, OTHER_FAMILY.name, IRIS);
    const [dozing, full] = [
      listed(page, petNamed(MUSGO, 'está dormido', 'adulto')),
      listed(page, petNamed('Brote')),
    ];
    await openVisit(page, dozing, MUSGO);
    await expectSpent(page, dozing);
    await expectSpent(page, full, 'Brote');

    expect(await ever()).toEqual([]);
  });

  test('E06-REQ-53, E06-REQ-54: the last one: «queda 1 hoy», and then the three are spent', async ({
    page,
  }) => {
    giveUses(NOA, 'help', 2);
    await visiting(page, { stats: WELL });
    await expectHelps(page, 1);
    await expect(spentKeys(page)).toHaveCount(0);

    await give(page, 'clean', 1);
    await expectHelps(page, 0);

    await expectSpent(page, listed(page, petNamed(MUSGO)));
  });

  test('E06-REQ-53 (R51): a new day comes with the next read, and not by itself', async ({
    page,
  }) => {
    giveUses(NOA, 'help', 3);
    await visiting(page, { stats: WELL });
    await expectHelps(page, 0);
    forgetUses(NOA);
    await page.waitForTimeout(300);
    await expectHelps(page, 0);

    await Promise.all([pageTaken(page), comeBackToTheApp(page)]);

    await expectHelps(page, 3);
    await give(page, 'feed', 3);
  });

  test('E06-REQ-54: as many as the server says that there are', async ({ page }) => {
    givePet(IRIS, { name: MUSGO, stats: WELL });
    await atClan(page);
    await altering(page, PAGE, (body) => ({
      ...body,
      interactions: {
        help: { used: 1, max: 5, kinds: { feed: 'ok', clean: 'ok', cheer: 'ok' } },
        gift: { used: 0, max: 1 },
        date: { used: 0, max: 1 },
        emote: { used: 0, max: 5 },
      },
    }));

    await openMusgo(page);

    await expectHelps(page, 4, 5);
  });
});

test.describe('when it does not fit', () => {
  for (const help of HELPS) {
    test(`E06-REQ-52, E06-REQ-56: «${LABELS.helps[help]}» with its meter full says why, and sends nothing`, async ({
      page,
    }) => {
      await visiting(page, { stats: { ...WELL, [STAT_OF[help]]: 7000 } });
      const sent = helpsSent(page);
      const { pages } = requestsOf(page);
      expect(await kindsOff(page)).toEqual([help]);
      await expectDisabledStyle(helpKey(page, help));
      const ever = await watchFor(page, [...RESULTS, ...REASONS, ...FAILURES]);

      await give(page, help, 3, FULL_ALREADY[help]);

      await page.waitForTimeout(200);
      expect(sent).toEqual([]);
      expect(pages(), 'nor is it read again').toEqual([]);
      expect(await ever()).toEqual([FULL_ALREADY[help]]);
      await expectHelps(page, 3);
      await expect(spentKeys(page)).toHaveCount(0);
    });

    for (const [what, change, reason] of [
      ['full', `${STAT_OF[help]} = 7200`, FULL_ALREADY[help]],
      ['asleep', 'asleep = 1, energy = 100', LABELS.isAsleep],
    ] as const) {
      test(`E06-REQ-56 (R47): «${LABELS.helps[help]}», ${what} since it was read: the server refuses, it is read again and says why`, async ({
        page,
      }) => {
        await visiting(page, { stats: WELL });
        const sent = helpsSent(page);
        const { pages } = requestsOf(page);
        const ever = await watchFor(page, [...RESULTS, ...REASONS, ...FAILURES]);
        changeNamed(MUSGO, change);
        // It is said once the screen is that of now, and not before.
        const read = await holdOne(page, `/api/carogotchis/${petIdNamed(MUSGO)}`, { server: true });

        await helpKey(page, help).click();
        await read.reached;
        await page.waitForTimeout(200);
        expect(await ever()).toEqual([]);
        read.release();

        await expect(said(page, reason)).toBeVisible();
        await expect(announced(page, reason)).toBeAttached();
        await expect(helpKey(page, help)).toHaveAttribute('aria-disabled', 'true');
        await expectHelps(page, 3);
        expect(sent).toHaveLength(1);
        expect(pages()).toHaveLength(1);
        expect(await ever()).toEqual([reason]);
        await expect(retry(page)).toHaveCount(0);
        expect(helpsWritten(NOA)).toEqual({ uses: 0, facts: 0 });
      });
    }

    test(`E06-REQ-56 (R47): «${LABELS.helps[help]}» to an egg, if the server says so`, async ({
      page,
    }) => {
      await visiting(page, { stats: WELL });
      await refuseHelp(page, failure(409, 'state_changed', { reason: 'egg' }));

      await give(page, help, 3, LABELS.isEgg);

      await expect(retry(page)).toHaveCount(0);
    });
  }

  test('E06-REQ-56: asleep, the three say so', async ({ page }) => {
    givePet(IRIS, asleep(MUSGO));
    await atClan(page);
    await unfold(page, OTHER_FAMILY.name, IRIS);
    const dozing = listed(page, petNamed(MUSGO, 'está dormido', 'adulto'));
    const sent = helpsSent(page);

    for (const help of HELPS) {
      await openVisit(page, dozing, MUSGO);
      expect(await kindsOff(page)).toEqual(HELPS);
      await expect(page.getByText(LABELS.isAsleep, { exact: true })).toHaveCount(0);
      await give(page, help, 3, LABELS.isAsleep);
      await back(page).click();
      await clanReady(page);
    }

    expect(sent).toEqual([]);
  });

  test('E06-REQ-52, E06-REQ-56: an egg has neither the section nor its buttons', async ({
    page,
  }) => {
    givePet(IRIS, { warmth: 3 });
    await atClan(page);
    await unfold(page, OTHER_FAMILY.name, IRIS);
    await openVisit(page, listed(page, LABELS.egg), LABELS.egg);

    await expect(page.locator('[data-help]')).toHaveCount(0);
    await expect(page.getByText(LABELS.helpSection, { exact: true })).toHaveCount(0);
    for (const help of HELPS) await expect(page.getByText(LABELS.helps[help])).toHaveCount(0);
  });

  test('E06-REQ-52 (R51): what can be given is that of the answer, before any other read', async ({
    page,
  }) => {
    await visiting(page, { stats: { ...WELL, food: 3000 } });
    const { pages } = requestsOf(page);

    await give(page, 'feed', 3);
    await helpsReady(page);

    expect(await kindsOff(page)).toEqual(['feed']);
    await give(page, 'feed', 2, LABELS.notHungry);
    expect(pages()).toEqual([]);
    expect(helpsWritten(NOA)).toEqual({ uses: 1, facts: 1 });
  });
});

test.describe('somebody was first (D-E06-55)', () => {
  test('E06-REQ-57: healed meanwhile by its owner or by another: «¡Ya está curado!» in the place of the reason', async ({
    page,
  }) => {
    for (const [at, help] of HELPS.entries()) {
      givePet(IRIS, sick(MUSGO));
      if (at === 0) await atClan(page);
      else await openClan(page);
      await openVisit(page, card(page, MUSGO), MUSGO);
      changeNamed(MUSGO, CURED);
      const ever = await watchFor(page, [...RESULTS, ...REASONS, ...FAILURES]);

      await give(page, help, 3, LABELS.alreadyCured);

      expect(await ever()).toEqual([LABELS.alreadyCured]);
      await expect(drawn(page, drawing('está bien')).first()).toBeVisible();
      await expectHelps(page, 3);
      await helpsReady(page);
    }
    expect(helpsWritten(NOA)).toEqual({ uses: 0, facts: 0 });
  });

  test('E06-REQ-57: also if it is asleep by then', async ({ page }) => {
    await visiting(page, sick(MUSGO));
    changeNamed(MUSGO, `${CURED}, energy = 100, asleep = 1`.replace('energy = 7200, ', ''));

    await give(page, 'feed', 3, LABELS.alreadyCured);

    await expect(drawn(page, drawing('está dormido')).first()).toBeVisible();
  });

  test('E06-REQ-57: accepted on one that another has just healed: its normal text', async ({
    page,
  }) => {
    await visiting(page, sick(MUSGO, { stats: EMPTY }));
    changeNamed(
      MUSGO,
      "food = 2880, hygiene = 2880, happiness = 2880, energy = 2880, wellbeing = 'well'",
    );
    const ever = await watchFor(page, [LABELS.cured(MUSGO), LABELS.alreadyCured]);

    await give(page, 'clean', 3);

    await expect(drawn(page, drawing('está bien')).first()).toBeVisible();
    await expectHelps(page, 2);
    expect(await ever()).toEqual([]);
  });

  test('E06-REQ-57 (R48): still sick, it is the reason', async ({ page }) => {
    await visiting(page, sick(MUSGO));
    changeNamed(MUSGO, 'asleep = 1, energy = 100');
    const ever = await watchFor(page, [LABELS.alreadyCured]);

    await give(page, 'feed', 3, LABELS.isAsleep);

    expect(await ever()).toEqual([]);
  });

  test('E06-REQ-57 (R48): if it cannot be read again, the reason too', async ({ page }) => {
    await visiting(page, sick(MUSGO));
    changeNamed(MUSGO, CURED);
    const ever = await watchFor(page, [LABELS.alreadyCured, ...FAILURES]);
    await page.route(PAGE, (route) => route.fulfill(failure(500, 'internal')));

    await give(page, 'feed', 3, LABELS.notHungry);

    expect(await ever()).toEqual([]);
    await expect(drawn(page, drawing('está malito')).first()).toBeVisible();
  });

  test('E06-REQ-57: if the screen did not show it sick, it is the reason', async ({ page }) => {
    await visiting(page, { stats: { ...WELL, food: 1000 }, wellbeing: 'sad' });
    changeNamed(MUSGO, `${CURED}, sad_since = NULL`);
    const ever = await watchFor(page, [LABELS.alreadyCured]);

    await give(page, 'cheer', 3, LABELS.alreadyHappy);

    expect(await ever()).toEqual([]);
  });
});

test.describe('«Reintentar»', () => {
  for (const [how, answer] of [
    ['conflict', failure(409, 'conflict')],
    ['internal', failure(500, 'internal')],
    ['the network fails', null],
  ] as const) {
    test(`E06-REQ-56 (R49): ${how}: sends the same help again, with its focus on its button`, async ({
      page,
    }) => {
      await visiting(page, { stats: WELL });
      const sent = helpsSent(page);
      await refuseHelp(page, answer);

      await helpKey(page, 'clean').click();
      await expect(said(page, LABELS.actionFailed)).toBeVisible();
      await expect(announced(page, LABELS.actionFailed)).toBeAttached();
      await expect(retry(page)).toBeVisible();
      await expectHelps(page, 3);
      await expect(helpOf(page, 'clean'), 'offering it moves no focus (R53)').toBeFocused();
      await retry(page).click();

      await expect(said(page, HELPED.clean)).toBeVisible();
      await expect(retry(page)).toHaveCount(0);
      await expect(page.getByText(LABELS.actionFailed)).toHaveCount(0);
      await expect(helpOf(page, 'clean')).toBeFocused();
      await expectHelps(page, 2);
      expect(sent).toHaveLength(2);
      expect(sent[1]).toEqual(sent[0]);
      expect(helpsWritten(NOA)).toEqual({ uses: 1, facts: 1 });
    });
  }

  test('E06-REQ-56: an answer that is lost: done once, and told on trying again', async ({
    page,
  }) => {
    await visiting(page, sick(MUSGO, { stats: EMPTY, sickHelps: 2 }));
    const sent = helpsSent(page);
    await loseAnswer(page, HELP);

    await helpKey(page, 'feed').click();
    await expect(retry(page)).toBeVisible();
    expect(helpsWritten(NOA), 'the server had done it').toEqual({ uses: 1, facts: 1 });
    await retry(page).click();

    await expect(said(page, LABELS.cured(MUSGO))).toBeVisible();
    await expectHelps(page, 2);
    expect(new Set(sent.map(({ commandId }) => commandId)).size).toBe(1);
    expect(helpsWritten(NOA)).toEqual({ uses: 1, facts: 1 });
  });

  test('E06-REQ-56: 10 s without an answer', async ({ page }) => {
    await page.clock.install();
    await visiting(page, { stats: WELL });
    const sent = helpsSent(page);
    let slow = true;
    await page.route(`**${HELP}`, (route) => (slow ? undefined : route.continue()));
    await helpKey(page, 'feed').click();

    await page.clock.runFor(9000);
    await expect(retry(page)).toHaveCount(0);
    await expect(helpOf(page, 'feed')).toHaveClass(/pressed/);
    await page.clock.runFor(1500);
    await expect(said(page, LABELS.actionFailed)).toBeVisible();
    await expect(retry(page)).toBeVisible();
    await expect(helpOf(page, 'feed'), 'offering it moves no focus (R53)').toBeFocused();
    slow = false;
    await retry(page).click();

    await expect(said(page, HELPED.feed)).toBeVisible();
    expect(sent).toHaveLength(2);
    expect(sent[1]).toEqual(sent[0]);
    expect(helpsWritten(NOA)).toEqual({ uses: 1, facts: 1 });
  });

  test('E06-REQ-56 (R49): it can fail again, and then work', async ({ page }) => {
    await visiting(page, { stats: WELL });
    const sent = helpsSent(page);
    await page.route(`**${HELP}`, (route) => route.fulfill(failure(409, 'conflict')));
    await helpKey(page, 'cheer').click();
    await expect(retry(page)).toBeVisible();
    await retry(page).click();
    await expect.poll(() => sent.length).toBe(2);
    await expect(retry(page)).toBeVisible();
    await page.unroute(`**${HELP}`);

    await retry(page).click();

    await expect(said(page, HELPED.cheer)).toBeVisible();
    expect(new Set(sent.map((one) => JSON.stringify(one))).size).toBe(1);
  });

  test('E06-REQ-56 (R49): choosing another help takes it away, and that one is a new help', async ({
    page,
  }) => {
    await visiting(page, { stats: WELL });
    const sent = helpsSent(page);
    await refuseHelp(page, failure(409, 'conflict'));
    await helpKey(page, 'feed').click();
    await expect(retry(page)).toBeVisible();
    await helpsReady(page);

    await give(page, 'clean', 3);

    await expect(retry(page)).toHaveCount(0);
    await expect(page.getByText(LABELS.actionFailed)).toHaveCount(0);
    expect(sent.map(({ kind }) => kind)).toEqual(['feed', 'clean']);
    expect(sent[1]?.commandId).not.toBe(sent[0]?.commandId);
    expect(helpsWritten(NOA)).toEqual({ uses: 1, facts: 1 });
  });

  test('E06-REQ-56 (R49): the same kind, chosen again and not tried again, is a new one too', async ({
    page,
  }) => {
    await visiting(page, { stats: WELL });
    const sent = helpsSent(page);
    await refuseHelp(page, failure(409, 'conflict'));
    await helpKey(page, 'feed').click();
    await expect(retry(page)).toBeVisible();
    await helpsReady(page);

    await give(page, 'feed', 3);

    await expect(retry(page)).toHaveCount(0);
    expect(new Set(sent.map(({ commandId }) => commandId)).size).toBe(2);
  });
});

test.describe('ruled when the tracks met', () => {
  for (const [what, seed, spend, text] of [
    ['that does not fit', { stats: { ...WELL, food: 7000 } }, false, LABELS.notHungry],
    ['that is spent', { stats: WELL }, true, LABELS.comeBackTomorrow],
  ] as const) {
    test(`E06-REQ-56 (R54): touching one ${what} with «Reintentar» on offer says why, and takes it away`, async ({
      page,
    }) => {
      await visiting(page, seed);
      const sent = helpsSent(page);
      await loseAnswer(page, HELP);
      await helpKey(page, 'clean').click();
      await expect(retry(page)).toBeVisible();
      if (spend) giveUses(NOA, 'help', 3);
      // The help was done, and this read counts it.
      await Promise.all([pageTaken(page), comeBackToTheApp(page)]);
      const left = spend ? 0 : 2;
      await expectHelps(page, left);
      await expect(retry(page), 'a refresh leaves it too').toBeVisible();
      await expect(said(page, LABELS.actionFailed)).toBeVisible();
      await helpsReady(page);

      await give(page, 'feed', left, text);

      await expect(page.getByText(LABELS.actionFailed)).toHaveCount(0);
      await expect(retry(page), 'as in Casa').toHaveCount(0);
      await expect(helpOf(page, 'feed')).toBeFocused();
      await Promise.all([pageTaken(page), comeBackToTheApp(page)]);
      await expect(said(page, text)).toBeVisible();
      await expect(retry(page), 'nor does a refresh bring it back').toHaveCount(0);
      expect(sent, 'saying why sends nothing').toHaveLength(1);
      expect(helpsWritten(NOA).facts, 'one help').toBe(1);
    });
  }

  test('E06-REQ-55 (R57): the one that heals is told too when it is older, and plays nothing', async ({
    page,
  }) => {
    await visiting(page, sick(MUSGO, { stats: EMPTY, sickHelps: 2 }));
    await loseAnswer(page, HELP);
    await helpKey(page, 'feed').click();
    await expect(retry(page)).toBeVisible();
    await Promise.all([pageTaken(page), comeBackToTheApp(page)]);
    await expect(drawn(page, drawing('está bien')).first()).toBeVisible();
    const segments = await watchScene(page);

    await retry(page).click();

    await expect(said(page, LABELS.cured(MUSGO))).toBeVisible();
    await page.waitForTimeout(300);
    expect((await segments()).map(shape)).toEqual(['baby:idle sky-day []']);
    await expectHelps(page, 2);
  });

  test('E06-REQ-55 (R58): what is said stays until the next action, and not until a refresh', async ({
    page,
  }) => {
    await page.clock.install();
    await visiting(page, { stats: { ...WELL, hygiene: 7000 } });
    const pet = button(page, drawing('está bien'));

    for (const [help, left, text] of [
      ['feed', 3, HELPED.feed],
      ['clean', 2, LABELS.alreadyClean],
    ] as const) {
      await give(page, help, left, text);
      await page.clock.runFor(10_000);
      await Promise.all([pageTaken(page), comeBackToTheApp(page)]);
      await expect(said(page, text)).toBeVisible();

      await pet.click();

      await expect(page.getByText(text, { exact: true })).toHaveCount(0);
      await page.clock.runFor(5000);
    }
  });

  test('E06-REQ-55 (R58): another help takes away at once what was said of the last one', async ({
    page,
  }) => {
    await visiting(page, { stats: WELL });
    await give(page, 'feed', 3);
    await helpsReady(page);
    let fail = () => {};
    const failing = new Promise<void>((resolve) => {
      fail = resolve;
    });
    await page.route(`**${HELP}`, async (route) => {
      await failing;
      await route.fulfill(failure(409, 'conflict'));
    });

    await helpKey(page, 'clean', 2).click();

    await expect(page.getByText(HELPED.feed)).toHaveCount(0);
    fail();
    await expect(said(page, LABELS.actionFailed)).toBeVisible();
    await expect(page.getByText(HELPED.feed)).toHaveCount(0);
  });

  test('E06-REQ-56 (R47): refused, and what is read again never comes: the reason after 10 s, without «Reintentar»', async ({
    page,
  }) => {
    await page.clock.install();
    await visiting(page, { stats: WELL });
    await refuseHelp(page, failure(409, 'state_changed', { reason: 'asleep' }));
    const read = page.waitForRequest((request) => PAGE.test(new URL(request.url()).pathname));
    await page.route(PAGE, () => {});
    await helpKey(page, 'feed').click();
    await read;

    await page.clock.runFor(10_500);

    await expect(said(page, LABELS.isAsleep)).toBeVisible();
    await expect(retry(page)).toHaveCount(0);
    await expect(helpOf(page, 'feed')).not.toHaveClass(/pressed/);
  });

  test('E06-REQ-56 (R58): a touch on the pet takes a reason away, and never «Reintentar»', async ({
    page,
  }) => {
    await visiting(page, { stats: { ...WELL, food: 7000 } });
    const pet = button(page, drawing('está bien'));
    await give(page, 'feed', 3, LABELS.notHungry);

    await pet.click();

    await expect(page.getByText(LABELS.notHungry)).toHaveCount(0);
    await refuseHelp(page, failure(409, 'conflict'));
    await helpKey(page, 'clean').click();
    await expect(retry(page)).toBeVisible();

    await pet.click();

    await expect(said(page, LABELS.actionFailed)).toBeVisible();
    await expect(retry(page)).toBeVisible();
  });

  for (const [what, late] of [
    ['a success', undefined],
    ['a refusal', failure(409, 'state_changed', { reason: 'not_needed' })],
    ['that it is not there', failure(404, 'not_found')],
  ] as const) {
    test(`E06-REQ-56 (R59): ${what} that comes after the 10 s changes nothing, and «Reintentar» asks for it`, async ({
      page,
    }) => {
      await page.clock.install();
      await visiting(page, { stats: WELL });
      const sent = helpsSent(page);
      let release = () => {};
      const released = new Promise<void>((resolve) => {
        release = resolve;
      });
      await page.route(
        `**${HELP}`,
        async (route) => {
          const response = late ? undefined : await route.fetch();
          await released;
          await route.fulfill(late ?? { response });
        },
        { times: 1 },
      );
      await helpKey(page, 'feed').click();
      await expect.poll(() => sent.length).toBe(1);
      await page.clock.runFor(10_500);
      await expect(retry(page)).toBeVisible();
      const ever = await watchFor(page, [...RESULTS, ...REASONS]);
      const segments = await watchScene(page);
      const answered = helpAnswered(page);

      release();
      await answered;
      await page.waitForTimeout(300);

      expect(await ever()).toEqual([]);
      expect((await segments()).map(shape)).toEqual(['baby:idle sky-day []']);
      await expectHelps(page, 3);
      await expect(said(page, LABELS.actionFailed)).toBeVisible();
      await retry(page).click();
      await expect(said(page, HELPED.feed)).toBeVisible();
      await expectHelps(page, 2);
      expect(sent[1]).toEqual(sent[0]);
      expect(helpsWritten(NOA)).toEqual({ uses: 1, facts: 1 });
    });
  }

  test('E06-REQ-56 (R62): too many requests say so, with «Reintentar»', async ({ page }) => {
    await visiting(page, { stats: WELL });
    await refuseHelp(page, failure(429, 'rate_limited', { retryAfterSeconds: 60 }));

    await helpKey(page, 'feed').click();

    await expect(page.getByText(LABELS.rateLimited)).toBeVisible();
    await expect(page.getByText(LABELS.actionFailed)).toHaveCount(0);
    await expect(helpOf(page, 'feed')).toBeFocused();
    await retry(page).click();
    await expect(said(page, HELPED.feed)).toBeVisible();
  });

  test('E06-REQ-56 (R63): a reason without a text of its own: «Ha cambiado. Mira otra vez»', async ({
    page,
  }) => {
    await visiting(page, { stats: WELL });
    for (const reason of ['resting', 'too_tired']) {
      await refuseHelp(page, failure(409, 'state_changed', { reason }));
      await give(page, 'feed', 3, LABELS.hasChanged);
      await expect(retry(page)).toHaveCount(0);
      await helpsReady(page);
    }
  });
});

test.describe('what has happened elsewhere', () => {
  test('E06-REQ-53, E06-REQ-56 (R49): the limit spent on another device', async ({ page }) => {
    await visiting(page, { stats: WELL });
    const ever = await watchFor(page, [LABELS.dailyLimit, ...FAILURES, ...RESULTS]);
    giveUses(NOA, 'help', 3);

    await helpKey(page, 'feed').click();

    await expect(said(page, LABELS.comeBackTomorrow)).toBeVisible();
    await expectHelps(page, 0);
    expect(await ever()).toEqual([]);
    expect(storedNamed(MUSGO)).toMatchObject({ version: 1 });
  });

  for (const [what, go] of [
    ['its owner is retired', () => retireProfile(IRIS)],
    ['it goes to rest', () => sendAway(MUSGO)],
  ] as const) {
    test(`E06-REQ-56 (R49): ${what}: Clan, with «Ya no está»`, async ({ page }) => {
      await visiting(page, { stats: WELL });
      const ever = await watchFor(page, [...FAILURES, ...RESULTS]);
      go();

      await helpKey(page, 'feed').click();

      await expect(clanTitle(page)).toBeVisible();
      await expect(said(page, LABELS.gone)).toBeVisible();
      await expect(clanTitle(page)).toBeFocused();
      expect(await ever()).toEqual([]);
      expect(helpsWritten(NOA)).toEqual({ uses: 0, facts: 0 });
    });
  }

  test('E06-REQ-56 (R49, D-E06-12): another profile in another tab: it starts again with them, and says nothing', async ({
    page,
  }) => {
    givePet(NOA, well('Nube'));
    givePet(GIL, well('Cardo'));
    await visiting(page, { stats: WELL });
    await gilEnters(page, GIL);
    const ever = await watchFor(page, [...FAILURES, ...RESULTS, ...REASONS]);
    const answered = helpAnswered(page);

    await helpKey(page, 'feed').click();
    await answered;

    await expect(page.locator('[data-help]')).toHaveCount(0);
    await expect(visitMain(page, MUSGO)).toHaveCount(0);
    // `gilEnters` keeps «Yo» from the tab: that is what fails, and not the help.
    expect((await ever()).filter((text) => !FAILURES.includes(text))).toEqual([]);
    for (const who of [NOA, GIL]) expect(helpsWritten(who), who).toEqual({ uses: 0, facts: 0 });
    expect(storedNamed(MUSGO)).toMatchObject({ version: 1 });
    await page.unroute('**/api/me');
    await retry(page).click();
    await expect(shown(page, petNamed('Cardo'))).toBeVisible();
  });

  test('E06-REQ-56 (R49): the session has ended: the PIN, and back to the visit', async ({
    page,
  }) => {
    givePet(NOA, well('Nube'));
    await visiting(page, { stats: WELL });
    const ever = await watchFor(page, [...FAILURES, ...RESULTS, ...REASONS]);
    closeSessionsOf(NOA);

    await helpKey(page, 'feed').click();

    await expect(button(page, LABELS.erase)).toBeVisible();
    await typePin(page, PIN);
    await expect(visitMain(page, MUSGO)).toBeVisible();
    await expectHelps(page, 3);
    expect(await ever()).toEqual([]);
    expect(helpsWritten(NOA)).toEqual({ uses: 0, facts: 0 });
  });

  for (const [what, held] of [
    ['accepted', undefined],
    ['refused', failure(409, 'state_changed', { reason: 'not_needed' })],
    ['a failure', failure(409, 'conflict')],
    ['that it is not there', failure(404, 'not_found')],
  ] as const) {
    test(`E06-REQ-55 (R51, D-E06-39): the visit is closed before the answer (${what}): nothing is said`, async ({
      page,
    }) => {
      await visiting(page, sick(MUSGO, { stats: EMPTY }));
      let release = () => {};
      const released = new Promise<void>((resolve) => {
        release = resolve;
      });
      await page.route(`**${HELP}`, async (route) => {
        const response = held ? undefined : await route.fetch();
        await released;
        await route.fulfill(held ?? { response });
      });
      const ever = await watchFor(page, [...RESULTS, ...REASONS, ...FAILURES]);
      await helpKey(page, 'feed').click();
      await back(page).click();
      await expect(clanTitle(page)).toBeVisible();
      const answered = helpAnswered(page);

      release();
      await answered;
      await page.waitForTimeout(400);

      await expect(clanTitle(page)).toBeVisible();
      await openVisit(page, card(page, MUSGO), MUSGO);
      await expectHelps(page, held ? 3 : 2);
      // Nor on opening Clan again, which is where «Ya no está» would be said.
      await back(page).click();
      await clanReady(page);
      await openMe(page);
      await reading(page, CLAN, () => back(page).click());
      await expect(clanTitle(page)).toBeVisible();
      await page.waitForTimeout(300);
      expect(await ever(), 'not even the next time').toEqual([]);
    });
  }

  test('E06-REQ-52 (R44): without a connection the three do nothing, and the band says why', async ({
    page,
  }) => {
    await visiting(page, { stats: { ...WELL, food: 7000 } });
    const sent = helpsSent(page);
    const ever = await watchFor(page, [...RESULTS, ...REASONS, ...FAILURES]);
    await page.context().setOffline(true);
    await expectOfflineBand(page);

    for (const help of HELPS) {
      await expectDisabledStyle(helpKey(page, help));
      await touch(helpKey(page, help));
      await helpKey(page, help).press('Enter');
    }
    await page.waitForTimeout(300);

    expect(sent).toEqual([]);
    expect(await ever()).toEqual([]);
    await page.context().setOffline(false);
    await expect(helpKey(page, 'clean')).toHaveAttribute('aria-disabled', 'false');
    await give(page, 'clean', 3);
  });
});

test.describe('which answer counts (R51)', () => {
  const older = (body: HelpAnswer, changes: { version: number; serverNow: number }) => ({
    ...body,
    serverNow: changes.serverNow,
    carogotchi: { ...body.carogotchi, wellbeing: 'sick', version: changes.version },
    interactions: { ...body.interactions, help: { ...body.interactions.help, used: 3 } },
  });

  for (const [what, change] of [
    ['a lower `version`', (now: number) => ({ version: 1, serverNow: now + 60_000 })],
    [
      'the same one and an earlier instant',
      (now: number) => ({ version: 2, serverNow: now - 60_000 }),
    ],
  ] as const) {
    test(`E06-REQ-55 (R51): with ${what} it changes nothing on the screen, though its result is said`, async ({
      page,
    }) => {
      givePet(IRIS, { name: MUSGO, stats: WELL });
      // The screen shows its version 2, and the help leaves it with the 3.
      changeNamed(MUSGO, 'food = 4000');
      await atClan(page);
      await openMusgo(page);
      const now = Date.now();
      await alterHelp(page, (body) => older(body, change(now)));
      const segments = await watchScene(page);

      await give(page, 'feed', 3);

      await page.waitForTimeout(300);
      expect((await segments()).map(shape), 'and it plays nothing (R57)').toEqual([
        'baby:idle sky-day []',
      ]);
      await expectHelps(page, 3);
      await expect(drawn(page, drawing('está bien')).first()).toBeVisible();
    });
  }

  test('E06-REQ-55 (R51): a read that left before the help does not undo what it answered', async ({
    page,
  }) => {
    await visiting(page, { stats: WELL });
    let release = () => {};
    const released = new Promise<void>((resolve) => {
      release = resolve;
    });
    let reads = 0;
    await page.route(PAGE, async (route) => {
      const response = await route.fetch();
      reads += 1;
      await released;
      await route.fulfill({ response }).catch(() => {});
    });
    await comeBackToTheApp(page);
    await expect.poll(() => reads).toBeGreaterThan(0);

    await give(page, 'feed', 3);
    await expectHelps(page, 2);
    release();
    await page.waitForTimeout(500);

    await expectHelps(page, 2);
  });

  test('E06-REQ-55 (R51): the owner stays, who is not in the answer', async ({ page }) => {
    await visiting(page, { stats: WELL });

    await give(page, 'feed', 3);

    await expect(
      visitMain(page, MUSGO).getByText(LABELS.ofOwnerAndFamily(IRIS, OTHER_FAMILY.name), {
        exact: true,
      }),
    ).toBeVisible();
    await expect(drawn(page, drawing('está bien')).first()).toBeVisible();
    await expect(visitMain(page, MUSGO).locator('.avatar')).toHaveCount(1);
  });
});

test.describe('two quick touches (R50, D-E06-34, D-E06-56)', () => {
  test('E06-REQ-52: a double one sends one help', async ({ page }) => {
    await visiting(page, sick(MUSGO, { stats: EMPTY }));
    const sent = helpsSent(page);

    await helpKey(page, 'feed').dblclick();
    await expect(said(page, HELPED.feed)).toBeVisible();
    await page.waitForTimeout(600);

    expect(sent).toHaveLength(1);
    expect(helpsWritten(NOA)).toEqual({ uses: 1, facts: 1 });
    await expectHelps(page, 2);
  });

  const REFUSAL = failure(409, 'state_changed', { reason: 'not_needed' });
  for (const [what, answer, text] of [
    ['accepted', undefined, HELPED.feed],
    ['refused', REFUSAL, LABELS.notHungry],
    ['the limit', failure(409, 'daily_limit_reached'), LABELS.comeBackTomorrow],
    ['a failure', failure(409, 'conflict'), LABELS.actionFailed],
    ['the network fails', null, LABELS.actionFailed],
  ] as const) {
    test(`E06-REQ-52: after an answer (${what}) neither the three nor the bar take a touch for 400 ms`, async ({
      page,
    }) => {
      await page.clock.install();
      await visiting(page, sick(MUSGO, { stats: EMPTY }));
      const sent = helpsSent(page);
      if (answer !== undefined) await refuseHelp(page, answer);
      await stopTheClock(page);
      await helpKey(page, 'feed').click();
      await untilSaid(page, text);
      const left = answer === undefined ? 2 : 3;

      await touchesInVain(page, [...HELPS.map((help) => helpKey(page, help, left)), clanTab(page)]);
      // Less than what is left of the 400 ms, also if `untilSaid` has moved the clock a few steps.
      await page.clock.runFor(200);
      for (const help of HELPS) await touch(helpKey(page, help, left));
      await homeTab(page).click();
      expect(sent).toHaveLength(1);
      await expect(visitMain(page, MUSGO)).toBeVisible();

      await page.clock.runFor(HOLD_MS);
      await helpKey(page, 'clean', left).click();
      await expect.poll(() => sent.length).toBe(2);
    });
  }

  test('E06-REQ-52: the time counts from the answer, and not from the touch', async ({ page }) => {
    await page.clock.install();
    await visiting(page, sick(MUSGO, { stats: EMPTY }));
    const sent = helpsSent(page);
    const answer = await holdOne(page, HELP, { server: true });
    await stopTheClock(page);
    await helpKey(page, 'feed').click();
    await answer.reached;
    await page.clock.runFor(2000);
    answer.release();
    await untilSaid(page, HELPED.feed);

    await touch(helpKey(page, 'clean', 2));

    await page.clock.runFor(100);
    expect(sent).toHaveLength(1);
  });

  test('E06-REQ-52 (D-E06-56): after a refusal it counts from when the visit has been read again', async ({
    page,
  }) => {
    await page.clock.install();
    await visiting(page, { stats: WELL });
    const sent = helpsSent(page);
    await refuseHelp(page, failure(409, 'state_changed', { reason: 'not_needed' }));
    const read = await holdOne(page, `/api/carogotchis/${petIdNamed(MUSGO)}`, { server: true });
    await stopTheClock(page);
    await helpKey(page, 'feed').click();
    await read.reached;
    await page.clock.runFor(2000);
    read.release();
    await untilSaid(page, LABELS.notHungry);

    await helpKey(page, 'clean').click();
    await homeTab(page).click();

    await page.clock.runFor(100);
    expect(sent).toHaveLength(1);
    await expect(visitMain(page, MUSGO)).toBeVisible();
  });

  test('E06-REQ-52 (R50): the bar waits after «Ya no está» too, and not while there is no answer', async ({
    page,
  }) => {
    await page.clock.install();
    await visiting(page, { stats: WELL });
    await refuseHelp(page, failure(404, 'not_found'));
    await stopTheClock(page);
    await helpKey(page, 'feed').click();
    await untilSaid(page, LABELS.gone);
    await homeTab(page).click();
    await page.clock.runFor(100);
    await expect(clanTitle(page)).toBeVisible();
    await page.clock.resume();
    await helpsReady(page);

    await openVisit(page, listed(page, petNamed(MUSGO)), MUSGO);
    await helpsReady(page);
    await stopTheClock(page);
    await page.route(`**${HELP}`, () => {});
    await helpKey(page, 'feed').click();
    await homeTab(page).click();
    await page.clock.runFor(100);
    await expect(visitMain(page, MUSGO)).toHaveCount(0);
  });

  test('E06-REQ-52 (R56): nor for 400 ms after 10 s without an answer, but the keyboard does not wait', async ({
    page,
  }) => {
    await page.clock.install();
    await visiting(page, sick(MUSGO, { stats: EMPTY }));
    const sent = helpsSent(page);
    await page.route(`**${HELP}`, () => {});
    await stopTheClock(page);
    await helpKey(page, 'feed').click();
    await expect.poll(() => sent.length).toBe(1);
    await page.clock.runFor(9900);
    await expect(retry(page)).toHaveCount(0);
    await untilSaid(page, LABELS.actionFailed);

    for (const help of HELPS) await touch(helpKey(page, help));
    await clanTab(page).click();
    await page.clock.runFor(200);
    for (const help of HELPS) await touch(helpKey(page, help));
    await homeTab(page).click();
    expect(sent).toHaveLength(1);
    await expect(visitMain(page, MUSGO)).toBeVisible();

    await helpKey(page, 'clean').focus();
    await page.keyboard.press('Enter');
    await expect.poll(() => sent.length).toBe(2);
  });

  test('E06-REQ-52: the keyboard never waits', async ({ page }) => {
    await page.clock.install();
    await visiting(page, sick(MUSGO, { stats: EMPTY }));
    const sent = helpsSent(page);
    await stopTheClock(page);
    await helpKey(page, 'feed').focus();
    await page.keyboard.press('Enter');
    await untilSaid(page, HELPED.feed);

    await helpKey(page, 'clean', 2).focus();
    await page.keyboard.press('Enter');
    await untilSaid(page, HELPED.clean);

    expect(sent.map(({ kind }) => kind)).toEqual(['feed', 'clean']);
    await clanTab(page).focus();
    await page.keyboard.press('Enter');
    await expect(clanTitle(page)).toBeVisible();
  });

  test('E06-REQ-56: a reason that is said without sending holds nothing', async ({ page }) => {
    await page.clock.install();
    await visiting(page, { stats: { ...WELL, food: 7000 } });
    const sent = helpsSent(page);
    await stopTheClock(page);
    await touch(helpKey(page, 'feed'));
    await untilSaid(page, LABELS.notHungry);

    await helpKey(page, 'clean').click();

    await expect.poll(() => sent.length).toBe(1);
  });
});

test.describe('layout', () => {
  for (const [width, height] of SIZES) {
    test(`E06-REQ-52, E06-REQ-53: at ${width}×${height}, with uses, with one that does not fit and without uses`, {
      tag: '@desktop',
    }, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await visiting(page, { stats: { ...WELL, hygiene: 7000 } });

      for (const left of [3, 0]) {
        if (!left) {
          giveUses(NOA, 'help', 3);
          await Promise.all([pageTaken(page), comeBackToTheApp(page)]);
        }
        await expectHelps(page, left);
        await expectRoom(page);
        expect(await sidewaysScroll(page)).toBeLessThanOrEqual(0);
        const boxes = [];
        for (const help of HELPS) {
          const key = helpKey(page, help, left);
          await bringIntoView(key);
          await expectInSight(key);
          const box = await boxOf(key);
          expect(box.height).toBeGreaterThanOrEqual(64);
          boxes.push(box);

          const lines = await expectWritten(key, LABELS.helps[help]);
          expect(lines.length, 'no word is broken').toBeLessThanOrEqual(
            LABELS.helps[help].split(' ').length,
          );
          const icon = key.locator('svg').first();
          expect(await drawingOf(icon, 16)).toEqual(drawnInDesign(`help-${help}`));
          const its = await boxOf(icon);
          expect(its).toMatchObject({ width: 32, height: 32 });
          expect(its.y + its.height, 'over its word').toBeLessThanOrEqual(
            Math.min(...lines.map(({ top }) => top)) + 1,
          );
          await expect(key.locator('svg')).toHaveCount(left ? 1 : 2);
        }
        // All of them are measured from the same scroll: three columns of a width, or one.
        const petTop = (await boxOf(page.locator('.pet-screen'))).y;
        const places = [];
        for (const help of HELPS) places.push(await boxOf(helpKey(page, help, left)));
        const inRow = new Set(places.map(({ y }) => Math.round(y))).size === 1;
        const inColumn = new Set(places.map(({ x }) => Math.round(x))).size === 1;
        expect(inRow || inColumn, JSON.stringify(places)).toBe(true);
        const widths = places.map((place) => place.width);
        expect(Math.max(...widths) - Math.min(...widths)).toBeLessThanOrEqual(1);
        await expectApart(helpKey(page, 'feed', left), [
          helpKey(page, 'clean', left),
          helpKey(page, 'cheer', left),
        ]);
        await expectApart(helpKey(page, 'clean', left), [helpKey(page, 'cheer', left)]);

        // Under «Ayudas de hoy», which has none inside, and over the other three buttons.
        const bottom = Math.max(...places.map(({ y, height: its }) => y + its));
        const uses = await boxOf(row(page, 'help'));
        expect(uses.y + uses.height).toBeLessThanOrEqual(places[0]?.y as number);
        for (const kind of SEND_KEYS) {
          await expect(sendOf(page, kind)).toBeVisible();
          expect((await boxOf(sendOf(page, kind))).y).toBeGreaterThanOrEqual(bottom);
        }
        // What is said goes between them, and moves no button (R64).
        await helpsReady(page);
        await touch(helpKey(page, 'clean', left));
        const told = said(page, left ? LABELS.alreadyClean : LABELS.comeBackTomorrow);
        await expect(told).toBeVisible();
        const top = await boxOf(helpKey(page, 'feed', left));
        const its = await boxOf(told);
        const end = await boxOf(helpKey(page, 'cheer', left));
        expect(its.y).toBeGreaterThanOrEqual(end.y + end.height);
        for (const kind of SEND_KEYS) {
          expect((await boxOf(sendOf(page, kind))).y).toBeGreaterThanOrEqual(its.y + its.height);
        }
        const pet = await boxOf(page.locator('.pet-screen'));
        expect(top.y - pet.y, 'nothing has moved').toBeCloseTo(
          (places[0]?.y as number) - petTop,
          0,
        );
        await expect(row(page, 'help').getByRole('button')).toHaveCount(0);
      }
      await scrollDown(page);
      await expectInSight(sendOf(page, 'emote'));
      await expectApart(tabBar(page), [sendOf(page, 'emote')]);
      await expectInSight(sendOf(page, 'date'));
      await expectApart(tabBar(page), [sendOf(page, 'date')]);
    });
  }

  for (const [width, height] of SIZES) {
    test(`E06-REQ-55, E06-REQ-56: at ${width}×${height}, what is said of a help is in view, and so is «Reintentar»`, {
      tag: '@desktop',
    }, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await visiting(page, { stats: { ...WELL, food: 7000 } });

      // At the very top of the window: what is over the buttons is out of it.
      const toTheTop = (help: Help) =>
        helpOf(page, help).evaluate((element) =>
          element.scrollIntoView({ block: 'start', behavior: 'instant' }),
        );
      await toTheTop('cheer');
      await helpKey(page, 'cheer').click();
      await expectInSight(said(page, HELPED.cheer));
      await helpsReady(page);
      await toTheTop('feed');
      await touch(helpKey(page, 'feed', 2));
      await expectInSight(said(page, LABELS.notHungry));
      await refuseHelp(page, failure(409, 'conflict'));
      await toTheTop('clean');
      await helpKey(page, 'clean', 2).click();
      await expect(retry(page)).toBeVisible();
      await expectInSight(retry(page));
      expect(await sidewaysScroll(page)).toBeLessThanOrEqual(0);

      // And from just over the bar: nothing of what comes under the buttons is in the window.
      await helpsReady(page);
      await refuseHelp(page, failure(409, 'conflict'));
      await helpOf(page, 'clean').evaluate((element) => {
        const bar = document.querySelector('.tab-bar')?.getBoundingClientRect().top ?? 0;
        window.scrollBy({
          top: element.getBoundingClientRect().bottom - bar + 4,
          behavior: 'instant',
        });
      });
      await helpKey(page, 'clean', 2).click();
      await expect(retry(page)).toBeVisible();
      await expect(retry(page)).toHaveAttribute('aria-disabled', 'false');
      await expectInSight(retry(page));
    });
  }

  test('E06-REQ-52 (R44): in one column where a word does not fit in two lines', async ({
    page,
  }) => {
    await visiting(page, { stats: WELL });
    const columns = async () => {
      const places = [];
      for (const help of HELPS) places.push(await boxOf(helpKey(page, help)));
      return new Set(places.map(({ x }) => Math.round(x))).size;
    };
    expect(await columns()).toBe(3);

    // Letters twice as big: a width that no window that counts has.
    await page.evaluate(() => {
      document.documentElement.style.fontSize = '200%';
    });

    await expect.poll(columns).toBe(1);
    expect(await sidewaysScroll(page)).toBeLessThanOrEqual(0);
  });

  test('E06-REQ-52, E06-REQ-53: with forced colours, one that can be used, one that cannot and one that is spent', {
    tag: '@desktop',
  }, async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await visiting(page, { stats: { ...WELL, hygiene: 7000 } });
    const lines = (help: Help) => linesLeft(helpOf(page, help));

    const usable = await lines('feed');
    expect(await lines('cheer')).toBe(usable);
    expect(await lines('clean'), 'what cannot be done').not.toBe(usable);
    giveUses(NOA, 'help', 3);
    await Promise.all([pageTaken(page), comeBackToTheApp(page)]);
    await expectHelps(page, 0);

    for (const help of HELPS) {
      expect(await lines(help)).not.toBe(usable);
      const key = helpKey(page, help, 0);
      await expectWritten(key, LABELS.tomorrow);
      await expect(key.locator('svg').nth(1)).toBeVisible();
    }
  });
});

test.describe('focus', () => {
  test('E06-REQ-52, E06-REQ-56 (R52): with the keyboard: the order, a help, a reason, and «Reintentar»', {
    tag: '@desktop',
  }, async ({ page }) => {
    await visiting(page, { stats: { ...WELL, hygiene: 7000 } });
    await expect(back(page)).toBeFocused();
    const order = [
      button(page, drawing('está bien')),
      ...HELPS.map((help) => helpKey(page, help)),
      sendKey(page, 'gift'),
      sendKey(page, 'date'),
      sendKey(page, 'emote'),
      homeTab(page),
    ];
    for (const next of order) {
      await page.keyboard.press('Tab');
      await expect(next).toBeFocused();
      // That of the drawing goes around its whole sky (R385).
      const ring = next === order[0] ? scene(page) : next;
      await expect(ring, 'its ring is seen').toHaveCSS('outline-style', 'solid');
      await expectInSight(next);
    }
    for (const next of order.toReversed().slice(1)) {
      await page.keyboard.press('Shift+Tab');
      await expect(next).toBeFocused();
    }

    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await expect(said(page, HELPED.feed)).toBeVisible();
    await expect(helpKey(page, 'feed', 2)).toBeFocused();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Space');
    await expect(said(page, LABELS.alreadyClean)).toBeVisible();
    await expect(helpKey(page, 'clean', 2)).toBeFocused();
    await page.keyboard.press('Tab');
    await refuseHelp(page, failure(409, 'conflict'));
    await page.keyboard.press('Space');
    await expect(retry(page)).toBeVisible();
    await retry(page).focus();
    await page.keyboard.press('Enter');

    await expect(said(page, HELPED.cheer)).toBeVisible();
    await expect(helpKey(page, 'cheer', 1)).toBeFocused();
    expect(helpsWritten(NOA)).toEqual({ uses: 2, facts: 2 });
  });

  test('E06-REQ-55 (R52): neither an answer, a refusal nor a refresh moves it', async ({
    page,
  }) => {
    await visiting(page, { stats: WELL });
    const key = helpOf(page, 'cheer');
    await key.focus();
    const answer = await holdOne(page, HELP, { server: true });
    await page.keyboard.press('Enter');
    await answer.reached;
    await expect(key, 'while it waits').toBeFocused();
    answer.release();
    await expect(said(page, HELPED.cheer)).toBeVisible();
    await expect(key).toBeFocused();

    changeNamed(MUSGO, 'happiness = 7200');
    await page.keyboard.press('Enter');
    await expect(said(page, LABELS.alreadyHappy)).toBeVisible();
    await expect(key).toBeFocused();

    giveUses(NOA, 'help', 3);
    await Promise.all([pageTaken(page), comeBackToTheApp(page)]);
    await expectHelps(page, 0);
    await expect(key).toBeFocused();
  });
});

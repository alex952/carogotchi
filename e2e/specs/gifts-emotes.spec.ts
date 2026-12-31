/**
 * Story 6.3: a Member gives an item to the Carogotchi of another and sends it an Emote. Screens and the
 * list of tests in `apps/api/test/CONTRACTS-6.3.md`; steps and Families in `support/social.ts`; texts in
 * `support/labels.ts`. «Regalar» of Mochila is here too.
 */
import { announced, failure, LIST, loseAnswer, retry, said } from '../support/adoption';
import {
  alterNext,
  backpack,
  backpackTab,
  clanTab,
  drawingOf,
  expectApart,
  expectThreeSeconds,
  homeTab,
  ITEMS,
  ITEMS_PATH,
  type Item,
  itemOf,
  itemSheet,
  listenFor,
  newsTab,
  openBackpack,
  openSheet,
  stopTheClock,
  tabBar,
  tile,
  untilSaid,
  watchFor,
} from '../support/backpack';
import { everyWord, reading } from '../support/carodex';
import { freshClanAdmin } from '../support/clan';
import { useOwnAddress } from '../support/client';
import { bringIntoView, drawnInDesign, saidOutside, shown, touch } from '../support/collection';
import {
  addFamily,
  addMembers,
  giveItems,
  givePet,
  giveUses,
  markAsSeen,
  type PetSeed,
  removeFamily,
  retireProfile,
} from '../support/database';
import { button, typePin } from '../support/entry';
import { expectDisabledStyle, expectOfflineBand } from '../support/entry-notices';
import { expectUncut, scrollDown, sidewaysScroll } from '../support/families';
import { approvedDateIcon } from '../support/friendship';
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
  altering,
  askToGive,
  asleep,
  atClan,
  back,
  boxOf,
  card,
  changeNamed,
  clanReady,
  clanTitle,
  closeOf,
  drawn,
  EMOTE,
  EMOTES,
  emoteOption,
  emoteSheet,
  enter,
  expectHelps,
  expectUses,
  expectWritten,
  FAMILY,
  families,
  forgetUses,
  GIFT,
  GIL,
  giftOption,
  giftQuestion,
  giftRows,
  giftSheet,
  giveKey,
  HELP,
  HELPS,
  HOLD_MS,
  helpKey,
  helpOf,
  helpsReady,
  helpsSent,
  helpsWritten,
  IRIS,
  linesLeft,
  listed,
  memberIdOf,
  NOA,
  OTHER_FAMILY,
  openClan,
  openSends,
  openVisit,
  PAGE,
  PATHS,
  PIN,
  pageTaken,
  petIdNamed,
  petNamed,
  refuseHelp,
  refuseKey,
  refuseSend,
  requestsOf,
  row,
  SEND_KEYS,
  SENDS,
  type Send,
  SIZES,
  sendAnswered,
  sendAway,
  sendKey,
  sendOf,
  sendsOf,
  sendsWritten,
  sessionsOf,
  sheetOf,
  sick,
  spentKeys,
  squares,
  storedNamed,
  unfold,
  visitMain,
  WORDS,
  well,
} from '../support/social';
import { expect, type Locator, type Page, test } from '../support/test';
import {
  ALL_NINE,
  closeSessionsOf,
  countArrivals,
  expectFocusKept,
  expectNothingBehind,
  gilEnters,
  readsOf,
  storedStack,
  untilThere,
  useButton,
} from '../support/use-items';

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
/** It takes any food, and is neither sad nor sick. */
const HUNGRY = { food: 2000, hygiene: 4000, happiness: 4000, energy: 4000 };
const FULL = { food: 7200, hygiene: 7200, happiness: 7200, energy: 7200 };
const CURED = "food = 7200, hygiene = 7200, happiness = 7200, energy = 7200, wellbeing = 'well'";
const ofKind = (kind: Item['kind']) => ITEMS.filter((item) => item.kind === kind) as [Item, Item];
const [FOOD, OTHER_FOOD] = ofKind('food');
const [TOY] = ofKind('toy');
const [MEDICINE] = ofKind('medicine');
/** One of each kind, with another quantity each. */
const SOME = { [FOOD.id]: 3, [TOY.id]: 2, [MEDICINE.id]: 4 };
const [HOLA] = EMOTES as [(typeof EMOTES)[number]];

const LIVE = '[aria-live="polite"], [role="status"], [role="log"], output';
const SENT = { gift: LABELS.giftSent, emote: LABELS.emoteSent } as const;
const RESULTS = [LABELS.giftSent, LABELS.emoteSent, LABELS.cured(MUSGO)];
const REASONS = [
  LABELS.alreadyCured,
  LABELS.noneLeft,
  LABELS.hasChanged,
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

/** The visit of the only one that Iris has, by Noa with those items. */
async function visiting(page: Page, seed: PetSeed, items: Record<string, number> = SOME) {
  givePet(IRIS, { name: MUSGO, ...seed });
  giveItems(NOA, items);
  await atClan(page);
  await openMusgo(page);
}

async function openMusgo(page: Page) {
  await unfold(page, OTHER_FAMILY.name, IRIS);
  await openVisit(page, families(page).getByRole('button', { name: MUSGO }).first(), MUSGO);
}

async function visitingAnEgg(page: Page) {
  givePet(IRIS, { warmth: 3 });
  giveItems(NOA, SOME);
  await atClan(page);
  await unfold(page, OTHER_FAMILY.name, IRIS);
  await openVisit(page, listed(page, LABELS.egg), LABELS.egg);
}

const stackOf = (item: Item, member = NOA) => storedStack(member, item)?.quantity;
const dialogs = (page: Page) => page.getByRole('dialog').or(page.getByRole('alertdialog'));

/** The page says it, to who looks and to who listens, and nothing is open any more. */
async function expectSaid(page: Page, text: string) {
  await expect(said(page, text)).toBeVisible();
  await expect(announced(page, text)).toBeAttached();
  await expect(dialogs(page)).toHaveCount(0);
}

/** From the visit until the gift is on its way. */
async function give(page: Page, item: Item, quantity: number) {
  await askToGive(page, item, quantity, MUSGO);
  await giveKey(page, item, MUSGO).click();
}

async function sendEmote(page: Page, { name } = HOLA, left = 5) {
  await openSends(page, 'emote', left);
  await letGo(page);
  await emoteOption(page, name).click();
}

/** Until what has just opened takes a touch. Nothing on the page shows it. */
const letGo = (page: Page) => page.waitForTimeout(HOLD_MS + 100);

/** Either of the two, from the visit until it is on its way. */
const act = (page: Page, kind: Send) => (kind === 'gift' ? give(page, FOOD, 3) : sendEmote(page));

/** The visit is read again, as when somebody comes back to the app. */
const refresh = (page: Page) => Promise.all([pageTaken(page), comeBackToTheApp(page)]);

test('E06-REQ-84, E06-REQ-88: a medicine given to a sick one of another Family heals it and spends the item', {
  tag: '@ci',
}, async ({ page }) => {
  givePet(IRIS, sick(MUSGO, { stats: EMPTY }));
  giveItems(NOA, SOME);
  await atClan(page);
  await openVisit(page, card(page, MUSGO), MUSGO);
  await expectUses(page, 'gift', 1, 1);

  await give(page, MEDICINE, 4);

  await expectSaid(page, LABELS.giftSent);
  await expectSaid(page, LABELS.cured(MUSGO));
  await expect(page.getByText(LABELS.giftSent)).toHaveCount(0);
  await expectUses(page, 'gift', 0, 1);
  await expect(drawn(page, drawing('está bien')).first()).toBeVisible();
  const { healFloor } = MEDICINE.effect;
  expect(storedNamed(MUSGO)).toMatchObject({
    ...{ food: healFloor, hygiene: healFloor, happiness: healFloor, energy: healFloor },
    wellbeing: 'well',
    version: 2,
  });
  expect(stackOf(MEDICINE)).toBe(3);
  expect(sendsWritten(NOA, 'gift')).toEqual({ uses: 1, facts: 1 });
  expect(sessionsOf(IRIS), 'its owner has never entered').toBe(0);
  await openBackpack(page);
  await expect(tile(page, MEDICINE, 3)).toBeVisible();
});

test.describe('the three buttons', () => {
  test('E06-REQ-79 (R111): with uses left, without them and with the last one', async ({
    page,
  }) => {
    await visiting(page, { stats: HUNGRY });
    await expectUses(page, 'gift', 1, 1);
    await expectUses(page, 'date', 1, 1);
    await expectUses(page, 'emote', 5, 5);
    await expect(page.locator('[data-interaction]')).toHaveCount(3);
    for (const kind of SEND_KEYS) {
      // The name says it: the words of 6.1 for the squares are not heard any more.
      expect(await sendOf(page, kind).ariaSnapshot()).not.toMatch(/ de \d/);
    }

    giveUses(NOA, 'emote', 4);
    await refresh(page);
    await expectUses(page, 'emote', 1, 5);
    await expectUses(page, 'gift', 1, 1);
    await expect(spentKeys(page)).toHaveCount(0);

    await sendEmote(page, HOLA, 1);
    await expectSaid(page, LABELS.emoteSent);
    await expectUses(page, 'emote', 0, 5);
    await expect(spentKeys(page)).toHaveCount(1);
  });

  for (const kind of SENDS) {
    test(`E06-REQ-79 (R111): «${WORDS[kind]}» without uses: the moon and «Mañana», and it says «Vuelve mañana» without a sheet`, async ({
      page,
    }) => {
      // More than there are, too.
      giveUses(NOA, kind, kind === 'gift' ? 1 : 7);
      await visiting(page, { stats: HUNGRY });
      const { posts } = requestsOf(page);
      const ever = await watchFor(page, [LABELS.dailyLimit, ...FAILURES]);
      const key = sendKey(page, kind, 0);

      await expectUses(page, kind, 0, kind === 'gift' ? 1 : 5);
      await expectDisabledStyle(key);
      const moon = key.locator('svg').nth(1);
      expect(await drawingOf(moon, 16)).toEqual(drawnInDesign('moon'));
      expect(await boxOf(moon)).toMatchObject({ width: 16, height: 16 });
      await expect(page.getByText(LABELS.comeBackTomorrow, { exact: true })).toHaveCount(0);

      await touch(key);
      await expectSaid(page, LABELS.comeBackTomorrow);
      await key.focus();
      await page.keyboard.press('Enter');
      await page.waitForTimeout(300);

      await expectSaid(page, LABELS.comeBackTomorrow);
      await expect(key).toBeFocused();
      expect(posts()).toEqual([]);
      expect(await ever()).toEqual([]);
      const other = kind === 'gift' ? 'emote' : 'gift';
      await expectUses(page, other, other === 'gift' ? 1 : 5, other === 'gift' ? 1 : 5);
      await openSends(page, other);
    });
  }

  test('E06-REQ-79: in an egg, «Emote» alone, which is sent', async ({ page }) => {
    await visitingAnEgg(page);
    const sent = sendsOf(page, 'emote');

    await expect(sendOf(page, 'gift')).toHaveCount(0);
    await expect(page.getByText(LABELS.giftRow, { exact: true })).toHaveCount(0);
    // Nor «Cita», nor the card «Amistad» (R170, R174).
    await expect(sendOf(page, 'date')).toHaveCount(0);
    await expect(page.getByText(LABELS.dateRow, { exact: true })).toHaveCount(0);
    await expect(page.getByRole('meter')).toHaveCount(0);
    await expectUses(page, 'emote', 5, 5);
    await sendEmote(page);

    await expectSaid(page, LABELS.emoteSent);
    // R112: over «Emote», which is where the only button is.
    const [message, key] = [
      await boxOf(said(page, LABELS.emoteSent)),
      await boxOf(sendOf(page, 'emote')),
    ];
    expect(message.y + message.height).toBeLessThanOrEqual(key.y);
    expect(sent).toHaveLength(1);
    expect(sendsWritten(NOA, 'emote')).toEqual({ uses: 1, facts: 1 });
  });

  test('E06-REQ-79 (R111): «Regalo» opens with one that sleeps, and with nothing that can be given', async ({
    page,
  }) => {
    givePet(IRIS, asleep(MUSGO));
    giveItems(NOA, { [FOOD.id]: 1, [MEDICINE.id]: 1 });
    await atClan(page);
    await openMusgo(page);

    await expect(sendKey(page, 'gift')).toHaveAttribute('aria-disabled', 'false');
    await openSends(page, 'gift');

    await expect(giftOption(page, FOOD, 1, LABELS.isAsleep)).toBeVisible();
    await expect(giftOption(page, MEDICINE, 1, LABELS.isHealthy)).toBeVisible();
    await expect(closeOf(page, 'gift'), 'there is no row to give').toBeFocused();
  });

  test('E06-REQ-86, E07-REQ-31 (R111, R115, R174, R202): their icons, and those of the six, are those of DESIGN.md or, of «Cita», the approved one', async ({
    page,
  }) => {
    await visiting(page, { stats: HUNGRY });

    for (const kind of SEND_KEYS) {
      await expect(sendOf(page, kind)).toBeVisible();
      const icon = sendOf(page, kind).locator('svg').first();
      const drawn = kind === 'date' ? approvedDateIcon() : drawnInDesign(kind);
      expect(await drawingOf(icon, 16)).toEqual(drawn);
      expect(await boxOf(icon)).toMatchObject({ width: 32, height: 32 });
      await expect(sendOf(page, kind).locator('svg')).toHaveCount(1);
    }
    await openSends(page, 'emote');
    for (const { id, name } of EMOTES) {
      const icon = emoteOption(page, name).locator('svg');
      expect(await drawingOf(icon, 16), id).toEqual(drawnInDesign(`emote-${id}`));
      expect(await boxOf(icon)).toMatchObject({ width: 48, height: 48 });
    }
  });
});

/** Every row, with its name; those with a reason cannot be given. */
async function expectRows(
  page: Page,
  held: Readonly<Record<string, number>>,
  reasons: Partial<Record<Item['kind'], string>>,
) {
  const kept = ITEMS.filter(({ id }) => held[id]);
  await expect(giftRows(page)).toHaveCount(kept.length);
  for (const [at, item] of kept.entries()) {
    const reason = reasons[item.kind];
    const name = LABELS.itemTile(item.name, held[item.id] as number);
    const one = giftRows(page).nth(at);
    await expect(one).toHaveAccessibleName(reason ? LABELS.giftOff(name, reason) : name);
    if (reason) {
      await expect(one).toHaveAttribute('aria-disabled', 'true');
      await expectWritten(one, reason);
    } else {
      await expect(one).not.toHaveAttribute('aria-disabled', 'true');
      for (const no of [LABELS.notHungry, LABELS.isAsleep, LABELS.isHealthy]) {
        await expect(one.getByText(no)).toHaveCount(0);
      }
    }
  }
}

test.describe('«Elige un regalo»', () => {
  const CASES: readonly [string, PetSeed, Partial<Record<Item['kind'], string>>][] = [
    ['awake and hungry', { stats: HUNGRY }, { medicine: LABELS.isHealthy }],
    [
      'awake, with Comida at 5',
      { stats: { ...HUNGRY, food: 7000 } },
      { food: LABELS.notHungry, medicine: LABELS.isHealthy },
    ],
    [
      // Its meter shows 4, and only its owner can fill the fifth segment (R127).
      'awake, with Comida as far as others can take it',
      { stats: { ...HUNGRY, food: 5760 } },
      { food: LABELS.notHungry, medicine: LABELS.isHealthy },
    ],
    ['sick', sick(MUSGO), {}],
    [
      // `help.kinds` says `ok` of it: the reason comes from the view.
      'sick, with Comida at 5',
      sick(MUSGO, { stats: { ...HUNGRY, food: 7000, energy: 0 } }),
      { food: LABELS.notHungry },
    ],
    [
      'asleep, with Comida at 5',
      asleep(MUSGO, { stats: { ...FULL, energy: 100 } }),
      { food: LABELS.isAsleep, medicine: LABELS.isHealthy },
    ],
    [
      'asleep and sick',
      asleep(MUSGO, { stats: { ...HUNGRY, food: 0, energy: 100 }, wellbeing: 'sick' }),
      { food: LABELS.isAsleep },
    ],
  ];

  for (const [what, seed, reasons] of CASES) {
    test(`E06-REQ-80 (R113): one ${what}: the nine in the order of Mochila, and why some cannot be given`, async ({
      page,
    }) => {
      await visiting(page, seed, ALL_NINE);
      const { posts } = requestsOf(page);
      const sheet = await openSends(page, 'gift');

      await expectRows(page, ALL_NINE, reasons);
      for (const [at, item] of ITEMS.entries()) {
        const one = giftRows(page).nth(at);
        const icon = one.locator('svg').first();
        expect(await boxOf(icon)).toMatchObject({ width: 32, height: 32 });
        await expectWritten(one, item.name);
        await expect(one.getByText(String(at + 1), { exact: true })).toBeVisible();
      }
      const open = ITEMS.findIndex(({ kind }) => !reasons[kind]);
      await expect(giftRows(page).nth(open), 'the first that can be given').toBeFocused();

      for (const [kind, reason] of Object.entries(reasons)) {
        const at = ITEMS.findIndex((item) => item.kind === kind);
        const told = sheet.locator(LIVE).filter({ hasText: reason });
        const heard = await countArrivals(page, reason);
        for (const times of [1, 2]) {
          await touch(giftRows(page).nth(at));
          await expect.poll(heard, { message: 'said twice, it is heard twice' }).toBe(times);
          await expect(told).toHaveCount(1);
          await expectInSight(told.getByText(reason).first());
        }
        await expect(sheet).toBeVisible();
        expect(await saidOutside(page, reason)).toBe(0);
      }
      expect(posts()).toEqual([]);
      await expect(dialogs(page)).toHaveCount(1);
    });
  }

  test('E06-REQ-80 (R113): an item that this web does not know is left out', async ({ page }) => {
    await visiting(page, { stats: HUNGRY });
    await altering(page, ITEMS_PATH, (body) => ({
      ...body,
      items: [
        { itemId: 'invented-item', quantity: 7 },
        { itemId: FOOD.id, quantity: 5 },
      ],
    }));

    await openSends(page, 'gift');

    await expect(giftOption(page, FOOD, 5)).toBeVisible();
    await expectRows(page, { [FOOD.id]: 5 }, {});
  });

  for (const [how, leave] of [
    ['«Cerrar»', (page: Page, kind: Send) => closeOf(page, kind).click()],
    ['Esc', (page: Page) => page.keyboard.press('Escape')],
    ['the back of the browser', (page: Page) => page.goBack()],
  ] as const) {
    test(`E06-REQ-80, E06-REQ-83 (R117): ${how} closes either sheet, stays in the visit and gives the focus back`, async ({
      page,
    }) => {
      await visiting(page, { stats: HUNGRY });
      const { posts } = requestsOf(page);
      for (const kind of SENDS) {
        await openSends(page, kind);
        await expectNothingBehind(sheetOf(page, kind));

        await leave(page, kind);

        await expect(sheetOf(page, kind)).toHaveCount(0);
        await expect(visitMain(page, MUSGO)).toBeVisible();
        await expect(sendOf(page, kind)).toBeFocused();
      }
      expect(posts()).toEqual([]);
      await expectUses(page, 'emote', 5, 5);
    });
  }
});

test('E06-REQ-80, E06-REQ-82, E06-REQ-83 (R114, R117): the focus goes back also in a browser that does not give it to what is touched', async ({
  page,
}) => {
  await visiting(page, { stats: HUNGRY });
  // As Safari: the click comes, and the focus stays where it was.
  const touchOnly = (target: Locator) =>
    target.evaluate((element) => (element as HTMLElement).click());
  for (const kind of SENDS) {
    await back(page).focus();
    await touchOnly(sendOf(page, kind));
    await expect(sheetOf(page, kind)).toBeVisible();
    if (kind === 'gift') {
      await closeOf(page, 'gift').focus();
      await touchOnly(giftOption(page, FOOD, 3));
      await touchOnly(refuseKey(page, FOOD, MUSGO));
      await expect(giftOption(page, FOOD, 3)).toBeFocused();
    }
    await touchOnly(closeOf(page, kind));
    await expect(sendOf(page, kind)).toBeFocused();
  }
});

test.describe('the backpack of who visits (R113, D-E06-78)', () => {
  /** Nothing is known of it: no read has worked since who visits entered. */
  async function withNothingKnown(page: Page, items: Record<string, number> = SOME) {
    await page.route(`**${ITEMS_PATH}`, (route) => route.fulfill(failure(500, 'internal')));
    await visiting(page, { stats: HUNGRY }, items);
  }

  test('E06-REQ-81: empty: «No tienes nada que regalar»', async ({ page }) => {
    await visiting(page, { stats: HUNGRY }, {});

    const sheet = await openSends(page, 'gift');

    await expect(sheet.getByText(LABELS.nothingToGive, { exact: true })).toBeVisible();
    await expect(giftRows(page)).toHaveCount(0);
    await expect(closeOf(page, 'gift')).toBeFocused();
    await expect(sheet.getByRole('button')).toHaveCount(1);
  });

  test('E06-REQ-80, E06-REQ-81: nothing known: boxes and «Un momento…», and a read that comes in moves no focus', async ({
    page,
  }) => {
    await withNothingKnown(page);
    await page.unroute(`**${ITEMS_PATH}`);
    const read = await holdOne(page, ITEMS_PATH, { server: true });

    const sheet = await openSends(page, 'gift');
    await read.reached;

    await expect(sheet.locator(LIVE).filter({ hasText: LABELS.loading })).toHaveCount(1);
    await expect(sheet.locator('.skeleton').first()).toBeVisible();
    await expect(sheet.getByText(LABELS.nothingToGive)).toHaveCount(0);
    await expect(closeOf(page, 'gift')).toBeFocused();
    read.release();

    await expectRows(page, SOME, { medicine: LABELS.isHealthy });
    await expect(sheet.getByText(LABELS.loading)).toHaveCount(0);
    await expect(sheet.locator('.skeleton')).toHaveCount(0);
    await expect(closeOf(page, 'gift'), 'PINNED').toBeFocused();
  });

  test('E06-REQ-81: nothing known and the read fails: «Reintentar» inside the sheet, which works', async ({
    page,
  }) => {
    await withNothingKnown(page);

    const sheet = await openSends(page, 'gift');

    await expect(sheet.locator(LIVE).filter({ hasText: LABELS.actionFailed })).toHaveCount(1);
    await expect(sheet.getByText(LABELS.nothingToGive)).toHaveCount(0);
    await expect(sheet.locator('.skeleton')).toHaveCount(0);
    expect(await saidOutside(page, LABELS.actionFailed)).toBe(0);
    await page.unroute(`**${ITEMS_PATH}`);
    await button(sheet, LABELS.retry).click();

    await expectRows(page, SOME, { medicine: LABELS.isHealthy });
    await expect(sheet.getByText(LABELS.actionFailed)).toHaveCount(0);
    await expect(button(sheet, LABELS.retry)).toHaveCount(0);
  });

  test('E06-REQ-81: nothing known and 10 s without an answer', async ({ page }) => {
    await page.clock.install();
    await withNothingKnown(page);
    await page.unroute(`**${ITEMS_PATH}`);
    await page.route(`**${ITEMS_PATH}`, () => {});

    const sheet = await openSends(page, 'gift');
    await page.clock.runFor(9000);
    await expect(sheet.getByText(LABELS.actionFailed)).toHaveCount(0);
    await page.clock.runFor(1500);

    await expect(sheet.getByText(LABELS.actionFailed)).toBeVisible();
    await expect(button(sheet, LABELS.retry)).toBeVisible();
    await expect(sheet.getByText(LABELS.nothingToGive)).toHaveCount(0);
  });

  test('E06-REQ-80: what is known is shown meanwhile, and the read changes it in its place', async ({
    page,
  }) => {
    await visiting(page, { stats: HUNGRY });
    giveItems(NOA, { [FOOD.id]: 1, [TOY.id]: 2, [OTHER_FOOD.id]: 6 });
    const reads = readsOf(page, ITEMS_PATH);
    const read = await holdOne(page, ITEMS_PATH, { server: true });

    const sheet = await openSends(page, 'gift');
    await read.reached;
    await expectRows(page, SOME, { medicine: LABELS.isHealthy });
    await expect(giftOption(page, FOOD, 3)).toBeFocused();
    read.release();

    await expectRows(page, { [FOOD.id]: 1, [TOY.id]: 2, [OTHER_FOOD.id]: 6 }, {});
    await expect(giftOption(page, FOOD, 1), 'the same row').toBeFocused();
    expect(reads).toHaveLength(1);
    // Each time that it opens.
    await closeOf(page, 'gift').click();
    await openSends(page, 'gift');
    await expect.poll(() => reads.length).toBe(2);
    await expect(sheet).toBeVisible();
  });

  test('E06-REQ-80: known, and the read fails: nothing is said', async ({ page }) => {
    await visiting(page, { stats: HUNGRY });
    const ever = await watchFor(page, [...FAILURES, LABELS.loading]);
    await page.route(`**${ITEMS_PATH}`, (route) => route.fulfill(failure(500, 'internal')));
    const read = page.waitForResponse((answer) => answer.url().endsWith(ITEMS_PATH));

    await openSends(page, 'gift');
    await read;
    await page.waitForTimeout(300);

    await expectRows(page, SOME, { medicine: LABELS.isHealthy });
    expect(await ever()).toEqual([]);
  });

  for (const [what, spoil] of [
    [
      'is of another Member',
      (page: Page) =>
        alterNext(page, ITEMS_PATH, (body) => ({ ...body, memberId: memberIdOf(GIL) })),
    ],
    [
      'is forbidden',
      (page: Page) =>
        page.route(`**${ITEMS_PATH}`, (route) => route.fulfill(failure(403, 'forbidden')), {
          times: 1,
        }),
    ],
  ] as const) {
    test(`E06-REQ-80 (R113): if the list ${what}, the web starts again`, async ({ page }) => {
      givePet(NOA, well('Nube'));
      await visiting(page, { stats: HUNGRY });
      const ever = await watchFor(page, [...FAILURES, ...REASONS]);
      await spoil(page);

      await sendKey(page, 'gift').click();

      await expect(shown(page, petNamed('Nube'))).toBeVisible();
      await expect(dialogs(page)).toHaveCount(0);
      expect(await ever()).toEqual([]);
    });
  }

  test('E06-REQ-80 (R113): and if the session has ended, the PIN', async ({ page }) => {
    await visiting(page, { stats: HUNGRY });
    closeSessionsOf(NOA);

    await sendKey(page, 'gift').click();

    await expect(button(page, LABELS.erase)).toBeVisible();
    await expect(dialogs(page)).toHaveCount(0);
    await typePin(page, PIN);
    await expect(visitMain(page, MUSGO)).toBeVisible();
  });
});

/** The buttons that the browser gives to a screen reader: none of what a modal dialog covers. */
async function heardButtons(page: Page) {
  const session = await page.context().newCDPSession(page);
  const { nodes } = await session.send('Accessibility.getFullAXTree');
  await session.detach();
  return nodes
    .filter(({ ignored, role }) => !ignored && role?.value === 'button')
    .map(({ name }) => String(name?.value));
}

test.describe('the question (R114)', () => {
  test('E06-REQ-82: that of each of the nine, and «No», Esc and back return to its row', async ({
    page,
  }) => {
    await visiting(page, sick(MUSGO), ALL_NINE);
    const { posts } = requestsOf(page);
    await openSends(page, 'gift');
    const ways = [
      (item: Item) => refuseKey(page, item, MUSGO).click(),
      () => page.keyboard.press('Escape'),
      () => page.goBack(),
    ];

    for (const [at, item] of ITEMS.entries()) {
      await giftOption(page, item, at + 1).click();

      const question = giftQuestion(page, item, MUSGO);
      await expect(question).toBeVisible();
      await expect(question.getByRole('button')).toHaveCount(2);
      await expect(giveKey(page, item, MUSGO)).toBeVisible();
      await expect(refuseKey(page, item, MUSGO)).toBeFocused();
      // R119: the sheet is still seen behind it, and nobody can reach it.
      await expect(giftSheet(page)).toBeVisible();
      if (at === 0) {
        await expectNothingBehind(question);
        const heard = await heardButtons(page);
        expect(heard).toContain(LABELS.give);
        expect(heard).not.toContain(LABELS.close);
      }
      await ways[at % 3]?.(item);

      await expect(question).toHaveCount(0);
      await expect(giftSheet(page)).toBeVisible();
      await expect(giftOption(page, item, at + 1)).toBeFocused();
    }
    expect(posts()).toEqual([]);
    expect(sendsWritten(NOA, 'gift')).toEqual({ uses: 0, facts: 0 });
  });

  test('E06-REQ-82: two quick touches on a row send nothing: «Regalar» takes none for 400 ms', async ({
    page,
  }) => {
    await page.clock.install();
    await visiting(page, { stats: HUNGRY });
    const sent = sendsOf(page, 'gift');
    await openSends(page, 'gift');
    await stopTheClock(page);

    await giftOption(page, FOOD, 3).click();
    await untilThere(page, giftQuestion(page, FOOD, MUSGO));
    await touch(giveKey(page, FOOD, MUSGO));
    await page.clock.runFor(200);
    await touch(giveKey(page, FOOD, MUSGO));
    expect(sent).toEqual([]);
    await expect(giftQuestion(page, FOOD, MUSGO)).toBeVisible();

    await page.clock.runFor(HOLD_MS);
    await giveKey(page, FOOD, MUSGO).click();

    await expect.poll(() => sent.length).toBe(1);
  });

  test('E06-REQ-82: while it waits, «Regalar» is sunken, «No» is disabled and nothing closes it', async ({
    page,
  }) => {
    await visiting(page, { stats: HUNGRY });
    const sent = sendsOf(page, 'gift');
    const ever = await watchFor(page, [...RESULTS, ...REASONS, ...FAILURES]);
    const answer = await holdOne(page, GIFT, { server: true });

    await give(page, FOOD, 3);
    await answer.reached;

    const [yes, no] = [giveKey(page, FOOD, MUSGO), refuseKey(page, FOOD, MUSGO)];
    await expect(yes).toHaveClass(/pressed/);
    await expectDisabledStyle(no);
    await touch(no);
    await touch(yes);
    for (let pressed = 0; pressed < 3; pressed += 1) await page.keyboard.press('Escape');
    await page.evaluate(() => history.back());
    await page.waitForTimeout(400);
    await expect(giftQuestion(page, FOOD, MUSGO)).toBeVisible();
    expect(await ever()).toEqual([]);
    expect(sent).toHaveLength(1);
    answer.release();

    await expectSaid(page, LABELS.giftSent);
    await expect(visitMain(page, MUSGO)).toBeVisible();
    await expect(sendOf(page, 'gift')).toBeFocused();
  });

  test('E06-REQ-82 (R119): while it waits, Esc again and again closes neither the question nor the sheet that is behind', async ({
    page,
  }) => {
    await visiting(page, { stats: HUNGRY });
    const answer = await holdOne(page, GIFT, { server: true });
    await give(page, FOOD, 3);
    await answer.reached;

    // At once: the browser closes what is under the question before the question is open again.
    await Promise.all(Array.from({ length: 6 }, () => page.keyboard.press('Escape')));
    await page.waitForTimeout(300);

    await expect(giftQuestion(page, FOOD, MUSGO)).toBeVisible();
    await expectNothingBehind(giftQuestion(page, FOOD, MUSGO));
    answer.release();
    await expectSaid(page, LABELS.giftSent);
    await expect(sendOf(page, 'gift')).toBeFocused();
  });

  test('E06-REQ-82 (D-E06-81): a refresh changes neither what was asked nor the question', async ({
    page,
  }) => {
    await visiting(page, { stats: HUNGRY });
    await askToGive(page, FOOD, 3, MUSGO);
    changeNamed(MUSGO, "name = 'Zarza', food = 7200");
    giveUses(NOA, 'gift', 1);

    await refresh(page);
    await page.waitForTimeout(200);

    await expect(giftQuestion(page, FOOD, MUSGO)).toBeVisible();
    await expect(refuseKey(page, FOOD, MUSGO)).toBeFocused();
    await refuseKey(page, FOOD, MUSGO).click();
    // The sheet is that of now, and is not closed by a limit that is spent.
    await expect(giftOption(page, FOOD, 3, LABELS.notHungry)).toBeVisible();
    await closeOf(page, 'gift').click();
    await expectUses(page, 'gift', 0, 1);
  });

  test('E06-REQ-82, E06-REQ-84 (D-E06-25): it is not there any more while the gift waits: Clan, once it is answered', async ({
    page,
  }) => {
    await visiting(page, { stats: HUNGRY });
    const answer = await holdOne(page, GIFT, { server: true });
    await give(page, FOOD, 3);
    await answer.reached;
    retireProfile(IRIS);

    await refresh(page);
    await page.waitForTimeout(300);
    await expect(giftQuestion(page, FOOD, MUSGO)).toBeVisible();
    answer.release();

    await expect(clanTitle(page)).toBeVisible();
    await expect(said(page, LABELS.gone)).toBeVisible();
    await expect(dialogs(page)).toHaveCount(0);
    expect(sendsWritten(NOA, 'gift'), 'R121: also with one that was accepted').toEqual({
      uses: 1,
      facts: 1,
    });
  });

  for (const how of ['fails', 'is refused', 'is given up after 10 s'] as const) {
    test(`E06-REQ-84 (R121): and also if the gift ${how}: Clan, without «Reintentar»`, async ({
      page,
    }) => {
      await page.clock.install();
      await visiting(page, { stats: HUNGRY });
      const ever = await watchFor(page, [...FAILURES, ...RESULTS, LABELS.noneLeft]);
      let answer = () => {};
      const answered = new Promise<void>((resolve) => {
        answer = resolve;
      });
      const reached = page.waitForRequest(`**${GIFT}`);
      await page.route(`**${GIFT}`, async (route) => {
        await answered;
        const refused = failure(409, 'state_changed', { reason: 'no_item' });
        await route
          .fulfill(how === 'is refused' ? refused : failure(500, 'internal'))
          .catch(() => {});
      });
      await askToGive(page, FOOD, 3, MUSGO);
      await page.clock.runFor(HOLD_MS + 100);
      await giveKey(page, FOOD, MUSGO).click();
      await reached;
      retireProfile(IRIS);
      await refresh(page);
      await page.clock.runFor(300);
      await expect(giftQuestion(page, FOOD, MUSGO)).toBeVisible();

      if (how === 'is given up after 10 s') await page.clock.runFor(10_500);
      else answer();

      await expect(clanTitle(page)).toBeVisible();
      await expect(said(page, LABELS.gone)).toBeVisible();
      await expect(dialogs(page)).toHaveCount(0);
      expect(await ever()).toEqual([]);
      answer();
    });
  }
});

test.describe('what comes of a gift (R116)', () => {
  const PLAYED = {
    food: ['baby:eat sky-day [crumbs]', 'crumbs'],
    toy: ['baby:idle sky-day [gift]', 'gift'],
  } as const;

  for (const [item, kind] of [
    [FOOD, 'food'],
    [TOY, 'toy'],
  ] as const) {
    test(`E06-REQ-84: ${kind}: what it sends, plays and says, and only once it is answered`, async ({
      page,
    }) => {
      await visiting(page, { stats: HUNGRY });
      const sent = sendsOf(page, 'gift');
      const { posts } = requestsOf(page);
      const reads = readsOf(page, ITEMS_PATH);
      const ever = await watchFor(page, [...RESULTS, ...REASONS, ...FAILURES]);
      const segments = await watchScene(page);
      const answer = await holdOne(page, GIFT, { server: true });
      const quantity = SOME[item.id] as number;

      await give(page, item, quantity);
      await answer.reached;
      await page.waitForTimeout(300);
      expect(await ever()).toEqual([]);
      expect((await segments()).map(shape)).toEqual(['baby:idle sky-day []']);
      const before = reads.length;
      answer.release();

      await expectSaid(page, LABELS.giftSent);
      await expectUses(page, 'gift', 0, 1);
      await expectUses(page, 'emote', 5, 5);
      await expect
        .poll(async () => (await segments()).map(shape), { timeout: 8000 })
        .toEqual(['baby:idle sky-day []', PLAYED[kind][0], 'baby:idle sky-day []']);
      if (kind === 'toy') expectTook(lasted(await segments(), 1), 2000, '«gift»');
      const id = petIdNamed(MUSGO);
      expect(sent).toEqual([
        {
          id,
          commandId: expect.stringMatching(/^[0-9a-f-]{36}$/),
          memberId: memberIdOf(NOA),
          itemId: item.id,
        },
      ]);
      expect(posts().map(({ path }) => path)).toEqual([`/api/carogotchis/${id}/gift`]);
      expect(await ever()).toEqual([LABELS.giftSent]);
      expect(sendsWritten(NOA, 'gift')).toEqual({ uses: 1, facts: 1 });
      expect(stackOf(item)).toBe(quantity - 1);
      expect(stackOf(item, IRIS)).toBe(kind === 'toy' ? 1 : undefined);
      // Mochila has been read again, and shows it at once.
      expect(reads.length).toBeGreaterThan(before);
      await openBackpack(page);
      await expect(tile(page, item, quantity - 1)).toBeVisible();
    });

    test(`E06-REQ-84: ${kind} with less motion: the first frame of its layer for 2 s, and the message`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await visiting(page, { stats: HUNGRY });
      const segments = await watchScene(page);

      await give(page, item, SOME[item.id] as number);
      await expectSaid(page, LABELS.giftSent);

      const layer = PLAYED[kind][1];
      await expect
        .poll(async () => asSeen(await segments()).map(plain), { timeout: 8000 })
        .toEqual(['baby:idle sky-day []', `baby:idle sky-day [${layer}]`, 'baby:idle sky-day []']);
      const seen = asSeen(await segments());
      expectTook(lasted(seen, 1), 2000, `«${layer}»`);
      expect(seen[1]?.layerMotion.every(({ running }) => running === 0)).toBe(true);
    });
  }

  for (const [what, seed, state] of [
    ['asleep', asleep(MUSGO), 'adult:sleep sky-night [zzz'],
    ['sick', sick(MUSGO), 'baby:ill sky-day [blanket thermometer'],
    [
      'sad',
      { stats: { ...HUNGRY, food: 0 }, wellbeing: 'sad' as const },
      'baby:sad sky-rain [rain',
    ],
  ] as const) {
    test(`E06-REQ-84 (R116): a toy to one that is ${what}: the layer goes over it as it is`, async ({
      page,
    }) => {
      await visiting(page, seed);
      const segments = await watchScene(page);

      await give(page, TOY, 2);
      await expectSaid(page, LABELS.giftSent);

      await expect
        .poll(async () => (await segments()).map(shape), { timeout: 8000 })
        .toEqual([`${state}]`, `${state} gift]`, `${state}]`]);
      expect(storedNamed(MUSGO)).toMatchObject({ version: 1 });
    });
  }

  for (const less of [false, true]) {
    test(`E06-REQ-84 (D-E06-76): a medicine${less ? ', with less motion' : ''}: «Regalo enviado» for 3 s, and then that it is well, which stays`, async ({
      page,
    }) => {
      if (less) await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.clock.install();
      await visiting(page, sick(MUSGO, { stats: EMPTY }));
      const segments = await watchScene(page);
      await askToGive(page, MEDICINE, 4, MUSGO);
      await page.clock.runFor(HOLD_MS + 100);
      await stopTheClock(page);

      await giveKey(page, MEDICINE, MUSGO).click();
      await untilSaid(page, LABELS.giftSent);
      const told = await listenFor(page, 9000, [LABELS.giftSent, LABELS.cured(MUSGO)]);

      expect(told.map(({ text }) => text)).toEqual([LABELS.giftSent, LABELS.cured(MUSGO)]);
      expectThreeSeconds(told[0]);
      expect(told[1]?.ms).toBeGreaterThan(5000);
      await expect(announced(page, LABELS.cured(MUSGO))).toBeAttached();
      expect((await segments()).map(plain)).toEqual([
        'baby:ill sky-day [blanket thermometer]',
        less ? 'baby:idle sky-day [bandage]' : 'baby:happy sky-day [bandage]',
        'baby:idle sky-day []',
      ]);
      await page.clock.resume();
      await refresh(page);
      await expect(said(page, LABELS.cured(MUSGO)), 'nor does a refresh take it').toBeVisible();
      await button(page, drawing('está bien')).click();
      await expect(page.getByText(LABELS.cured(MUSGO))).toHaveCount(0);
    });
  }

  for (const [what, next] of [
    [
      'a touch on the pet',
      async (page: Page) => {
        // It takes a touch once it plays nothing (R58), which is still within the 3 s.
        await expect(page.locator('.pet-screen [data-layer]')).toHaveCount(0);
        await touch(button(page, drawing('está bien')));
      },
    ],
    [
      'an Emote',
      async (page: Page) => {
        const answer = await holdOne(page, EMOTE, { server: true });
        await sendEmote(page);
        await answer.reached;
        await expect(page.getByText(LABELS.giftSent), 'at once').toHaveCount(0);
        answer.release();
        await expectSaid(page, LABELS.emoteSent);
      },
    ],
    ['a button that is spent', (page: Page) => touch(sendKey(page, 'gift', 0))],
  ] as const) {
    test(`E06-REQ-84 (D-E06-76): ${what} within the 3 s takes both away`, async ({ page }) => {
      await visiting(page, sick(MUSGO, { stats: EMPTY }));
      await give(page, MEDICINE, 4);
      await expectSaid(page, LABELS.giftSent);
      await helpsReady(page);
      const ever = await watchFor(page, [LABELS.cured(MUSGO)]);

      await next(page);

      await expect(page.getByText(LABELS.giftSent)).toHaveCount(0);
      await page.waitForTimeout(3500);
      expect(await ever()).toEqual([]);
    });
  }

  test('E06-REQ-84 (R123, D-E06-89): a sheet opened within the 3 s stops them: once closed, what was left, and then that it is well', async ({
    page,
  }) => {
    await page.clock.install();
    await visiting(page, sick(MUSGO, { stats: EMPTY }));
    await askToGive(page, MEDICINE, 4, MUSGO);
    await page.clock.runFor(HOLD_MS + 100);
    await stopTheClock(page);
    await giveKey(page, MEDICINE, MUSGO).click();
    await untilSaid(page, LABELS.giftSent);
    await page.clock.runFor(1000);

    await sendKey(page, 'emote').click();
    await untilThere(page, emoteSheet(page));
    await page.clock.runFor(8000);
    await expect(page.getByText(LABELS.cured(MUSGO))).toHaveCount(0);
    await closeOf(page, 'emote').click();
    await page.clock.runFor(20);
    await expect(dialogs(page)).toHaveCount(0);
    const told = await listenFor(page, 9000, [LABELS.giftSent, LABELS.cured(MUSGO)]);

    expect(told.map(({ text }) => text)).toEqual([LABELS.giftSent, LABELS.cured(MUSGO)]);
    expect(told[0]?.ms, 'what was left of the 3 s').toBeGreaterThan(1200);
    expect(told[0]?.ms).toBeLessThan(2300);
    expect(told[1]?.ms, 'and it stays').toBeGreaterThan(5000);

    // Said, it is as any other message: opening a sheet takes it away (R112).
    await sendKey(page, 'emote').click();
    await untilThere(page, emoteSheet(page));
    await closeOf(page, 'emote').click();
    await page.clock.runFor(4000);
    await expect(page.getByText(LABELS.cured(MUSGO))).toHaveCount(0);
    await expect(page.getByText(LABELS.giftSent)).toHaveCount(0);
  });

  for (const [what, seed, item, layer] of [
    ['a cure', sick(MUSGO, { stats: EMPTY }), MEDICINE, 'bandage'],
    ['the box of a toy', { stats: HUNGRY }, TOY, 'gift'],
  ] as const) {
    test(`E06-REQ-84 (R120): a touch on the pet while ${what} plays does not count until nothing does`, async ({
      page,
    }) => {
      await page.clock.install();
      await visiting(page, seed);
      const segments = await watchScene(page);
      await askToGive(page, item, SOME[item.id] as number, MUSGO);
      await page.clock.runFor(HOLD_MS + 100);
      await stopTheClock(page);
      await giveKey(page, item, MUSGO).click();
      await untilSaid(page, LABELS.giftSent);
      const pet = button(page, drawing('está bien'));

      await page.clock.runFor(300);
      await touch(pet);
      await page.clock.runFor(100);
      await expect(said(page, LABELS.giftSent), 'it takes nothing away').toBeVisible();
      await expect(page.locator(`.pet-screen [data-layer="${layer}"]`)).toHaveCount(1);
      await page.clock.runFor(2200);
      await touch(pet);
      await page.clock.runFor(100);

      await expect(page.getByText(LABELS.giftSent)).toHaveCount(0);
      const played = (await segments()).filter(({ layers }) => layers.includes(layer));
      expect(played, 'nor starts it again').toHaveLength(1);
    });
  }

  test('E06-REQ-84 (R58): what is said of food stays, also after a refresh', async ({ page }) => {
    await page.clock.install();
    await visiting(page, { stats: HUNGRY });
    await give(page, FOOD, 3);
    await expectSaid(page, LABELS.giftSent);

    await page.clock.runFor(10_000);
    await refresh(page);

    await expect(said(page, LABELS.giftSent)).toBeVisible();
    await button(page, drawing('está bien')).click();
    await expect(page.getByText(LABELS.giftSent)).toHaveCount(0);
  });

  test('E06-REQ-84: to one of the same Family too', async ({ page }) => {
    givePet(GIL, sick(MUSGO));
    giveItems(NOA, SOME);
    await atClan(page);
    await openVisit(page, card(page, MUSGO, GIL), MUSGO);

    await give(page, FOOD, 3);

    await expectSaid(page, LABELS.giftSent);
    expect(sendsWritten(NOA, 'gift')).toEqual({ uses: 1, facts: 1 });
    await expect(
      drawn(page, LABELS.visitedPet(MUSGO, 'cría', GIL, 'está malito')).first(),
    ).toBeVisible();
  });
});

test.describe('«Envía un emote» (R115)', () => {
  test('E06-REQ-83, E06-REQ-84: the six: one touch, one request, and nothing of the Carogotchi changes', async ({
    page,
  }) => {
    expect(EMOTES.map(({ name }) => name)).toEqual(LABELS.emotes);
    await visiting(page, sick(MUSGO));
    const before = storedNamed(MUSGO);
    const sent = sendsOf(page, 'emote');
    const { posts } = requestsOf(page);
    const segments = await watchScene(page);

    for (const [at, emote] of EMOTES.entries()) {
      if (at === 5) {
        forgetUses(NOA);
        await refresh(page);
      }
      const left = at === 5 ? 5 : 5 - at;
      const sheet = await openSends(page, 'emote', left);
      await expect(sheet.getByRole('listitem')).toHaveCount(6);
      const options = sheet.getByRole('listitem').getByRole('button');
      for (const [place, { name }] of EMOTES.entries()) {
        await expect(options.nth(place)).toHaveAccessibleName(name);
      }
      await expect(sheet.locator('input, textarea, [contenteditable]')).toHaveCount(0);
      await letGo(page);
      await emoteOption(page, emote.name).click();

      await expectSaid(page, LABELS.emoteSent);
      await expectUses(page, 'emote', left - 1, 5);
      await expect(sendOf(page, 'emote')).toBeFocused();
      await helpsReady(page);
    }

    const id = petIdNamed(MUSGO);
    expect(sent).toEqual(
      EMOTES.map((emote) => ({
        id,
        commandId: expect.stringMatching(/^[0-9a-f-]{36}$/),
        memberId: memberIdOf(NOA),
        emoteId: emote.id,
      })),
    );
    expect(new Set(sent.map(({ commandId }) => commandId)).size).toBe(6);
    expect(posts()).toHaveLength(6);
    expect(storedNamed(MUSGO)).toEqual(before);
    // Nothing plays.
    expect((await segments()).map(shape)).toEqual(['baby:ill sky-day [blanket thermometer]']);
    expect(sendsWritten(NOA, 'emote').facts).toBe(6);
  });

  test('E06-REQ-83 (D-E06-74): it closes with the touch, and what comes of it is said on the page', async ({
    page,
  }) => {
    await visiting(page, { stats: HUNGRY });
    const ever = await watchFor(page, [...RESULTS, ...REASONS, ...FAILURES]);
    const answer = await holdOne(page, EMOTE, { server: true });

    await sendEmote(page);
    await answer.reached;

    await expect(emoteSheet(page)).toHaveCount(0);
    await expect(sendOf(page, 'emote')).toHaveClass(/pressed/);
    await expect(sendOf(page, 'emote')).toBeFocused();
    await expect(sendOf(page, 'gift')).not.toHaveClass(/pressed/);
    await expectUses(page, 'emote', 5, 5);
    await page.waitForTimeout(300);
    expect(await ever()).toEqual([]);
    answer.release();

    await expectSaid(page, LABELS.emoteSent);
    await expect(sendOf(page, 'emote')).not.toHaveClass(/pressed/);
    await expectUses(page, 'emote', 4, 5);
    await expectUses(page, 'gift', 1, 1);
    expect(await ever()).toEqual([LABELS.emoteSent]);
  });

  test('E06-REQ-83 (D-E06-34): no option takes a touch for its first 400 ms, and none looks different', async ({
    page,
  }) => {
    await page.clock.install();
    await visiting(page, { stats: HUNGRY });
    const sent = sendsOf(page, 'emote');
    await stopTheClock(page);
    await sendKey(page, 'emote').click();
    await untilThere(page, emoteOption(page, HOLA.name));
    const look = (name: string) =>
      emoteOption(page, name).evaluate((element) => {
        const { borderTopStyle, backgroundColor, boxShadow, color } = getComputedStyle(element);
        return [borderTopStyle, backgroundColor, boxShadow, color].join(' ');
      });
    const LAST = LABELS.emotes[5];
    const early = await look(LAST);

    for (const name of LABELS.emotes) await touch(emoteOption(page, name));
    await page.clock.runFor(200);
    for (const name of LABELS.emotes) await touch(emoteOption(page, name));
    expect(sent).toEqual([]);
    await expect(emoteSheet(page)).toBeVisible();
    await page.clock.runFor(HOLD_MS);

    expect(await look(LAST)).toBe(early);
    await emoteOption(page, LAST).click();
    await expect.poll(() => sent.map(({ emoteId }) => emoteId)).toEqual(['te-echo-de-menos']);
  });

  test('E06-REQ-83: the keyboard does not wait', async ({ page }) => {
    await page.clock.install();
    await visiting(page, { stats: HUNGRY });
    const sent = sendsOf(page, 'emote');
    await stopTheClock(page);
    await sendKey(page, 'emote').focus();
    await page.keyboard.press('Enter');
    await untilThere(page, emoteOption(page, HOLA.name));

    await expect(emoteOption(page, HOLA.name)).toBeFocused();
    await page.keyboard.press('Enter');

    await expect.poll(() => sent.map(({ emoteId }) => emoteId)).toEqual([HOLA.id]);
  });
});

test.describe('the limit, spent on another device with it open', () => {
  for (const kind of SENDS) {
    test(`E06-REQ-79, E06-REQ-84 (D-E06-81): «${WORDS[kind]}»: «Vuelve mañana», and the button is spent`, async ({
      page,
    }) => {
      await visiting(page, { stats: HUNGRY });
      const { pages } = requestsOf(page);
      const ever = await watchFor(page, [LABELS.dailyLimit, ...FAILURES, ...RESULTS]);
      await openSends(page, kind);
      giveUses(NOA, kind, kind === 'gift' ? 1 : 5);
      await refresh(page);
      await expect(sheetOf(page, kind), 'nothing closes under the finger').toBeVisible();
      const read = pages().length;

      if (kind === 'gift') {
        await giftOption(page, FOOD, 3).click();
        await giveKey(page, FOOD, MUSGO).click();
      } else {
        await letGo(page);
        await emoteOption(page, HOLA.name).click();
      }

      await expectSaid(page, LABELS.comeBackTomorrow);
      await expectUses(page, kind, 0, kind === 'gift' ? 1 : 5);
      expect(pages().length, 'the visit is read again').toBeGreaterThan(read);
      await expect(retry(page)).toHaveCount(0);
      expect(await ever()).toEqual([]);
      expect(stackOf(FOOD)).toBe(3);
      expect(storedNamed(MUSGO)).toMatchObject({ version: 1 });
      expect(sendsWritten(NOA, kind).facts).toBe(0);
    });

    test(`E06-REQ-84 (R116): «${WORDS[kind]}» without a refresh meanwhile: the visit is read again, and tells the uses`, async ({
      page,
    }) => {
      await visiting(page, { stats: HUNGRY });
      giveUses(NOA, kind, kind === 'gift' ? 1 : 5);

      await act(page, kind);

      await expectSaid(page, LABELS.comeBackTomorrow);
      await expectUses(page, kind, 0, kind === 'gift' ? 1 : 5);
      await expect(sendOf(page, kind)).toBeFocused();
    });
  }
});

test.describe('a gift that is refused (E06-REQ-85)', () => {
  /** What happens elsewhere once the question is open, and what is said after «Regalar». */
  const CASES: readonly {
    readonly what: string;
    readonly seed: PetSeed;
    readonly item: Item;
    readonly change: () => void;
    readonly text: string;
  }[] = [
    {
      what: 'no_item (R122): the last one was spent',
      seed: { stats: HUNGRY },
      item: FOOD,
      change: () => giveItems(NOA, { [TOY.id]: 2 }),
      text: LABELS.noneLeft,
    },
    {
      what: 'not_needed: it has been fed',
      seed: { stats: HUNGRY },
      item: FOOD,
      change: () => changeNamed(MUSGO, 'food = 7200'),
      text: LABELS.notHungry,
    },
    {
      what: 'asleep',
      seed: { stats: HUNGRY },
      item: FOOD,
      change: () => changeNamed(MUSGO, 'asleep = 1, energy = 100'),
      text: LABELS.isAsleep,
    },
    {
      what: 'not_sick: somebody healed it first',
      seed: sick(MUSGO),
      item: MEDICINE,
      change: () => changeNamed(MUSGO, CURED),
      text: LABELS.alreadyCured,
    },
    {
      what: 'food to one that was sick, and is healed and full: why, and not that it is healed',
      seed: sick(MUSGO),
      item: FOOD,
      change: () => changeNamed(MUSGO, CURED),
      text: LABELS.notHungry,
    },
  ];

  for (const { what, seed, item, change, text } of CASES) {
    test(`E06-REQ-84, E06-REQ-85 (R116): ${what}`, async ({ page }) => {
      await visiting(page, seed);
      const sent = sendsOf(page, 'gift');
      const { pages } = requestsOf(page);
      const reads = readsOf(page, ITEMS_PATH);
      const segments = await watchScene(page);
      await askToGive(page, item, SOME[item.id] as number, MUSGO);
      await expect.poll(() => reads.length).toBe(1);
      change();
      const left = stackOf(item);

      await giveKey(page, item, MUSGO).click();

      await expectSaid(page, text);
      await expect(retry(page)).toHaveCount(0);
      await expect(sendOf(page, 'gift')).toBeFocused();
      await expectUses(page, 'gift', 1, 1);
      expect(sent).toHaveLength(1);
      await expect.poll(() => reads.length, { message: 'Mochila is read again' }).toBe(2);
      if (text !== LABELS.noneLeft) expect(pages().length).toBeGreaterThan(0);
      expect(stackOf(item)).toBe(left);
      expect(sendsWritten(NOA, 'gift')).toEqual({ uses: 0, facts: 0 });
      const played = (await segments()).flatMap(({ layers }) => layers);
      for (const layer of ['crumbs', 'bandage', 'gift']) expect(played).not.toContain(layer);
      if (text !== LABELS.noneLeft) return;
      await helpsReady(page);
      await openSends(page, 'gift');
      await expectRows(page, { [TOY.id]: 2 }, {});
    });
  }

  test('E06-REQ-84 (D-E06-77): «¡Ya está curado!» also if the visit cannot be read again', async ({
    page,
  }) => {
    await visiting(page, sick(MUSGO));
    changeNamed(MUSGO, CURED);
    await page.route(PAGE, (route) => route.fulfill(failure(500, 'internal')));

    await give(page, MEDICINE, 4);

    await expectSaid(page, LABELS.alreadyCured);
    await expect(retry(page)).toHaveCount(0);
  });

  test('E06-REQ-84 (D-E06-77): and «Está sano» if the screen did not show it sick when it was sent', async ({
    page,
  }) => {
    await visiting(page, sick(MUSGO));
    await askToGive(page, MEDICINE, 4, MUSGO);
    changeNamed(MUSGO, CURED);
    await refresh(page);
    await page.waitForTimeout(200);

    await giveKey(page, MEDICINE, MUSGO).click();

    await expectSaid(page, LABELS.isHealthy);
    expect(stackOf(MEDICINE)).toBe(4);
  });

  test('E06-REQ-84 (R116): an egg, if the server says so', async ({ page }) => {
    await visiting(page, { stats: HUNGRY });
    await refuseSend(page, 'gift', failure(409, 'state_changed', { reason: 'egg' }));

    await give(page, TOY, 2);

    await expectSaid(page, LABELS.isEgg);
    await expect(retry(page)).toHaveCount(0);
  });

  test('E06-REQ-84 (R116): refused, and the read never comes: the reason after 10 s, without «Reintentar»', async ({
    page,
  }) => {
    await page.clock.install();
    await visiting(page, { stats: HUNGRY });
    await refuseSend(page, 'gift', failure(409, 'state_changed', { reason: 'asleep' }));
    await askToGive(page, FOOD, 3, MUSGO);
    await page.clock.runFor(HOLD_MS + 100);
    const read = page.waitForRequest((request) => PAGE.test(new URL(request.url()).pathname));
    await page.route(PAGE, () => {});
    await giveKey(page, FOOD, MUSGO).click();
    await read;
    await expect(dialogs(page), 'the sheet and the question close first').toHaveCount(0);

    await page.clock.runFor(10_500);

    await expectSaid(page, LABELS.isAsleep);
    await expect(retry(page)).toHaveCount(0);
  });

  for (const kind of SENDS) {
    for (const [what, answer] of [
      ['a reason without a text', failure(409, 'state_changed', { reason: 'too_tired' })],
      ['one more', failure(409, 'state_changed', { reason: 'resting' })],
      [
        'what the server does not have any more',
        failure(422, 'validation_failed', { fields: [`${kind === 'gift' ? 'item' : 'emote'}Id`] }),
      ],
    ] as const) {
      test(`E06-REQ-84 (D-E06-79): «${WORDS[kind]}», ${what}: «Ha cambiado. Mira otra vez», without «Reintentar»`, async ({
        page,
      }) => {
        await visiting(page, { stats: HUNGRY });
        const ever = await watchFor(page, FAILURES);
        await refuseSend(page, kind, answer);

        await act(page, kind);

        await expectSaid(page, LABELS.hasChanged);
        await expect(retry(page)).toHaveCount(0);
        await expect(sendOf(page, kind)).toBeFocused();
        expect(await ever()).toEqual([]);
      });
    }
  }
});

test.describe('«Reintentar»', () => {
  for (const kind of SENDS) {
    for (const [how, answer] of [
      ['conflict', failure(409, 'conflict')],
      ['internal', failure(500, 'internal')],
      ['the network fails', null],
    ] as const) {
      test(`E06-REQ-84 (R116, D-E06-75): «${WORDS[kind]}», ${how}: sends the same again, without a question`, async ({
        page,
      }) => {
        await visiting(page, { stats: HUNGRY });
        const sent = sendsOf(page, kind);
        const reads = readsOf(page, ITEMS_PATH);
        await refuseSend(page, kind, answer);

        await act(page, kind);
        await expectSaid(page, LABELS.actionFailed);
        await expect(retry(page)).toBeVisible();
        await expect(sendOf(page, kind), 'offering it moves no focus (R53)').toBeFocused();
        await expect(sendOf(page, kind)).not.toHaveClass(/pressed/);
        // The one of the sheet, and that of the failure: it may have been done.
        if (kind === 'gift') await expect.poll(() => reads.length).toBe(2);
        const held = await holdOne(page, PATHS[kind], { server: true });
        await retry(page).click();
        await held.reached;

        await expect(dialogs(page)).toHaveCount(0);
        await expect(sendOf(page, kind)).toHaveClass(/pressed/);
        await expect(sendOf(page, kind)).toBeFocused();
        await expect(retry(page)).toHaveCount(0);
        await expect(page.getByText(LABELS.actionFailed)).toHaveCount(0);
        held.release();

        await expectSaid(page, SENT[kind]);
        await expect(sendOf(page, kind)).toBeFocused();
        expect(sent).toHaveLength(2);
        expect(sent[1]).toEqual(sent[0]);
        expect(sendsWritten(NOA, kind)).toEqual({ uses: 1, facts: 1 });
        if (kind === 'gift') await expect.poll(() => reads.length).toBe(3);
        expect(stackOf(FOOD)).toBe(kind === 'gift' ? 2 : 3);
      });
    }

    test(`E06-REQ-84 (R93): «${WORDS[kind]}», an answer that is lost: done once, and told on trying again`, async ({
      page,
    }) => {
      await visiting(page, { stats: HUNGRY });
      const sent = sendsOf(page, kind);
      await loseAnswer(page, PATHS[kind]);

      await act(page, kind);
      await expect(retry(page)).toBeVisible();
      expect(sendsWritten(NOA, kind), 'the server had done it').toEqual({ uses: 1, facts: 1 });
      await retry(page).click();

      await expectSaid(page, SENT[kind]);
      await expectUses(page, kind, kind === 'gift' ? 0 : 4, kind === 'gift' ? 1 : 5);
      expect(new Set(sent.map(({ commandId }) => commandId)).size).toBe(1);
      expect(sendsWritten(NOA, kind)).toEqual({ uses: 1, facts: 1 });
      expect(stackOf(FOOD)).toBe(kind === 'gift' ? 2 : 3);
    });

    test(`E06-REQ-84 (R59, R116): «${WORDS[kind]}», 10 s without an answer; one that comes late changes nothing`, async ({
      page,
    }) => {
      await page.clock.install();
      await visiting(page, { stats: HUNGRY });
      const sent = sendsOf(page, kind);
      const answer = await holdOne(page, PATHS[kind], { server: true });
      if (kind === 'gift') await askToGive(page, FOOD, 3, MUSGO);
      else await openSends(page, 'emote');
      await page.clock.runFor(HOLD_MS + 100);
      await (kind === 'gift' ? giveKey(page, FOOD, MUSGO) : emoteOption(page, HOLA.name)).click();
      await answer.reached;
      const reads = readsOf(page, ITEMS_PATH);

      await page.clock.runFor(9000);
      await expect(page.getByText(LABELS.actionFailed)).toHaveCount(0);
      if (kind === 'gift') await expect(giftQuestion(page, FOOD, MUSGO)).toBeVisible();
      else await expect(dialogs(page)).toHaveCount(0);
      await page.clock.runFor(1500);
      await expectSaid(page, LABELS.actionFailed);
      await expect(sendOf(page, kind)).toBeFocused();
      if (kind === 'gift') await expect.poll(() => reads.length).toBeGreaterThan(0);
      const ever = await watchFor(page, [...RESULTS, ...REASONS]);
      const segments = await watchScene(page);
      const answered = sendAnswered(page, kind);
      answer.release();
      await answered;
      await page.waitForTimeout(300);

      expect(await ever()).toEqual([]);
      expect((await segments()).map(shape)).toEqual(['baby:idle sky-day []']);
      await expect(said(page, LABELS.actionFailed)).toBeVisible();
      await expectUses(page, kind, kind === 'gift' ? 1 : 5, kind === 'gift' ? 1 : 5);
      await retry(page).click();
      await expectSaid(page, SENT[kind]);
      expect(sent).toHaveLength(2);
      expect(sent[1]).toEqual(sent[0]);
      expect(sendsWritten(NOA, kind)).toEqual({ uses: 1, facts: 1 });
    });

    test(`E06-REQ-84 (R62): «${WORDS[kind]}», too many requests say so, with «Reintentar»`, async ({
      page,
    }) => {
      await visiting(page, { stats: HUNGRY });
      await refuseSend(page, kind, failure(429, 'rate_limited', { retryAfterSeconds: 60 }));

      await act(page, kind);

      await expect(page.getByText(LABELS.rateLimited)).toBeVisible();
      await expect(dialogs(page)).toHaveCount(0);
      await expect(page.getByText(LABELS.actionFailed)).toHaveCount(0);
      await retry(page).click();
      await expectSaid(page, SENT[kind]);
    });
  }

  test('E06-REQ-84 (D-E06-76): a medicine that is done on trying again says both messages too', async ({
    page,
  }) => {
    await visiting(page, sick(MUSGO, { stats: EMPTY }));
    await loseAnswer(page, GIFT);
    await give(page, MEDICINE, 4);
    await retry(page).click();

    await expectSaid(page, LABELS.giftSent);
    await expectSaid(page, LABELS.cured(MUSGO));
  });
});

test.describe('one at a time, and one «Reintentar» for the six (D-E06-72, D-E07-15)', () => {
  /** Nothing at all comes of any of the six, by touch or by keyboard (R176). */
  async function expectAllWait(page: Page) {
    await expect(sendOf(page, 'date')).toBeVisible();
    const { posts } = requestsOf(page);
    const ever = await watchFor(page, [...RESULTS, ...REASONS, LABELS.notHungry]);
    const keys = [
      ...HELPS.map((help) => helpOf(page, help)),
      ...SEND_KEYS.map((kind) => sendOf(page, kind)),
    ];
    for (const key of keys) {
      await touch(key);
      await key.press('Enter');
    }
    await page.waitForTimeout(300);
    await expect(dialogs(page)).toHaveCount(0);
    expect(posts()).toEqual([]);
    expect(await ever()).toEqual([]);
  }

  test('E06-REQ-79: while an Emote waits, no button sends, opens nor says anything', async ({
    page,
  }) => {
    // One help that does not fit, and «Regalo» spent: neither says why.
    giveUses(NOA, 'gift', 1);
    await visiting(page, { stats: { ...HUNGRY, food: 7000 } });
    const answer = await holdOne(page, EMOTE, { server: true });
    await sendEmote(page);
    await answer.reached;
    await helpsReady(page);

    await expectAllWait(page);
    answer.release();

    await expectSaid(page, LABELS.emoteSent);
  });

  test('E06-REQ-79: nor while a help waits, nor while a gift is tried again', async ({ page }) => {
    await visiting(page, { stats: HUNGRY });
    const help = await holdOne(page, HELP, { server: true });
    await helpKey(page, 'clean').click();
    await help.reached;
    await expectAllWait(page);
    await expect(sendOf(page, 'gift')).not.toHaveClass(/pressed/);
    help.release();
    await expect(said(page, LABELS.helped.clean(MUSGO))).toBeVisible();
    await helpsReady(page);

    await refuseSend(page, 'gift', failure(409, 'conflict'));
    await give(page, FOOD, 3);
    await expect(retry(page)).toBeVisible();
    const gift = await holdOne(page, GIFT, { server: true });
    await retry(page).click();
    await gift.reached;
    await helpsReady(page);
    await expectAllWait(page);
    gift.release();
    await expectSaid(page, LABELS.giftSent);
  });

  for (const kind of SENDS) {
    test(`E06-REQ-79 (R112): with «Reintentar» on offer, opening «${WORDS[kind]}» and closing it leaves it`, async ({
      page,
    }) => {
      await visiting(page, { stats: HUNGRY });
      const sent = helpsSent(page);
      await refuseHelp(page, failure(409, 'conflict'));
      await helpKey(page, 'clean').click();
      await expect(retry(page)).toBeVisible();
      await helpsReady(page);

      await openSends(page, kind);
      await closeOf(page, kind).click();

      await expect(retry(page)).toHaveCount(1);
      await expect(said(page, LABELS.actionFailed)).toBeVisible();
      await retry(page).click();
      await expect(said(page, LABELS.helped.clean(MUSGO))).toBeVisible();
      expect(sent[1]).toEqual(sent[0]);
    });

    test(`E06-REQ-79 (R112): that of «${WORDS[kind]}» goes away when something else is sent, and with a button that cannot be used`, async ({
      page,
    }) => {
      await visiting(page, { stats: { ...HUNGRY, happiness: 7000 } });
      const sent = sendsOf(page, kind);
      await refuseSend(page, kind, failure(409, 'conflict'));
      await act(page, kind);
      await expect(retry(page)).toBeVisible();
      await helpsReady(page);

      await helpKey(page, 'clean').click();
      await expect(said(page, LABELS.helped.clean(MUSGO))).toBeVisible();
      await expect(retry(page)).toHaveCount(0);
      await helpsReady(page);

      await refuseSend(page, kind, failure(409, 'conflict'));
      await act(page, kind);
      await expect(retry(page)).toBeVisible();
      await helpsReady(page);
      await touch(helpKey(page, 'cheer', 2));
      await expect(said(page, LABELS.alreadyHappy)).toBeVisible();
      await expect(retry(page)).toHaveCount(0);
      await expect(page.getByText(LABELS.actionFailed)).toHaveCount(0);
      expect(new Set(sent.map(({ commandId }) => commandId)).size, 'two gifts, not one').toBe(2);
    });

    test(`E06-REQ-79 (R54, R112): and one spent «${WORDS[kind]}» takes away that of a help`, async ({
      page,
    }) => {
      giveUses(NOA, kind, 5);
      await visiting(page, { stats: HUNGRY });
      await refuseHelp(page, failure(409, 'conflict'));
      await helpKey(page, 'clean').click();
      await expect(retry(page)).toBeVisible();
      await helpsReady(page);

      await touch(sendKey(page, kind, 0));

      await expectSaid(page, LABELS.comeBackTomorrow);
      await expect(retry(page)).toHaveCount(0);
    });

    test(`E06-REQ-79 (R112): opening «${WORDS[kind]}» takes away what was said`, async ({
      page,
    }) => {
      await visiting(page, { stats: HUNGRY });
      await helpKey(page, 'clean').click();
      await expect(said(page, LABELS.helped.clean(MUSGO))).toBeVisible();
      await helpsReady(page);

      await openSends(page, kind);
      await closeOf(page, kind).click();
      await page.waitForTimeout(300);

      await expect(page.getByText(LABELS.helped.clean(MUSGO))).toHaveCount(0);
    });
  }
});

test.describe('two quick touches (R117, D-E06-80)', () => {
  for (const kind of SENDS) {
    for (const [what, answer, text] of [
      ['accepted', undefined, SENT[kind]],
      ['refused', failure(409, 'state_changed', { reason: 'too_tired' }), LABELS.hasChanged],
      ['a failure', failure(409, 'conflict'), LABELS.actionFailed],
    ] as const) {
      test(`E06-REQ-79: after the answer to «${WORDS[kind]}» (${what}) neither the six nor the bar take a touch for 400 ms`, async ({
        page,
      }) => {
        await page.clock.install();
        await visiting(page, { stats: HUNGRY });
        await expect(sendOf(page, 'date')).toBeVisible();
        const { posts } = requestsOf(page);
        if (answer) await refuseSend(page, kind, answer);
        const held = answer ? undefined : await holdOne(page, PATHS[kind], { server: true });
        if (kind === 'gift') await askToGive(page, FOOD, 3, MUSGO);
        else await openSends(page, 'emote');
        await page.clock.runFor(HOLD_MS + 100);
        await stopTheClock(page);
        await (kind === 'gift' ? giveKey(page, FOOD, MUSGO) : emoteOption(page, HOLA.name)).click();
        if (held) {
          // It counts from the answer, and not from the touch.
          await held.reached;
          await page.clock.runFor(2000);
          held.release();
        }
        await untilSaid(page, text);
        const quickly = async () => {
          for (const other of SEND_KEYS) await touch(sendOf(page, other));
          await touch(helpOf(page, 'clean'));
          await homeTab(page).click();
        };

        await quickly();
        await page.clock.runFor(100);
        await quickly();

        await expect(dialogs(page)).toHaveCount(0);
        await expect(visitMain(page, MUSGO)).toBeVisible();
        expect(posts()).toHaveLength(1);
        await page.clock.runFor(HOLD_MS);
        await sendOf(page, 'emote').click();
        await untilThere(page, emoteSheet(page));
      });
    }
  }

  test('E06-REQ-83 (D-E06-80): the bar and the six wait from when «Envía un emote» closes, without an answer yet', async ({
    page,
  }) => {
    await page.clock.install();
    await visiting(page, { stats: HUNGRY });
    await page.route(`**${EMOTE}`, () => {});
    await openSends(page, 'emote');
    await page.clock.runFor(HOLD_MS + 100);
    await stopTheClock(page);

    await emoteOption(page, HOLA.name).click();
    await homeTab(page).click();
    await clanTab(page).click();
    await page.clock.runFor(100);
    await expect(visitMain(page, MUSGO)).toBeVisible();
    await page.clock.runFor(HOLD_MS);
    await homeTab(page).click();

    await page.clock.runFor(100);
    await expect(visitMain(page, MUSGO)).toHaveCount(0);
  });

  test('E06-REQ-79 (R117): «Cerrar», «No» and a reason start no wait', async ({ page }) => {
    await page.clock.install();
    giveUses(NOA, 'emote', 5);
    await visiting(page, { stats: HUNGRY });
    await stopTheClock(page);
    const open = async () => {
      await sendKey(page, 'gift').click();
      await untilThere(page, giftSheet(page));
    };

    await open();
    await closeOf(page, 'gift').click();
    await page.clock.runFor(20);
    await open();
    await giftOption(page, FOOD, 3).click();
    await untilThere(page, giftQuestion(page, FOOD, MUSGO));
    await refuseKey(page, FOOD, MUSGO).click();
    await untilThere(page, giftSheet(page));
    await closeOf(page, 'gift').click();
    await page.clock.runFor(20);
    await touch(sendKey(page, 'emote', 0));
    await untilSaid(page, LABELS.comeBackTomorrow);
    await open();
  });

  test('E06-REQ-79 (R117): the keyboard never waits', async ({ page }) => {
    await page.clock.install();
    await visiting(page, { stats: HUNGRY });
    const sent = sendsOf(page, 'emote');
    await stopTheClock(page);

    for (const times of [1, 2]) {
      await sendOf(page, 'emote').focus();
      await page.keyboard.press('Enter');
      await untilThere(page, emoteSheet(page));
      await page.keyboard.press('Enter');
      await untilSaid(page, LABELS.emoteSent);
      expect(sent).toHaveLength(times);
    }
  });
});

test.describe('what happens elsewhere', () => {
  for (const [what, go] of [
    ['its owner is retired', () => retireProfile(IRIS)],
    ['it goes to rest', () => sendAway(MUSGO)],
  ] as const) {
    for (const kind of SENDS) {
      test(`E06-REQ-84 (R116): ${what} before «${WORDS[kind]}» is sent: Clan, with «Ya no está»`, async ({
        page,
      }) => {
        await visiting(page, { stats: HUNGRY });
        const ever = await watchFor(page, [...FAILURES, ...RESULTS]);
        const reads = readsOf(page, ITEMS_PATH);
        go();

        await act(page, kind);

        await expect(clanTitle(page)).toBeVisible();
        await expect(said(page, LABELS.gone)).toBeVisible();
        await expect(clanTitle(page)).toBeFocused();
        await expect(dialogs(page)).toHaveCount(0);
        expect(await ever()).toEqual([]);
        expect(sendsWritten(NOA, kind)).toEqual({ uses: 0, facts: 0 });
        expect(stackOf(FOOD)).toBe(3);
        if (kind === 'gift') await expect.poll(() => reads.length).toBe(2);
      });
    }
  }

  for (const where of ['Elige un regalo', 'the question', 'Envía un emote'] as const) {
    test(`E06-REQ-84 (D-E06-25): a refresh with «${where}» open says that it is gone: all closes`, async ({
      page,
    }) => {
      await visiting(page, { stats: HUNGRY });
      if (where === 'the question') await askToGive(page, FOOD, 3, MUSGO);
      else await openSends(page, where === 'Envía un emote' ? 'emote' : 'gift');
      retireProfile(IRIS);

      await comeBackToTheApp(page);

      await expect(clanTitle(page)).toBeVisible();
      await expect(said(page, LABELS.gone)).toBeVisible();
      await expect(dialogs(page)).toHaveCount(0);
    });
  }

  for (const kind of SENDS) {
    test(`E06-REQ-84 (R116, D-E06-12): «${WORDS[kind]}» with another profile in another tab: the web starts again, and says nothing`, async ({
      page,
    }) => {
      givePet(GIL, well('Cardo'));
      giveItems(GIL, { [FOOD.id]: 8 });
      await visiting(page, { stats: HUNGRY });
      if (kind === 'gift') await askToGive(page, FOOD, 3, MUSGO);
      else await openSends(page, 'emote');
      await gilEnters(page, GIL);
      const ever = await watchFor(page, [...FAILURES, ...RESULTS, ...REASONS]);

      await (kind === 'gift' ? giveKey(page, FOOD, MUSGO) : emoteOption(page, HOLA.name)).click();

      await expect(sendOf(page, 'emote')).toHaveCount(0);
      await expect(dialogs(page)).toHaveCount(0);
      // `gilEnters` keeps «Yo» from the tab: that is what fails, and not what was sent.
      expect((await ever()).filter((text) => !FAILURES.includes(text))).toEqual([]);
      for (const who of [NOA, GIL]) {
        expect(sendsWritten(who, kind), who).toEqual({ uses: 0, facts: 0 });
      }
      expect([stackOf(FOOD), stackOf(FOOD, GIL)]).toEqual([3, 8]);
      await page.unroute('**/api/me');
      await retry(page).click();
      await expect(shown(page, petNamed('Cardo'))).toBeVisible();
    });

    test(`E06-REQ-84 (R116): «${WORDS[kind]}» with the session ended: the PIN, and back to the visit`, async ({
      page,
    }) => {
      await visiting(page, { stats: HUNGRY });
      const ever = await watchFor(page, [...FAILURES, ...RESULTS, ...REASONS]);
      if (kind === 'gift') await askToGive(page, FOOD, 3, MUSGO);
      else await openSends(page, 'emote');
      await letGo(page);
      closeSessionsOf(NOA);

      await (kind === 'gift' ? giveKey(page, FOOD, MUSGO) : emoteOption(page, HOLA.name)).click();

      await expect(button(page, LABELS.erase)).toBeVisible();
      await expect(dialogs(page)).toHaveCount(0);
      await typePin(page, PIN);
      await expect(visitMain(page, MUSGO)).toBeVisible();
      await expectUses(page, 'gift', 1, 1);
      expect(await ever()).toEqual([]);
      expect(sendsWritten(NOA, kind)).toEqual({ uses: 0, facts: 0 });
    });

    for (const [what, held] of [
      ['accepted', undefined],
      ['refused', failure(409, 'state_changed', { reason: 'not_needed' })],
      ['a failure', failure(409, 'conflict')],
      ['that it is not there', failure(404, 'not_found')],
    ] as const) {
      test(`E06-REQ-84 (D-E06-39): the visit is closed before the answer to «${WORDS[kind]}» (${what}): nothing is said`, async ({
        page,
      }) => {
        await visiting(page, { stats: HUNGRY });
        // The question of a gift cannot be left while it waits, but its «Reintentar» can.
        if (kind === 'gift') {
          await refuseSend(page, 'gift', failure(409, 'conflict'));
          await give(page, FOOD, 3);
          await expect(retry(page)).toBeVisible();
        }
        let release = () => {};
        const released = new Promise<void>((resolve) => {
          release = resolve;
        });
        await page.route(`**${PATHS[kind]}`, async (route) => {
          const response = held ? undefined : await route.fetch();
          await released;
          await route.fulfill(held ?? { response });
        });
        if (kind === 'gift') await retry(page).click();
        else await sendEmote(page);
        await expect(sendOf(page, kind)).toHaveClass(/pressed/);
        await back(page).click();
        await expect(clanTitle(page)).toBeVisible();
        const ever = await watchFor(page, [...RESULTS, ...REASONS, ...FAILURES]);
        const reads = readsOf(page, ITEMS_PATH);
        const answered = sendAnswered(page, kind);

        release();
        await answered;
        await page.waitForTimeout(400);

        await expect(clanTitle(page)).toBeVisible();
        if (kind === 'gift') await expect.poll(() => reads.length).toBeGreaterThan(0);
        else expect(reads).toEqual([]);
        await openVisit(page, listed(page, petNamed(MUSGO)), MUSGO);
        const max = kind === 'gift' ? 1 : 5;
        await expectUses(page, kind, held ? max : max - 1, max);
        await back(page).click();
        await clanReady(page);
        expect(await ever(), 'not even the next time').toEqual([]);
        if (kind === 'emote') return;
        await openBackpack(page);
        await expect(tile(page, FOOD, held ? 3 : 2)).toBeVisible();
      });
    }
  }

  test('E06-REQ-79 (R111, R117): without a connection nothing is sent, and «Cerrar» and «No» work', async ({
    page,
  }) => {
    await visiting(page, { stats: HUNGRY });
    const { posts } = requestsOf(page);
    const ever = await watchFor(page, [...RESULTS, ...REASONS, ...FAILURES]);
    const offline = async (off: boolean) => {
      await page.context().setOffline(off);
      if (off) await expectOfflineBand(page);
    };
    await offline(true);
    for (const kind of SEND_KEYS) {
      await expectDisabledStyle(sendKey(page, kind));
      await touch(sendKey(page, kind));
      await sendKey(page, kind).press('Enter');
    }
    await expect(dialogs(page)).toHaveCount(0);
    await offline(false);

    await openSends(page, 'gift');
    await offline(true);
    for (const one of await giftRows(page).all()) {
      await expect(one).toHaveAttribute('aria-disabled', 'true');
    }
    await touch(giftOption(page, FOOD, 3));
    await expect(giftQuestion(page, FOOD, MUSGO)).toHaveCount(0);
    await offline(false);
    await giftOption(page, FOOD, 3).click();
    await letGo(page);
    await offline(true);
    await expect(giveKey(page, FOOD, MUSGO)).toHaveAttribute('aria-disabled', 'true');
    await touch(giveKey(page, FOOD, MUSGO));
    await refuseKey(page, FOOD, MUSGO).click();
    await expect(giftSheet(page)).toBeVisible();
    await closeOf(page, 'gift').click();
    await expect(dialogs(page)).toHaveCount(0);
    await offline(false);

    await openSends(page, 'emote');
    await letGo(page);
    await offline(true);
    for (const name of LABELS.emotes) {
      await expect(emoteOption(page, name)).toHaveAttribute('aria-disabled', 'true');
      await touch(emoteOption(page, name));
    }
    await closeOf(page, 'emote').click();
    await expect(dialogs(page)).toHaveCount(0);

    expect(posts()).toEqual([]);
    expect(await ever()).toEqual([]);
    await offline(false);
    await expect(sendKey(page, 'emote')).toHaveAttribute('aria-disabled', 'false');
  });
});

test.describe('a refresh with it open (D-E06-81)', () => {
  test('E06-REQ-80: «Elige un regalo»: the rows change in their place, and the focus does not move', async ({
    page,
  }) => {
    await visiting(page, { stats: HUNGRY });
    await openSends(page, 'gift');
    await expect(giftOption(page, FOOD, 3)).toBeFocused();
    await expectRows(page, SOME, { medicine: LABELS.isHealthy });
    changeNamed(MUSGO, 'asleep = 1, energy = 100');

    await refresh(page);

    await expectRows(page, SOME, { food: LABELS.isAsleep, medicine: LABELS.isHealthy });
    await expect(giftOption(page, FOOD, 3, LABELS.isAsleep)).toBeFocused();
    changeNamed(MUSGO, "asleep = 0, food = 0, wellbeing = 'sick'");
    await refresh(page);
    await expectRows(page, SOME, {});
    await expect(giftOption(page, FOOD, 3)).toBeFocused();
  });

  test('E06-REQ-83: «Envía un emote»: it stays, and so does the focus', async ({ page }) => {
    await visiting(page, { stats: HUNGRY });
    await openSends(page, 'emote');
    const last = emoteOption(page, LABELS.emotes[5]);
    await last.focus();
    changeNamed(MUSGO, 'food = 7200');

    await refresh(page);
    await page.waitForTimeout(200);

    await expect(last).toBeFocused();
    await last.press('Enter');
    await expectSaid(page, LABELS.emoteSent);
  });
});

test.describe('which answer counts (R51, R57)', () => {
  test('E06-REQ-84: a gift older than the screen is said, changes nothing and plays nothing', async ({
    page,
  }) => {
    givePet(IRIS, { name: MUSGO, stats: HUNGRY });
    giveItems(NOA, SOME);
    changeNamed(MUSGO, 'food = 2000');
    await atClan(page);
    await openMusgo(page);
    await alterNext(page, GIFT, (body) => ({
      ...body,
      carogotchi: { ...(body.carogotchi as object), wellbeing: 'sick', version: 1 },
    }));
    const segments = await watchScene(page);

    await give(page, FOOD, 3);

    await expectSaid(page, LABELS.giftSent);
    await page.waitForTimeout(300);
    expect((await segments()).map(shape)).toEqual(['baby:idle sky-day []']);
    await expectUses(page, 'gift', 1, 1);
  });

  test('E06-REQ-84 (PINNED): an Emote takes the place of the uses, unless it is older than the screen', async ({
    page,
  }) => {
    await visiting(page, { stats: HUNGRY });
    await alterNext(page, EMOTE, (body) => ({
      ...body,
      serverNow: Number(body.serverNow) - 60_000,
    }));
    await sendEmote(page);
    await expectSaid(page, LABELS.emoteSent);
    await page.waitForTimeout(200);
    await expectUses(page, 'emote', 5, 5);
    await helpsReady(page);

    // The next one brings those of the four limits, and what a help would get.
    await alterNext(page, EMOTE, (body) => ({
      ...body,
      interactions: {
        help: { used: 2, max: 3, kinds: { feed: 'ok', clean: 'not_needed', cheer: 'ok' } },
        gift: { used: 1, max: 1 },
        date: { used: 1, max: 1 },
        emote: { used: 2, max: 5 },
      },
    }));
    await sendEmote(page);
    await expectSaid(page, LABELS.emoteSent);
    await expectHelps(page, 1);
    await expect(helpOf(page, 'clean')).toHaveAttribute('aria-disabled', 'true');
    await expectUses(page, 'gift', 0, 1);
    await expectUses(page, 'date', 0, 1);
    await expectUses(page, 'emote', 3, 5);
    await expect(drawn(page, drawing('está bien')).first(), 'it is still there').toBeVisible();
  });

  test('E06-REQ-84 (R51): a read that left before a gift does not undo what it answered', async ({
    page,
  }) => {
    await visiting(page, { stats: HUNGRY });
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

    await give(page, TOY, 2);
    await expectSaid(page, LABELS.giftSent);
    release();
    await page.waitForTimeout(500);

    await expectUses(page, 'gift', 0, 1);
  });
});

test('E06-REQ-84 (R91, D-E06-37, D-E06-82): its owner has the toy without a news mark, and nothing of who gave it nor of an Emote', async ({
  page,
  browser,
  baseURL,
}) => {
  await visiting(page, { stats: HUNGRY });
  const context = await browser.newContext({ baseURL: baseURL as string });
  try {
    await useOwnAddress(context, baseURL as string);
    const owner = await context.newPage();
    await enter(owner, IRIS, OTHER_FAMILY.code);
    const ever = await watchFor(owner, [NOA, FAMILY.name, ...RESULTS, LABELS.giftRow, WORDS.emote]);

    await give(page, TOY, 2);
    await expectSaid(page, LABELS.giftSent);
    await helpsReady(page);
    await sendEmote(page);
    await expectSaid(page, LABELS.emoteSent);
    await Promise.all([
      reading(owner, LIST, () => comeBackToTheApp(owner)),
      owner.waitForResponse((answer) => answer.url().endsWith(ITEMS_PATH)),
    ]);
    await owner.waitForTimeout(300);

    await expect(newsTab(owner)).toHaveCount(0);
    await expect(backpackTab(owner)).toBeVisible();
    await openBackpack(owner);
    await expect(tile(owner, TOY, 1)).toBeVisible();
    expect(await ever()).toEqual([]);
    expect(await everyWord(owner)).not.toContain(NOA);
    // «Mientras no estabas» does tell who it was (E08), and a reload asks for it.
    markAsSeen(IRIS);
    await owner.reload();
    await expect(newsTab(owner)).toHaveCount(0);
    expect(await everyWord(owner)).not.toContain(NOA);
  } finally {
    await context.close();
  }
});

test.describe('layout', () => {
  for (const [width, height] of SIZES) {
    test(`E06-REQ-79 to E06-REQ-83: at ${width}×${height}, the three buttons, both sheets with nine items and the question`, {
      tag: '@desktop',
    }, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await visiting(page, { stats: { ...HUNGRY, food: 7000 } }, ALL_NINE);
      // Without it, what follows would only run out of time.
      await expect(sendOf(page, 'date')).toBeVisible();

      const places = [];
      for (const kind of SEND_KEYS) {
        const key = sendOf(page, kind);
        await bringIntoView(key);
        await expectInSight(key);
        const lines = await expectWritten(key, WORDS[kind]);
        expect(lines).toHaveLength(1);
        const icon = await boxOf(key.locator('svg').first());
        const square = await boxOf(squares(page, kind).first());
        const top = Math.min(...lines.map((line) => line.top));
        expect(icon.y + icon.height).toBeLessThanOrEqual(top + 1);
        expect(square.y, 'the squares go under the word').toBeGreaterThanOrEqual(top);
        for (const one of await squares(page, kind).all()) {
          expect(await boxOf(one)).toMatchObject({ width: 12, height: 12 });
        }
      }
      for (const kind of SEND_KEYS) places.push(await boxOf(sendOf(page, kind)));
      type Box = (typeof places)[0];
      const [gift, date, emote] = places as [Box, Box, Box];
      for (const box of places) expect(box.height).toBeGreaterThanOrEqual(64);
      for (const box of [date, emote]) {
        expect(Math.abs(gift.width - box.width)).toBeLessThanOrEqual(1);
      }
      // Three columns, or one (R174).
      if (gift.y === emote.y) {
        expect(date.y).toBe(gift.y);
        expect(gift.x).toBeLessThan(date.x);
        expect(date.x).toBeLessThan(emote.x);
      } else {
        expect([date.x, emote.x], 'or one over the other').toEqual([gift.x, gift.x]);
        expect(gift.y).toBeLessThan(date.y);
        expect(date.y).toBeLessThan(emote.y);
      }
      await expectRoom(page);
      expect(await sidewaysScroll(page)).toBeLessThanOrEqual(0);
      const whole = emote.x + emote.width - gift.x;
      await scrollDown(page);
      await expectInSight(sendOf(page, 'emote'));
      await expectApart(
        tabBar(page),
        SEND_KEYS.map((kind) => sendOf(page, kind)),
      );

      // «Elige un regalo», which scrolls inside.
      const sheet = await openSends(page, 'gift');
      const title = sheet.getByRole('heading', { name: LABELS.giftSheet });
      const reasons = { food: LABELS.notHungry, medicine: LABELS.isHealthy };
      await expectRows(page, ALL_NINE, reasons);
      await expectRoom(page);
      for (const at of [0, 4, 8]) {
        const one = giftRows(page).nth(at);
        await bringIntoView(one);
        await expectInSight(one);
        expect((await boxOf(one)).height).toBeGreaterThanOrEqual(64);
        for (const still of [title, closeOf(page, 'gift')]) await expectInSight(still);
        const lines = await expectWritten(one, (ITEMS[at] as Item).name);
        expect(lines, 'no word is broken').toHaveLength(1);
      }
      // What it says of the last row is in sight, and moves none (PINNED).
      const last = giftRows(page).nth(8);
      const before = await boxOf(last);
      await touch(last);
      const told = sheet.locator(LIVE).getByText(LABELS.isHealthy);
      await expectInSight(told);
      await expectUncut(told);
      expect(await boxOf(last)).toEqual(before);
      await bringIntoView(giftRows(page).nth(0));
      await touch(giftRows(page).nth(0));
      await expectInSight(sheet.locator(LIVE).getByText(LABELS.notHungry));

      // The question: a toy is always given.
      const at = ITEMS.indexOf(TOY);
      await giftRows(page).nth(at).click();
      const question = giftQuestion(page, TOY, MUSGO);
      await expectUncut(question.getByText(LABELS.giftQuestion(TOY.nameWithArticle, MUSGO)));
      for (const one of [giveKey(page, TOY, MUSGO), refuseKey(page, TOY, MUSGO)]) {
        await bringIntoView(one);
        await expectInSight(one);
        const box = await boxOf(one);
        expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(48);
      }
      expect(await sidewaysScroll(page)).toBeLessThanOrEqual(0);
      await refuseKey(page, TOY, MUSGO).click();
      await closeOf(page, 'gift').click();

      // «Envía un emote»: three columns.
      await openSends(page, 'emote');
      await expectRoom(page);
      const boxes = [];
      for (const name of LABELS.emotes) {
        const option = emoteOption(page, name);
        await bringIntoView(option);
        await expectInSight(option);
        await expectInSight(closeOf(page, 'emote'));
        const lines = await expectWritten(option, name);
        const most = Math.min(2, name.split(' ').length);
        expect(
          lines.length,
          `«${name}»: two lines at most, and no word is broken`,
        ).toBeLessThanOrEqual(most);
      }
      for (const name of LABELS.emotes) boxes.push(await boxOf(emoteOption(page, name)));
      for (const box of boxes) expect(box.height).toBeGreaterThanOrEqual(64);
      expect(new Set(boxes.map(({ x }) => Math.round(x))).size).toBe(3);
      expect(new Set(boxes.map(({ y }) => Math.round(y))).size).toBe(2);
      expect(await sidewaysScroll(page)).toBeLessThanOrEqual(0);
      await closeOf(page, 'emote').click();

      // Without uses, and an egg, whose «Emote» takes the whole width.
      giveUses(NOA, 'gift', 1);
      giveUses(NOA, 'date', 1);
      giveUses(NOA, 'emote', 5);
      await refresh(page);
      await expectUses(page, 'gift', 0, 1);
      await expectUses(page, 'date', 0, 1);
      await expectUses(page, 'emote', 0, 5);
      await expectRoom(page);
      for (const kind of SEND_KEYS) {
        expect((await boxOf(sendOf(page, kind))).height).toBeGreaterThanOrEqual(64);
        await expectUncut(sendOf(page, kind));
      }
      givePet(IRIS, { warmth: 3 });
      await openClan(page);
      await openVisit(page, listed(page, LABELS.egg), LABELS.egg);
      expect(Math.abs((await boxOf(sendOf(page, 'emote'))).width - whole)).toBeLessThanOrEqual(1);
      await expectRoom(page);
    });

    test(`E06-REQ-84 (R112): at ${width}×${height}, what is said is over the three buttons and in view, and so is «Reintentar»`, {
      tag: '@desktop',
    }, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await visiting(page, { stats: HUNGRY });
      await refuseSend(page, 'emote', failure(409, 'conflict'));

      await sendEmote(page);
      await expectSaid(page, LABELS.actionFailed);
      await expectInSight(retry(page));
      await expect(sendOf(page, 'date')).toBeVisible();
      const [message, again, key, helps] = [
        await boxOf(said(page, LABELS.actionFailed)),
        await boxOf(retry(page)),
        await boxOf(sendOf(page, 'gift')),
        await boxOf(helpOf(page, 'cheer')),
      ];
      expect(message.y).toBeGreaterThanOrEqual(helps.y + helps.height);
      expect(again.y).toBeGreaterThanOrEqual(message.y + message.height);
      expect(key.y).toBeGreaterThanOrEqual(again.y + again.height);
      for (const kind of ['date', 'emote'] as const) {
        expect((await boxOf(sendOf(page, kind))).y).toBeGreaterThanOrEqual(again.y + again.height);
      }
      await retry(page).click();
      await expectSaid(page, LABELS.emoteSent);
      await expectInSight(said(page, LABELS.emoteSent));
      expect(await sidewaysScroll(page)).toBeLessThanOrEqual(0);
    });
  }

  test('E06-REQ-79, E06-REQ-80 (R117): with forced colours: a spent button, a row that can be given and one that cannot, and the squares', {
    tag: '@desktop',
  }, async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    giveUses(NOA, 'emote', 2);
    await visiting(page, { stats: HUNGRY });
    const border = (target: Locator) =>
      target.evaluate((element) => {
        const { borderTopStyle, borderTopWidth } = getComputedStyle(element);
        return Number.parseFloat(borderTopWidth) > 0 ? borderTopStyle : 'none';
      });

    expect(await border(sendOf(page, 'gift'))).toBe('solid');
    const usable = await linesLeft(sendOf(page, 'gift'));
    const painted = (target: Locator) =>
      target.evaluate((element) => {
        const style = getComputedStyle(element);
        const keeps = style.getPropertyValue('forced-color-adjust') === 'none';
        return [
          keeps ? style.backgroundColor : 'of the system',
          style.borderTopWidth,
          style.borderTopStyle,
          element.innerHTML,
        ].join(' ');
      });
    expect(await painted(squares(page, 'emote').first())).not.toBe(
      await painted(squares(page, 'emote').last()),
    );
    await openSends(page, 'gift');
    expect(await border(giftOption(page, FOOD, 3))).toBe('solid');
    expect(await border(giftOption(page, MEDICINE, 4, LABELS.isHealthy))).toBe('dashed');
    await closeOf(page, 'gift').click();
    giveUses(NOA, 'gift', 1);
    await refresh(page);
    await expectUses(page, 'gift', 0, 1);

    expect(await border(sendOf(page, 'gift'))).toBe('dashed');
    expect(await linesLeft(sendOf(page, 'gift'))).not.toBe(usable);
    await expect(sendOf(page, 'gift').locator('svg').nth(1)).toBeVisible();
  });
});

test('E06-REQ-79, E06-REQ-82, E06-REQ-83 (R117): with the keyboard: the order, both sheets, the question, Esc and the focus after each one', {
  tag: '@desktop',
}, async ({ page }) => {
  await visiting(page, { stats: HUNGRY });
  await refuseHelp(page, failure(409, 'conflict'));
  await helpKey(page, 'cheer').focus();
  await page.keyboard.press('Enter');
  await expect(retry(page)).toBeVisible();
  const order = [
    retry(page),
    sendKey(page, 'gift'),
    sendKey(page, 'date'),
    sendKey(page, 'emote'),
    homeTab(page),
  ];
  for (const next of order) {
    await page.keyboard.press('Tab');
    await expect(next).toBeFocused();
    await expect(next, 'its ring is seen').toHaveCSS('outline-style', 'solid');
    await expectInSight(next);
  }
  for (let back = 0; back < 3; back += 1) await page.keyboard.press('Shift+Tab');
  await expect(sendKey(page, 'gift')).toBeFocused();

  // «Elige un regalo», Esc, and again to the question.
  await page.keyboard.press('Space');
  await expect(giftOption(page, FOOD, 3)).toBeFocused();
  await expectFocusKept(page, giftSheet(page), 5);
  await page.keyboard.press('Escape');
  await expect(dialogs(page)).toHaveCount(0);
  await expect(sendKey(page, 'gift')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(giftOption(page, FOOD, 3)).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(giftOption(page, TOY, 2)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(refuseKey(page, TOY, MUSGO)).toBeFocused();
  await expectNothingBehind(giftQuestion(page, TOY, MUSGO));
  await expectFocusKept(page, giftQuestion(page, TOY, MUSGO), 3);
  await page.keyboard.press('Escape');
  await expect(giftOption(page, TOY, 2)).toBeFocused();
  await expect(giftSheet(page)).toBeVisible();

  // A row that cannot be given takes the focus, and says why.
  await page.keyboard.press('Tab');
  await expect(giftOption(page, MEDICINE, 4, LABELS.isHealthy)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(giftSheet(page).locator(LIVE).filter({ hasText: LABELS.isHealthy })).toHaveCount(1);
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Space');
  await expect(refuseKey(page, TOY, MUSGO)).toBeFocused();
  await letGo(page);
  await giveKey(page, TOY, MUSGO).focus();
  await page.keyboard.press('Enter');
  await expectSaid(page, LABELS.giftSent);
  await expect(sendKey(page, 'gift', 0), 'still there without uses').toBeFocused();

  // «Envía un emote», after «Cita» (R193).
  await page.keyboard.press('Tab');
  await expect(sendKey(page, 'date')).toBeFocused();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  for (const name of LABELS.emotes) {
    await expect(emoteOption(page, name)).toBeFocused();
    if (name !== LABELS.emotes[5]) await page.keyboard.press('Tab');
  }
  await expectFocusKept(page, emoteSheet(page), 7);
  await emoteOption(page, LABELS.emotes[1]).focus();
  await page.keyboard.press('Space');
  await expectSaid(page, LABELS.emoteSent);
  await expect(sendKey(page, 'emote', 4)).toBeFocused();
});

test.describe('«Regalar» in Mochila (R118)', () => {
  const giveIn = (page: Page, item: Item) => button(itemSheet(page, item), LABELS.give);
  const goToClan = (page: Page, item: Item) => button(itemSheet(page, item), LABELS.goToClan);
  const where = (page: Page, item: Item) =>
    itemSheet(page, item).getByText(LABELS.visitToGive, { exact: true });

  async function atMochila(page: Page, items: Record<string, number> = SOME) {
    givePet(NOA, well('Nube'));
    givePet(IRIS, { name: MUSGO, stats: HUNGRY });
    giveItems(NOA, items);
    await enter(page);
    await openBackpack(page);
  }

  test('E06-REQ-91: of every item: it says where, sends nothing and spends nothing', async ({
    page,
  }) => {
    await atMochila(page, ALL_NINE);
    const { sent } = requestsOf(page);

    for (const [at, item] of ITEMS.entries()) {
      const sheet = await openSheet(page, item, at + 1);
      await expect(useButton(page, item)).toBeFocused();
      await expect(where(page, item)).toHaveCount(0);
      await expect(goToClan(page, item)).toHaveCount(0);
      const [use, give] = [await boxOf(useButton(page, item)), await boxOf(giveIn(page, item))];
      expect(give.y, 'under «Usar»').toBeGreaterThanOrEqual(use.y + use.height);
      expect([give.x, give.width]).toEqual([use.x, use.width]);

      await giveIn(page, item).click();

      await expect(where(page, item)).toBeVisible();
      await expect(goToClan(page, item)).toBeFocused();
      await expect(giveIn(page, item)).toHaveCount(0);
      await expect(sheet.getByRole('button')).toHaveCount(3);
      expect((await boxOf(goToClan(page, item))).width).toBe(use.width);
      await button(sheet, LABELS.close).click();
      await expect(sheet).toHaveCount(0);
      await expect(tile(page, item, at + 1)).toBeFocused();
    }

    expect(sent.filter(({ method }) => method === 'POST')).toEqual([]);
    expect(ITEMS.map((item) => stackOf(item))).toEqual(ITEMS.map((_, at) => at + 1));
    // Closed, it starts again.
    await openSheet(page, FOOD, 1);
    await expect(giveIn(page, FOOD)).toBeVisible();
  });

  test('E06-REQ-91: the main button is «Usar» before, and «Ir al Clan» after', async ({ page }) => {
    await atMochila(page);
    await openSheet(page, FOOD, 3);
    const paint = (target: Locator) =>
      target.evaluate((element) => getComputedStyle(element).backgroundColor);
    const [main, other] = [await paint(useButton(page, FOOD)), await paint(giveIn(page, FOOD))];
    expect(main).not.toBe(other);

    await giveIn(page, FOOD).click();

    expect(await paint(goToClan(page, FOOD))).toBe(main);
    expect(await paint(useButton(page, FOOD))).toBe(other);
  });

  test('E06-REQ-91: «Ir al Clan» closes the sheet and opens the tab, in the place of Mochila', async ({
    page,
  }) => {
    await atMochila(page);
    await openSheet(page, FOOD, 3);
    await giveIn(page, FOOD).click();

    await goToClan(page, FOOD).click();

    await expect(clanTitle(page)).toBeVisible();
    await expect(dialogs(page)).toHaveCount(0);
    await expect(clanTab(page)).toHaveAttribute('aria-current', 'page');
    await page.goBack();
    await expect(shown(page, petNamed('Nube')), 'and back goes to Casa').toBeVisible();
    await expect(backpack(page)).toHaveCount(0);
  });

  test('E06-REQ-91: «Usar» still works after it, and with the gift of the day spent it is the same', async ({
    page,
  }) => {
    giveUses(NOA, 'gift', 1);
    await atMochila(page);
    await openSheet(page, FOOD, 3);
    await giveIn(page, FOOD).click();
    await expect(where(page, FOOD)).toBeVisible();

    await useButton(page, FOOD).click();

    await expect(
      page.getByRole('dialog', {
        name: LABELS.useQuestion(FOOD.nameWithArticle, 'Nube'),
        exact: true,
      }),
    ).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(where(page, FOOD), 'until the sheet closes').toBeVisible();
  });

  test('E06-REQ-91 (D-E06-83): without a connection too', async ({ page }) => {
    await atMochila(page);
    await openSheet(page, itemOf(TOY.id), 2);
    await page.context().setOffline(true);
    await expectOfflineBand(page);

    await giveIn(page, TOY).click();
    await expect(where(page, TOY)).toBeVisible();
    await goToClan(page, TOY).click();

    await expect(itemSheet(page, TOY)).toHaveCount(0);
    await expect(clanTab(page)).toHaveAttribute('aria-current', 'page');
    await page.context().setOffline(false);
  });

  test('E06-REQ-91: with the keyboard: «Cerrar», «Usar», «Regalar»', async ({ page }) => {
    await atMochila(page);
    await tile(page, FOOD, 3).focus();
    await page.keyboard.press('Enter');
    await expect(useButton(page, FOOD)).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(button(itemSheet(page, FOOD), LABELS.close)).toBeFocused();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await expect(giveIn(page, FOOD)).toBeFocused();

    await page.keyboard.press('Space');

    await expect(goToClan(page, FOOD)).toBeFocused();
    await letGo(page);
    await page.keyboard.press('Enter');
    await expect(clanTitle(page)).toBeVisible();
  });

  test('E06-REQ-91 (R124): «Ir al Clan» takes nothing for its first 400 ms, and looks as always', async ({
    page,
  }) => {
    await page.clock.install();
    await atMochila(page);
    await openSheet(page, FOOD, 3);
    // Longer than the wait: it counts from when «Ir al Clan» comes, and not from the sheet.
    await page.clock.runFor(2000);
    await stopTheClock(page);
    await giveIn(page, FOOD).click();
    const go = goToClan(page, FOOD);
    await untilThere(page, go);
    const look = () =>
      go.evaluate((element) => {
        const { borderTopStyle, backgroundColor, color } = getComputedStyle(element);
        return [borderTopStyle, backgroundColor, color].join(' ');
      });
    const early = await look();

    await touch(go);
    await page.clock.runFor(200);
    await touch(go);
    await page.keyboard.press('Enter');
    await page.clock.runFor(20);
    await expect(itemSheet(page, FOOD)).toBeVisible();
    await page.clock.runFor(HOLD_MS);

    expect(await look()).toBe(early);
    await expect(go).toBeFocused();
    await go.click();
    await page.clock.runFor(100);
    await expect(clanTitle(page)).toBeVisible();
  });
});

test('E06-REQ-84: a gift, a help and an Emote in the same visit do not count for one another', async ({
  page,
}) => {
  await visiting(page, { stats: HUNGRY });

  await helpKey(page, 'clean').click();
  await expect(said(page, LABELS.helped.clean(MUSGO))).toBeVisible();
  await helpsReady(page);
  await give(page, FOOD, 3);
  await expectSaid(page, LABELS.giftSent);
  await helpsReady(page);
  await sendEmote(page);
  await expectSaid(page, LABELS.emoteSent);

  await expectHelps(page, 2);
  await expectUses(page, 'gift', 0, 1);
  await expectUses(page, 'emote', 4, 5);
  await expect(row(page, 'help')).toBeVisible();
  expect(helpsWritten(NOA)).toEqual({ uses: 1, facts: 1 });
});

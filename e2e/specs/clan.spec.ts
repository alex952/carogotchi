/**
 * Story 6.1: a Member sees the whole Clan, who needs help, and visits the Carogotchis of the others.
 * Screens and the list of tests in `apps/api/test/CONTRACTS-6.1.md`; steps in `support/social.ts`; texts
 * in `support/labels.ts`. None has `@ci` (D-E06-33).
 */
import {
  announced,
  failure,
  hold,
  home,
  isForScreenReadersOnly,
  retry,
  said,
} from '../support/adoption';
import {
  backpackTab,
  carodexTab,
  clanTab,
  countMessages,
  drawingOf,
  expectApart,
  expectBar,
  expectThreeSeconds,
  homeTab,
  listenFor,
  marksOf,
  stopTheClock,
  tabBar,
  tabsReady,
  untilSaid,
  wallTab,
  watchFor,
} from '../support/backpack';
import { careKey, STATS, statMeter, tokenColour } from '../support/care';
import { everyWord, reading, setAvatar } from '../support/carodex';
import { freshClanAdmin } from '../support/clan';
import { useOwnAddress } from '../support/client';
import {
  badgeBox,
  bringIntoView,
  buttonsOf,
  drawnBadge,
  expectPressed,
  strip as homeStrip,
  shown,
  thumbnail,
} from '../support/collection';
import {
  addFamily,
  addMembers,
  givePet,
  givePets,
  giveUses,
  localSql,
  MINUTES_TO_GROW,
  makeFamilyAdmin,
  removeFamily,
  retireProfile,
  takePetAway,
} from '../support/database';
import { button, profile, redeemCode, signOut, tabTo, typePin } from '../support/entry';
import { expectOfflineBand } from '../support/entry-notices';
import {
  expectFocusOn,
  expectStill,
  expectUncut,
  headingOne,
  meButton,
  openMe,
  scrollDown,
  scrollTop,
  sidewaysScroll,
} from '../support/families';
import { DATES_TO_GO } from '../support/friendship';
import { INVENTED_CLAN_NAME } from '../support/invented-names';
import { LABELS } from '../support/labels';
import { comeBackToTheApp, expectInSight } from '../support/pin-session';
import { layers, sprite } from '../support/scene';
import { expectRoom } from '../support/scene-states';
import {
  altering,
  asleep,
  atClan,
  back,
  boxOf,
  CLAN,
  card,
  cards,
  changeNamed,
  clanMain,
  clanReady,
  clanTitle,
  drawn,
  enter,
  expectOpen,
  expectUses,
  FAMILY,
  families,
  GIL,
  HELPS,
  helpName,
  IRIS,
  insideFamily,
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
  requestsOf,
  row,
  SEND_KEYS,
  SIZES,
  sad,
  scrollTo,
  sendAway,
  sendKey,
  sendOf,
  sick,
  spentKeys,
  squares,
  strip,
  unfold,
  VISIT,
  visitMain,
  visitsWritten,
  well,
} from '../support/social';
import { expect, type Locator, type Page, test } from '../support/test';
import { closeSessionsOf, gilEnters } from '../support/use-items';

test.skip(!!process.env.E2E_BASE_URL, 'needs the local operator secret and a local database');
test.beforeEach(({ context, baseURL }) => useOwnAddress(context, baseURL as string));

/** Families of a single test. The first name has 24 letters. */
const WIDE_FAMILY = { name: 'Olivo de las Mil Colinas', code: '2727HMES27' };
const NOBODY = { name: 'Olivo Veintiocho', code: '2828HMES28' };

test.beforeEach(async ({ request, baseURL }) => {
  // Starts the Clan on an empty database.
  await freshClanAdmin(request, baseURL as string);
  addFamily(FAMILY.name, FAMILY.code);
  addMembers(FAMILY.name, [NOA, GIL], PIN);
  addFamily(OTHER_FAMILY.name, OTHER_FAMILY.code);
  addMembers(OTHER_FAMILY.name, [IRIS], PIN);
});
test.afterEach(() => {
  for (const { name } of [FAMILY, OTHER_FAMILY, WIDE_FAMILY, NOBODY]) removeFamily(name);
});

const [MUSGO, BROTE, NUBE, ZARZA, CARDO] = ['Musgo', 'Brote', 'Nube', 'Zarza', 'Cardo'] as const;
/** Members of the other Family who make its list long. */
const COUSINS = Array.from({ length: 9 }, (_, at) => `Prima ${at}`);

/** A Clan that scrolls: Iris and nine cousins, some of them with somebody at home. */
function longClan() {
  addMembers(OTHER_FAMILY.name, COUSINS, PIN);
  givePet(NOA, well(NUBE));
  givePet(IRIS, sick(MUSGO));
  givePets(COUSINS[7] as string, [well(ZARZA), well(CARDO)]);
}

/** That long Clan, unfolded down to `ZARZA`, which is in the middle of the window. */
async function deepInTheClan(page: Page) {
  longClan();
  await atClan(page);
  await unfold(page, OTHER_FAMILY.name, COUSINS[7] as string);
  const target = listed(page, petNamed(ZARZA));
  const top = await scrollTo(target);
  expect(top, 'the list scrolls').toBeGreaterThan(100);
  return { target, top };
}

/** Forward stays in Clan, and asks for no visit. */
async function expectNothingAhead(page: Page) {
  // The move of the page itself has ended.
  await page.waitForTimeout(300);
  const { pages, visits } = requestsOf(page);
  const ever = await watchFor(page, [LABELS.ofOwnerAndFamily(IRIS, OTHER_FAMILY.name)]);

  await page.goForward();
  await page.waitForTimeout(400);

  await expect(clanTitle(page)).toBeVisible();
  await expect(back(page)).toHaveCount(0);
  await expectBar(page, 'Clan');
  expect([...pages(), ...visits()]).toEqual([]);
  expect(await ever()).toEqual([]);
}

async function expectAsLeft(page: Page, { target, top }: { target: Locator; top: number }) {
  await expect(clanTitle(page)).toBeVisible();
  await expectOpen(listed(page, FAMILY.name));
  await expectOpen(listed(page, OTHER_FAMILY.name));
  await expectOpen(listed(page, COUSINS[7] as string));
  await expectOpen(listed(page, IRIS), false);
  await expect(target).toBeFocused();
  expect(Math.abs((await scrollTop(page)) - top)).toBeLessThanOrEqual(1);
}

test.describe('«Necesitan ayuda»', () => {
  test('E06-REQ-18, D-E06-31: the sick ones first and by name, with the badge of their state also asleep', async ({
    page,
  }) => {
    givePet(NOA, sick(NUBE));
    givePet(GIL, sick(CARDO));
    givePets(IRIS, [
      sad(BROTE),
      sick(MUSGO, { asleep: true, stage: 'adult', stats: { food: 0, energy: 2000 } }),
      sad(ZARZA, { asleep: true, stats: { food: 0, energy: 2000 } }),
    ]);
    await atClan(page);

    await expectBar(page, 'Clan');
    await expect(clanMain(page)).toBeVisible();
    await expect(meButton(page)).toBeVisible();
    await expect(page.getByRole('heading', { name: LABELS.needHelp, exact: true })).toBeVisible();
    await expect(strip(page).getByRole('listitem')).toHaveCount(4);
    for (const [at, [name, owner, state, badge]] of (
      [
        [CARDO, GIL, 'está malito', 'badge-sick'],
        [MUSGO, IRIS, 'está malito', 'badge-sick'],
        [BROTE, IRIS, 'está triste', 'badge-sad'],
        [ZARZA, IRIS, 'está triste', 'badge-sad'],
      ] as const
    ).entries()) {
      const one = cards(page).nth(at);
      await expect(one).toHaveAccessibleName(LABELS.needHelpCard(name, owner, state));
      await expect(one.getByText(name, { exact: true })).toBeVisible();
      await expect(one.getByText(LABELS.ofOwner(owner), { exact: true })).toBeVisible();
      await expect(one.locator(`.${badge}`)).toBeVisible();
      await expect(one.locator('.badge-sick, .badge-sad, .badge-sleep, .badge-egg')).toHaveCount(1);
      expect(await boxOf(sprite(one)), 'twice its size').toMatchObject({ width: 64, height: 64 });
    }
    // One's own is not there, though it is sick, and nobody is told so.
    await expect(strip(page).getByText(NUBE)).toHaveCount(0);
    await expect(page.getByText(LABELS.allWell)).toHaveCount(0);
  });

  test('E06-REQ-18: a badge is the drawing of DESIGN.md', async ({ page }) => {
    givePets(IRIS, [sick(MUSGO), sad(BROTE)]);
    await atClan(page);

    for (const [name, state, badge] of [
      [MUSGO, 'está malito', 'badge-sick'],
      [BROTE, 'está triste', 'badge-sad'],
    ] as const) {
      const mark = card(page, name, IRIS, state).locator(`.${badge}`);
      const icon = mark.locator('svg').or(mark.and(page.locator('svg')));
      expect(await drawingOf(icon.first(), 16)).toEqual(drawnBadge(badge));
      expect(await badgeBox(icon.first())).not.toBeNull();
    }
  });

  test('E06-REQ-19: with nobody, «¡Todos están bien!» under the heading, and nothing to touch', async ({
    page,
  }) => {
    givePet(NOA, sick(NUBE));
    givePets(IRIS, [well(MUSGO), asleep(BROTE), { warmth: 2 }]);
    await atClan(page);

    await expect(page.getByRole('heading', { name: LABELS.needHelp, exact: true })).toBeVisible();
    await expect(page.getByText(LABELS.allWell, { exact: true })).toBeVisible();
    await expect(strip(page)).toHaveCount(0);
    await expect(button(page, LABELS.allWell)).toHaveCount(0);
    await expect(listed(page, OTHER_FAMILY.name)).toBeVisible();
  });
});

test.describe('the Families', () => {
  test('E06-REQ-20: the own one first and unfolded; the others and every Member, folded', async ({
    page,
  }) => {
    givePets(NOA, [well(NUBE), asleep(ZARZA)]);
    givePets(IRIS, [
      sick(MUSGO, { asleep: true, stats: { food: 0, energy: 2000 } }),
      { warmth: 3 },
    ]);
    await atClan(page);

    await expect(page.getByRole('heading', { name: LABELS.families, exact: true })).toBeVisible();
    const names = await buttonsOf(families(page));
    expect(names.slice(0, 3)).toEqual([FAMILY.name, GIL, NOA]);
    await expectOpen(listed(page, FAMILY.name));
    await expectOpen(listed(page, NOA), false);
    await expectOpen(listed(page, OTHER_FAMILY.name), false);
    await expect(listed(page, IRIS)).toHaveCount(0);

    await unfold(page, NOA);
    const own = insideFamily(page, FAMILY.name);
    await expect(button(own, petNamed(NUBE))).toBeVisible();
    await expect(
      button(own, petNamed(ZARZA, 'está dormido', 'adulto')).locator('.badge-sleep'),
    ).toBeVisible();

    await unfold(page, OTHER_FAMILY.name, IRIS);
    // Here sleep wins, as in Casa, and an egg says neither whose it is nor how warm.
    const dozing = listed(page, petNamed(MUSGO, 'está dormido'));
    await expect(dozing.locator('.badge-sleep')).toBeVisible();
    await expect(dozing.locator('.badge-sick')).toHaveCount(0);
    await expect(dozing.getByText(MUSGO, { exact: true })).toBeVisible();
    await expect(listed(page, LABELS.egg).locator('.badge-egg')).toBeVisible();
    expect(await boxOf(sprite(dozing))).toMatchObject({ width: 64, height: 64 });

    await listed(page, OTHER_FAMILY.name).click();
    await expectOpen(listed(page, OTHER_FAMILY.name), false);
    await expect(dozing).toHaveCount(0);
    await listed(page, FAMILY.name).click();
    await expectOpen(listed(page, FAMILY.name), false);
    await expect(listed(page, NOA)).toHaveCount(0);
  });

  test('E06-REQ-20, D-E06-22: without any Carogotchi, its avatars and «Aún sin Carogotchi»; without anybody, only that', async ({
    page,
  }) => {
    givePet(NOA, well(NUBE));
    addMembers(OTHER_FAMILY.name, COUSINS.slice(0, 2), PIN);
    addFamily(NOBODY.name, NOBODY.code);
    addMembers(NOBODY.name, ['Vera 28'], PIN);
    retireProfile('Vera 28');
    await atClan(page);
    await unfold(page, OTHER_FAMILY.name, NOBODY.name);

    const without = insideFamily(page, OTHER_FAMILY.name);
    await expect(without.getByText(LABELS.noPetYet, { exact: true })).toHaveCount(1);
    await expect(without.getByText(LABELS.noPetYet, { exact: true })).toBeVisible();
    await expect(without.locator('.avatar')).toHaveCount(3);
    const tops = await without
      .locator('.avatar')
      .evaluateAll((all) => all.map((one) => Math.round(one.getBoundingClientRect().top)));
    expect(new Set(tops).size, 'in a row').toBe(1);
    // Nobody reads who they are, but a screen reader says it (D-E06-47).
    const faces = without.getByRole('listitem').filter({ has: page.locator('.avatar') });
    await expect(faces).toHaveText([IRIS, COUSINS[0] as string, COUSINS[1] as string]);
    for (const one of await faces.all()) {
      expect(await isForScreenReadersOnly(one.getByText(/./))).toBe(true);
      expect(await one.ariaSnapshot()).toMatch(/Iris 26|Prima [01]/);
    }
    await expect(without.getByRole('button'), 'only the Family').toHaveCount(1);

    const empty = insideFamily(page, NOBODY.name);
    await expect(empty.getByText(LABELS.noPetYet, { exact: true })).toBeVisible();
    await expect(empty.locator('.avatar')).toHaveCount(0);
    await expect(empty.getByRole('button')).toHaveCount(1);
    await expect(page.getByText('Vera 28')).toHaveCount(0);

    // In a Family that has some, a Member without any opens and says so.
    const own = insideFamily(page, FAMILY.name);
    await expect(own.getByText(LABELS.noPetYet)).toHaveCount(0);
    await unfold(page, GIL);
    await expect(own.getByText(LABELS.noPetYet, { exact: true })).toHaveCount(1);
  });

  test('E06-REQ-20: nothing is said of one that rests, nor of a retired Member and theirs', async ({
    page,
  }) => {
    addMembers(OTHER_FAMILY.name, ['Vera 26'], PIN);
    givePets(IRIS, [
      well(MUSGO, { stage: 'adult' }),
      well(ZARZA, { stage: 'adult', resting: true, minutesAlone: 60 }),
    ]);
    givePet('Vera 26', sick(CARDO));
    retireProfile('Vera 26');
    makeFamilyAdmin(NOA);
    await atClan(page);
    await unfold(page, OTHER_FAMILY.name, IRIS);

    await expect(listed(page, petNamed(MUSGO, 'está bien', 'adulto'))).toBeVisible();
    const words = await everyWord(page);
    for (const secret of [ZARZA, CARDO, 'Vera 26']) expect(words).not.toContain(secret);
    await expect(page.getByText(LABELS.allWell, { exact: true })).toBeVisible();
  });

  test('E06-REQ-20: the faces are those of each Member', async ({ page }) => {
    setAvatar(IRIS, 6);
    givePet(NOA, well(NUBE));
    givePet(IRIS, sick(MUSGO));
    await atClan(page);
    await unfold(page, OTHER_FAMILY.name);
    const faceIn = (scope: Locator) => scope.locator('.avatar svg').first().innerHTML();
    const face = await faceIn(listed(page, IRIS));
    expect(face).not.toBe(await faceIn(listed(page, GIL)));

    await openVisit(page, card(page, MUSGO), MUSGO);

    expect(await faceIn(visitMain(page, MUSGO))).toBe(face);
  });
});

test.describe('touching a Carogotchi', () => {
  test('E06-REQ-21: one of another opens its visit, which is written down once a day', async ({
    page,
  }) => {
    givePet(IRIS, sick(MUSGO));
    await atClan(page);
    const { posts, visits, pages } = requestsOf(page);

    await openVisit(page, card(page, MUSGO), MUSGO);

    const path = `/api/carogotchis/${petIdNamed(MUSGO)}`;
    expect(visits()).toEqual([expect.objectContaining({ path: `${path}/visit`, body: '{}' })]);
    expect(pages().map((one) => [one.path, one.refresh])).toEqual([[path, undefined]]);
    expect(posts()).toHaveLength(1);
    expect(visitsWritten(NOA)).toEqual({ rows: 1, facts: 1 });

    // Each time that it opens, though the server has nothing more to write.
    await back(page).click();
    await clanReady(page);
    await unfold(page, OTHER_FAMILY.name, IRIS);
    await openVisit(page, listed(page, petNamed(MUSGO, 'está malito')), MUSGO);
    expect(visits()).toHaveLength(2);
    expect(visitsWritten(NOA)).toEqual({ rows: 1, facts: 1 });
  });

  test('E06-REQ-21: one of the same Family is visited too', async ({ page }) => {
    givePet(GIL, well(BROTE));
    await atClan(page);
    await unfold(page, GIL);

    await openVisit(page, listed(page, petNamed(BROTE)), BROTE);

    await expect(
      visitMain(page, BROTE).getByText(LABELS.ofOwnerAndFamily(GIL, FAMILY.name), { exact: true }),
    ).toBeVisible();
    expect(visitsWritten(NOA).rows).toBe(1);
  });

  test('E06-REQ-21: one’s own goes to Casa with that one, and visits nobody', async ({ page }) => {
    givePets(NOA, [well(NUBE), sick(ZARZA)]);
    await atClan(page);
    await unfold(page, NOA);
    const { posts, pages } = requestsOf(page);

    await listed(page, petNamed(ZARZA, 'está malito')).click();

    await expectBar(page, 'Casa');
    await expectPressed(page, petNamed(ZARZA, 'está malito'));
    await expect(shown(page, petNamed(ZARZA, 'está malito'))).toBeVisible();
    await openClan(page);
    await listed(page, petNamed(NUBE)).click();
    await expectPressed(page, petNamed(NUBE));
    expect(posts()).toEqual([]);
    expect(pages()).toEqual([]);
    expect(visitsWritten(NOA)).toEqual({ rows: 0, facts: 0 });
  });
});

/** The one over the drawing, as in Casa. Its class is not pinned: that of a thumbnail is. */
const sceneBadge = (page: Page) => page.locator('.pet-screen .badge svg');

/**
 * Nothing on the page cares for it, changes it or gives a figure of it, except for the three helps and
 * «Regalo» of one that is not an egg, and «Emote» (E06-REQ-22, E06-REQ-52, E06-REQ-79, INV-7).
 */
async function expectOnlyToLookAt(page: Page, name: string, itsDrawing: string) {
  // No meter of a stat: the only one is that of «Amistad», which an egg does not have (R170, R194).
  const meters = name === LABELS.egg ? 0 : 1;
  await expect(page.getByRole('meter')).toHaveCount(meters);
  await expect(page.getByRole('meter', { name: LABELS.friendship })).toHaveCount(meters);
  for (const label of [
    ...Object.values(LABELS.keys),
    ...Object.values(LABELS.raiseWith),
    LABELS.warmth,
    LABELS.aboutToHatch,
  ]) {
    await expect(button(page, label), label).toHaveCount(0);
  }
  await expect(page.getByRole('textbox')).toHaveCount(0);
  const screen = visitMain(page, name);
  const buttons = await buttonsOf(screen);
  const others = [
    ...HELPS.map((help) => helpName(help, 3)),
    LABELS.sendButton(LABELS.giftRow, 1),
    LABELS.sendButton(LABELS.dateRow, 1),
    LABELS.sendButton(LABELS.emoteRow, 5),
  ];
  expect(buttons.filter((one) => one !== LABELS.back && one !== itsDrawing)).toEqual(
    name === LABELS.egg ? others.slice(-1) : others,
  );
  await expect(screen.locator('a, input, [role="link"]')).toHaveCount(0);
}

test.describe('the visit', () => {
  test('E06-REQ-22, E06-REQ-23, E06-REQ-24: a sick baby: its head, its drawing and its squares', async ({
    page,
  }) => {
    givePet(IRIS, sick(MUSGO));
    await atClan(page);

    await openVisit(page, card(page, MUSGO), MUSGO);

    const screen = visitMain(page, MUSGO);
    await expectBar(page, 'Clan');
    await expect(headingOne(page, MUSGO)).toBeVisible();
    await expect(back(page)).toBeFocused();
    await expect(
      screen.getByText(LABELS.ofOwnerAndFamily(IRIS, OTHER_FAMILY.name), { exact: true }),
    ).toBeVisible();
    await expect(screen.locator('.avatar')).toHaveCount(1);
    const frame = screen.locator('.device-frame');
    await expect(frame.getByRole('heading', { level: 1 })).toHaveText(MUSGO);
    const itsDrawing = LABELS.visitedPet(MUSGO, 'cría', IRIS, 'está malito');
    await expect(drawn(page, itsDrawing).first()).toBeVisible();
    expect(await drawingOf(sceneBadge(page), 16)).toEqual(drawnBadge('badge-sick'));
    await expect(
      screen.getByRole('heading', { name: LABELS.helpSection, exact: true }),
    ).toBeVisible();
    await expectUses(page, 'help', 3, 3);
    await expectUses(page, 'gift', 1, 1);
    await expectUses(page, 'date', 1, 1);
    await expectUses(page, 'emote', 5, 5);
    await expectOnlyToLookAt(page, MUSGO, itsDrawing);
    // Under the frame, from top to bottom.
    const tops = [];
    const friendship = page.getByRole('meter', { name: LABELS.friendship });
    for (const part of [
      frame,
      row(page, 'help'),
      sendOf(page, 'gift'),
      sendOf(page, 'date'),
      sendOf(page, 'emote'),
      friendship,
    ]) {
      tops.push((await boxOf(part)).y);
    }
    expect(tops[1]).toBeGreaterThan(tops[0] as number);
    expect(tops[2]).toBeGreaterThan(tops[1] as number);
    expect(tops.slice(3, 5), 'side by side').toEqual([tops[2], tops[2]]);
    const lefts = [];
    for (const kind of SEND_KEYS) lefts.push((await boxOf(sendOf(page, kind))).x);
    expect(lefts, '«Regalo», «Cita» and «Emote»').toEqual(lefts.toSorted((a, b) => a - b));
    expect(tops[5], 'the card is under them (R170)').toBeGreaterThan(tops[2] as number);
    // The answer has every figure of it, and the screen has none.
    const words = (await screen.innerText())
      .replaceAll(IRIS, '')
      // How a screen reader has the squares.
      .replace(LABELS.usesLeft(LABELS.helpsToday, 3, 3), '')
      // The dates that are left for the egg, once: the only figure of the card (story 7.2, R255).
      .replace(DATES_TO_GO, '');
    expect(words).not.toMatch(/\d/);
  });

  test('E06-REQ-22, E06-REQ-24: an adult asleep, though it is sick', async ({ page }) => {
    givePet(IRIS, sick(ZARZA, { asleep: true, stage: 'adult', stats: { food: 0, energy: 2000 } }));
    await atClan(page);

    await openVisit(page, card(page, ZARZA), ZARZA);

    const itsDrawing = LABELS.visitedPet(ZARZA, 'adulto', IRIS, 'está dormido');
    await expect(drawn(page, itsDrawing).first()).toBeVisible();
    expect(await drawingOf(sceneBadge(page), 16)).toEqual(drawnBadge('badge-sleep'));
    await expectUses(page, 'help', 3, 3);
    // Asleep it is not available, and keeps its square (R174).
    await expectUses(page, 'date', 1, 1);
    await expectOnlyToLookAt(page, ZARZA, itsDrawing);
  });

  test('E06-REQ-22, E06-REQ-23, E06-REQ-24: an egg, about to hatch: «Huevo» and only «Emote»', async ({
    page,
  }) => {
    givePet(IRIS, { warmth: 5 });
    await atClan(page);
    await unfold(page, OTHER_FAMILY.name, IRIS);

    await openVisit(page, listed(page, LABELS.egg), LABELS.egg);

    const screen = visitMain(page, LABELS.egg);
    await expect(headingOne(page, LABELS.egg)).toBeVisible();
    await expect(
      screen.getByText(LABELS.ofOwnerAndFamily(IRIS, OTHER_FAMILY.name), { exact: true }),
    ).toBeVisible();
    await expect(drawn(page, LABELS.visitedEgg(IRIS)).first()).toBeVisible();
    await expectUses(page, 'emote', 5, 5);
    await expect(row(page, 'help')).toHaveCount(0);
    await expect(sendOf(page, 'gift')).toHaveCount(0);
    await expect(page.getByText(LABELS.helpSection, { exact: true })).toHaveCount(0);
    await expect(page.getByText(LABELS.giftRow, { exact: true })).toHaveCount(0);
    // Nor «Cita», nor the card «Amistad» (R170, R174).
    await expect(sendOf(page, 'date')).toHaveCount(0);
    await expect(page.getByText(LABELS.dateRow, { exact: true })).toHaveCount(0);
    await expect(page.getByText(LABELS.friendship, { exact: true })).toHaveCount(0);
    await expectOnlyToLookAt(page, LABELS.egg, LABELS.visitedEgg(IRIS));
  });

  test('E06-REQ-22: one that is ready to grow offers nothing, and touching it asks for nothing', async ({
    page,
  }) => {
    givePet(IRIS, well(BROTE, { growthMinutes: MINUTES_TO_GROW }));
    await atClan(page);
    await unfold(page, OTHER_FAMILY.name, IRIS);
    await openVisit(page, listed(page, petNamed(BROTE)), BROTE);
    const itsDrawing = LABELS.visitedPet(BROTE, 'cría', IRIS, 'está bien');
    await expectOnlyToLookAt(page, BROTE, itsDrawing);
    const { sent } = requestsOf(page);

    await drawn(page, itsDrawing).first().click();
    await headingOne(page, BROTE).click();
    await row(page, 'help').click();
    await page.waitForTimeout(500);

    expect(sent).toEqual([]);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(visitMain(page, BROTE)).toBeVisible();
  });

  test('E06-REQ-22 (D-E06-30): Casa says nothing of an owner', async ({ page }) => {
    givePets(NOA, [well(NUBE), { warmth: 2 }]);
    await enter(page);

    await expect(shown(page, petNamed(NUBE))).toBeVisible();
    await thumbnail(page, LABELS.eggAlt(2)).click();
    await expect(shown(page, LABELS.eggAlt(2))).toBeVisible();
    expect(await everyWord(page)).not.toContain(LABELS.ofOwner(NOA));
  });

  test('E06-REQ-23: the squares are the uses that whoever looks has left', async ({ page }) => {
    givePet(IRIS, sick(MUSGO));
    giveUses(NOA, 'help', 2);
    giveUses(NOA, 'emote', 1);
    giveUses(GIL, 'gift', 1);
    giveUses(IRIS, 'help', 3);
    await atClan(page);
    await openVisit(page, card(page, MUSGO), MUSGO);

    await expectUses(page, 'help', 1, 3);
    await expectUses(page, 'gift', 1, 1);
    await expectUses(page, 'emote', 4, 5);
  });

  test('E06-REQ-23: with all of them spent, and with more than there are, each button says «Mañana» and nothing else is said until one is touched', async ({
    page,
  }) => {
    givePet(IRIS, sick(MUSGO));
    giveUses(NOA, 'help', 3);
    giveUses(NOA, 'gift', 1);
    giveUses(NOA, 'date', 1);
    giveUses(NOA, 'emote', 7);
    await atClan(page);
    const ever = await watchFor(page, [LABELS.dailyLimit, LABELS.comeBackTomorrow]);
    await openVisit(page, card(page, MUSGO), MUSGO);

    await expectUses(page, 'help', 0, 3);
    await expectUses(page, 'gift', 0, 1);
    await expectUses(page, 'date', 0, 1);
    await expectUses(page, 'emote', 0, 5);
    await row(page, 'help').click();
    await page.waitForTimeout(200);
    expect(await ever()).toEqual([]);
    await expect(spentKeys(page)).toHaveCount(6);
  });

  test('E06-REQ-23 (D-E06-15): as many squares as the server says', async ({ page }) => {
    givePet(IRIS, sick(MUSGO));
    await atClan(page);
    await altering(page, PAGE, (body) => ({
      ...body,
      interactions: {
        help: { used: 1, max: 6, kinds: { feed: 'ok', clean: 'ok', cheer: 'ok' } },
        gift: { used: 0, max: 2 },
        date: { used: 1, max: 3 },
        emote: { used: 3, max: 4 },
      },
    }));

    await openVisit(page, card(page, MUSGO), MUSGO);

    await expectUses(page, 'help', 5, 6);
    await expectUses(page, 'gift', 2, 2);
    await expectUses(page, 'date', 2, 3);
    await expectUses(page, 'emote', 1, 4);
  });

  test('E06-REQ-22: a whole visit sends no care, and its owner sees no change in Casa', async ({
    page,
    browser,
    baseURL,
  }) => {
    givePet(IRIS, sick(MUSGO));
    const context = await browser.newContext({ baseURL: baseURL as string });
    try {
      await useOwnAddress(context, baseURL as string);
      const owner = await context.newPage();
      await enter(owner, IRIS, OTHER_FAMILY.code);
      const seen = async () => {
        const meters = [];
        for (const stat of STATS) {
          meters.push(await statMeter(owner, stat).getAttribute('aria-valuenow'));
        }
        return meters;
      };
      const before = await seen();
      await atClan(page);
      const { posts } = requestsOf(page);
      await openVisit(page, card(page, MUSGO), MUSGO);
      await reading(page, `/api/carogotchis/${petIdNamed(MUSGO)}`, () => comeBackToTheApp(page));
      await back(page).click();
      await expect(clanTitle(page)).toBeVisible();

      expect(posts().map(({ path }) => path.split('/').at(-1))).toEqual(['visit']);
      const ever = await watchFor(owner, [NOA]);
      await reading(owner, '/api/carogotchis', () => comeBackToTheApp(owner));
      await expect(shown(owner, petNamed(MUSGO, 'está malito'))).toBeVisible();
      expect(await seen()).toEqual(before);
      expect(await ever(), 'nobody is told of a visit').toEqual([]);
    } finally {
      await context.close();
    }
  });
});

test.describe('going back', () => {
  for (const [how, goBack] of [
    ['«Atrás»', (page: Page) => back(page).click()],
    ['the back of the browser', (page: Page) => page.goBack()],
  ] as const) {
    test(`E06-REQ-20 (D-E06-27): with ${how}, the Clan is as it was left, before it is read again`, async ({
      page,
    }) => {
      const left = await deepInTheClan(page);
      await openVisit(page, left.target, ZARZA);
      expect(await scrollTop(page), 'a visit opens at its top').toBe(0);
      const release = await hold(page, CLAN);
      const ever = await watchFor(page, [LABELS.loading]);

      await goBack(page);

      await expectAsLeft(page, left);
      expect(await ever()).toEqual([]);
      const read = page.waitForResponse((answer) => answer.url().endsWith(CLAN));
      release();
      await read;
      await page.waitForTimeout(300);
      await expectAsLeft(page, left);
      await expectBar(page, 'Clan');
    });
  }

  test('E06-REQ-20 (D-E06-27): to the card of the strip, if it was that one', async ({ page }) => {
    longClan();
    await atClan(page);
    await openVisit(page, card(page, MUSGO), MUSGO);

    await back(page).click();

    await expect(card(page, MUSGO)).toBeFocused();
    expect(await scrollTop(page)).toBe(0);
    await expectOpen(listed(page, OTHER_FAMILY.name), false);
  });

  test('E06-REQ-20 (D-E06-27): and to that of the Families, though it is in the strip too', async ({
    page,
  }) => {
    givePet(IRIS, sick(MUSGO));
    await atClan(page);
    await unfold(page, OTHER_FAMILY.name, IRIS);
    const inFamily = listed(page, petNamed(MUSGO, 'está malito'));
    await openVisit(page, inFamily, MUSGO);

    await back(page).click();

    await expect(inFamily).toBeFocused();
    await expect(card(page, MUSGO)).toBeVisible();
  });

  test('E06-REQ-20 (D-E06-27): after a visit, a change of tab still opens it at its top', async ({
    page,
  }) => {
    const left = await deepInTheClan(page);
    await openVisit(page, left.target, ZARZA);
    await back(page).click();
    await expectAsLeft(page, left);
    await clanReady(page);

    await backpackTab(page).click();
    await expectBar(page, 'Mochila');
    await openClan(page);

    expect(await scrollTop(page)).toBe(0);
    await expect(clanMain(page)).toBeFocused();
  });

  test('E06-REQ-20 (D-E06-27): forward and back again leaves the page where it was then', async ({
    page,
  }) => {
    const left = await deepInTheClan(page);
    await openVisit(page, left.target, ZARZA);
    await back(page).click();
    await expectAsLeft(page, left);
    const top = left.top - 60;
    await page.evaluate((y) => window.scrollTo(0, y), top);

    await page.goForward();
    await expect(visitMain(page, ZARZA)).toBeVisible();
    await back(page).click();

    await expectAsLeft(page, { target: left.target, top });
  });

  test('E06-REQ-20 (D-E06-27): it is never seen at its top first', async ({ page }) => {
    const left = await deepInTheClan(page);
    await openVisit(page, left.target, ZARZA);
    await page.evaluate((title) => {
      const seen: number[] = [];
      Object.assign(window, { clanTops: seen });
      const look = () => {
        if (document.querySelector('h1')?.textContent === title) seen.push(window.scrollY);
        requestAnimationFrame(look);
      };
      requestAnimationFrame(look);
    }, INVENTED_CLAN_NAME);

    await back(page).click();
    await expectAsLeft(page, left);
    await page.waitForTimeout(300);

    const tops = await page.evaluate(() => (window as unknown as { clanTops: number[] }).clanTops);
    expect(tops.length).toBeGreaterThan(0);
    // The first frame is counted before it is painted: the page has until then to put it back.
    expect(tops.slice(1).filter((top) => Math.abs(top - left.top) > 1)).toEqual([]);
  });

  test('E06-REQ-20 (PINNED): if that card is not there any more, the focus goes to the title and the scroll stays', async ({
    page,
  }) => {
    const left = await deepInTheClan(page);
    await openVisit(page, left.target, ZARZA);
    sendAway(ZARZA);

    await reading(page, CLAN, () => back(page).click());

    await expect(left.target).toHaveCount(0);
    await expect(clanTitle(page)).toBeFocused();
    expect(Math.abs((await scrollTop(page)) - left.top)).toBeLessThanOrEqual(1);
    await expectOpen(listed(page, COUSINS[7] as string));
  });

  test('E06-REQ-20 (D-E06-49): nor does it go to another card of the same one', async ({
    page,
  }) => {
    givePets(IRIS, [sick(MUSGO), sick(BROTE)]);
    await atClan(page);
    await unfold(page, OTHER_FAMILY.name, IRIS);
    await openVisit(page, card(page, MUSGO), MUSGO);
    changeNamed(MUSGO, "food = 5000, wellbeing = 'well'");

    await reading(page, CLAN, () => back(page).click());

    await expect(card(page, MUSGO)).toHaveCount(0);
    await expect(listed(page, petNamed(MUSGO)), 'its other card is still there').toBeVisible();
    await expect(clanTitle(page)).toBeFocused();
  });

  test('E06-REQ-20 (D-E06-35): «Clan» during a visit goes to the top of the list, with what was unfolded', async ({
    page,
  }) => {
    const left = await deepInTheClan(page);
    await openVisit(page, left.target, ZARZA);

    await clanTab(page).click();

    await expect(clanTitle(page)).toBeVisible();
    await expectBar(page, 'Clan');
    await expectOpen(listed(page, OTHER_FAMILY.name));
    await expectOpen(listed(page, COUSINS[7] as string));
    expect(await scrollTop(page)).toBe(0);
    // It is the step of before, and not another one on top of the visit.
    await page.goBack();
    await expectBar(page, 'Casa');
  });

  for (const [name, tab] of [
    ['Mochila', backpackTab],
    ['Carodex', carodexTab],
  ] as const) {
    test(`E06-REQ-20 (D-E06-35): «${name}» from a visit, and back goes to Casa, never into the visit`, async ({
      page,
    }) => {
      givePet(NOA, well(NUBE));
      givePet(IRIS, sick(MUSGO));
      await atClan(page);
      await openVisit(page, card(page, MUSGO), MUSGO);
      const { visits } = requestsOf(page);
      const ever = await watchFor(page, [LABELS.ofOwnerAndFamily(IRIS, OTHER_FAMILY.name)]);
      const seenAlready = await ever();

      await tab(page).click();
      await expectBar(page, name);
      await expect(visitMain(page, MUSGO)).toHaveCount(0);
      await page.goBack();
      await expectBar(page, 'Casa');
      await expect(careKey(page, 'feed')).toBeVisible();
      await page.waitForTimeout(300);

      await expectBar(page, 'Casa');
      expect(visits()).toEqual([]);
      expect(seenAlready).toHaveLength(1);
      // Forward goes to that tab, and there is nothing after it.
      await page.goForward();
      await expectBar(page, name);
      await page.goForward();
      await expectBar(page, name);
    });
  }

  test('E06-REQ-20 (D-E06-35): «Casa» from a visit and from Clan', async ({ page }) => {
    givePet(NOA, well(NUBE));
    givePet(IRIS, sick(MUSGO));
    await atClan(page);
    const start = await page.evaluate(() => history.length);
    await openVisit(page, card(page, MUSGO), MUSGO);
    await homeTab(page).click();
    await expectBar(page, 'Casa');
    await openClan(page);
    await homeTab(page).click();
    await expectBar(page, 'Casa');
    await openClan(page);
    await page.goBack();
    await expectBar(page, 'Casa');
    expect(await page.evaluate(() => history.length)).toBeLessThanOrEqual(start + 1);
  });

  test('E06-REQ-20 (D-E06-35): Clan takes the place of Mochila and of the Carodex, and they of it', async ({
    page,
  }) => {
    givePet(NOA, well(NUBE));
    await enter(page);

    for (const visited of [
      [clanTab, backpackTab],
      [backpackTab, clanTab],
      [carodexTab, clanTab],
      [clanTab, carodexTab, clanTab, backpackTab, clanTab],
    ]) {
      for (const tab of visited) {
        await tab(page).click();
        await expect(tab(page)).toHaveAttribute('aria-current', 'page');
      }
      await page.goBack();
      await expectBar(page, 'Casa');
    }
  });

  test('E06-REQ-20 (D-E06-27): on changing tab, and from «Yo», what was unfolded stays and it opens at its top', async ({
    page,
  }) => {
    await deepInTheClan(page);
    await listed(page, FAMILY.name).click();
    const stays = async () => {
      await expect(clanTitle(page)).toBeVisible();
      await expectOpen(listed(page, FAMILY.name), false);
      await expectOpen(listed(page, OTHER_FAMILY.name));
      await expectOpen(listed(page, COUSINS[7] as string));
      expect(await scrollTop(page)).toBe(0);
    };

    await backpackTab(page).click();
    await expectBar(page, 'Mochila');
    await openClan(page);
    await stays();
    await scrollDown(page);
    await homeTab(page).click();
    await expectBar(page, 'Casa');
    await openClan(page);
    await stays();
    await page.evaluate(() => window.scrollTo(0, 0));
    await openMe(page);
    await back(page).click();
    await stays();
    await expectBar(page, 'Clan');
  });

  test('E06-REQ-20: the tab of the screen does nothing', async ({ page }) => {
    const left = await deepInTheClan(page);
    const { clans } = requestsOf(page);

    await clanTab(page).click();
    await page.waitForTimeout(300);

    expect(clans()).toEqual([]);
    expect(await scrollTop(page)).toBe(left.top);
  });

  test('E06-REQ-21: forward from Clan opens the visit again', async ({ page }) => {
    givePet(IRIS, sick(MUSGO));
    await atClan(page);
    await openVisit(page, card(page, MUSGO), MUSGO);
    await back(page).click();
    await expect(clanTitle(page)).toBeVisible();

    await page.goForward();

    await expect(visitMain(page, MUSGO)).toBeVisible();
    await expectUses(page, 'help', 3, 3);
    await back(page).click();
    await expect(card(page, MUSGO)).toBeFocused();
  });

  test('E06-REQ-21 (D-E06-50): forward shows nothing of the visit of before until it is read again', async ({
    page,
  }) => {
    givePet(IRIS, sick(MUSGO));
    await atClan(page);
    await openVisit(page, card(page, MUSGO), MUSGO);
    await back(page).click();
    await expect(card(page, MUSGO)).toBeFocused();
    changeNamed(MUSGO, "name = 'Musgoso'");
    const { visits, pages } = requestsOf(page);
    const release = await hold(page, `/api/carogotchis/${petIdNamed('Musgoso')}`);

    await page.goForward();

    await expect(visitMain(page, LABELS.visit)).toBeVisible();
    await expect(announced(page, LABELS.loading)).toBeAttached();
    expect(await everyWord(page)).not.toContain(MUSGO);
    await expect(page.locator('[data-limit]')).toHaveCount(0);
    release();
    await expect(headingOne(page, 'Musgoso')).toBeVisible();
    expect(pages()).toHaveLength(1);
    expect(visits(), 'it opens as any other').toHaveLength(1);
  });

  test('E06-REQ-26 (D-E06-50): forward to one that has gone says so, and shows nothing of it', async ({
    page,
  }) => {
    givePet(IRIS, sick(MUSGO));
    await atClan(page);
    await openVisit(page, card(page, MUSGO), MUSGO);
    await back(page).click();
    await expect(card(page, MUSGO)).toBeFocused();
    sendAway(MUSGO);
    const ever = await watchFor(page, [LABELS.ofOwnerAndFamily(IRIS, OTHER_FAMILY.name)]);

    await page.goForward();

    await expect(said(page, LABELS.gone)).toBeVisible();
    await expect(clanTitle(page)).toBeFocused();
    expect(await ever()).toEqual([]);
  });

  test('E06-REQ-20 (D-E06-50): after «Clan» in a visit, forward does not open it', async ({
    page,
  }) => {
    givePet(IRIS, sick(MUSGO));
    await atClan(page);
    await openVisit(page, card(page, MUSGO), MUSGO);
    await clanTab(page).click();
    await expect(clanTitle(page)).toBeVisible();

    await expectNothingAhead(page);
  });
});

test.describe('reading again', () => {
  test('E06-REQ-25: on coming back Clan is read without renewing, and nothing moves', async ({
    page,
  }) => {
    const left = await deepInTheClan(page);
    await left.target.focus();
    const { clans, sent } = requestsOf(page);
    changeNamed(ZARZA, "food = 0, wellbeing = 'sick'");

    await reading(page, CLAN, () => comeBackToTheApp(page));

    const now = listed(page, petNamed(ZARZA, 'está malito'));
    await expect(now).toBeVisible();
    await expect(card(page, ZARZA, COUSINS[7] as string)).toBeAttached();
    await expect(now).toBeFocused();
    expect(new Set(clans().map(({ refresh }) => refresh))).toEqual(new Set(['auto']));
    expect(sent.filter(({ method }) => method === 'POST')).toEqual([]);
    await expectOpen(listed(page, COUSINS[7] as string));
  });

  test('E06-REQ-25: a read that brings no change moves neither the focus nor the scroll', async ({
    page,
  }) => {
    const left = await deepInTheClan(page);
    await left.target.focus();

    await reading(page, CLAN, () => comeBackToTheApp(page));
    await page.waitForTimeout(300);

    await expectAsLeft(page, left);
  });

  /** Where that card is in the window, and where the page is. */
  const placeOf = async (page: Page, target: Locator) => ({
    card: (await boxOf(target)).y,
    page: await scrollTop(page),
  });

  test('E06-REQ-25 (D-E06-52): a card that comes or goes above does not move what is being looked at', async ({
    page,
  }) => {
    const left = await deepInTheClan(page);
    await left.target.focus();
    const before = await placeOf(page, left.target);

    givePet(COUSINS[0] as string, sick(BROTE));
    await reading(page, CLAN, () => comeBackToTheApp(page));
    await expect(cards(page)).toHaveCount(2);
    await page.waitForTimeout(300);
    const withOneMore = await placeOf(page, left.target);
    expect(Math.abs(withOneMore.card - before.card)).toBeLessThanOrEqual(1);
    await expect(left.target).toBeFocused();

    changeNamed(BROTE, "food = 5000, wellbeing = 'well'");
    changeNamed(MUSGO, "food = 5000, wellbeing = 'well'");
    await reading(page, CLAN, () => comeBackToTheApp(page));
    await expect(page.getByText(LABELS.allWell)).toBeAttached();
    await page.waitForTimeout(300);
    const withNone = await placeOf(page, left.target);
    expect(Math.abs(withNone.card - before.card)).toBeLessThanOrEqual(1);
    await expect(left.target).toBeFocused();
  });

  test('E06-REQ-25 (D-E06-52): nor on coming back from a visit, and at the top it stays at the top', async ({
    page,
  }) => {
    const left = await deepInTheClan(page);
    const before = await placeOf(page, left.target);
    await openVisit(page, left.target, ZARZA);
    givePet(COUSINS[0] as string, sick(BROTE));

    await reading(page, CLAN, () => back(page).click());

    await expect(cards(page)).toHaveCount(2);
    await page.waitForTimeout(300);
    const after = await placeOf(page, left.target);
    expect(Math.abs(after.card - before.card)).toBeLessThanOrEqual(1);
    await expect(left.target).toBeFocused();

    await page.evaluate(() => window.scrollTo(0, 0));
    givePet(COUSINS[1] as string, sick(CARDO));
    await reading(page, CLAN, () => comeBackToTheApp(page));
    await expect(cards(page)).toHaveCount(3);
    await page.waitForTimeout(300);
    expect(await scrollTop(page)).toBe(0);
  });

  test('E06-REQ-25 (PINNED): if the card with the focus goes, the focus goes to the title', async ({
    page,
  }) => {
    givePets(IRIS, [sick(MUSGO), sick(BROTE)]);
    await atClan(page);
    await card(page, MUSGO).focus();
    changeNamed(MUSGO, "food = 5000, wellbeing = 'well'");

    await reading(page, CLAN, () => comeBackToTheApp(page));

    await expect(card(page, MUSGO)).toHaveCount(0);
    await expect(clanTitle(page)).toBeFocused();
    await expect(card(page, BROTE)).toBeVisible();
  });

  test('E06-REQ-25: a visit, without renewing nor sending it again, and nothing moves', async ({
    page,
  }) => {
    givePet(IRIS, sick(MUSGO));
    await page.setViewportSize({ width: 320, height: 480 });
    await atClan(page);
    await openVisit(page, card(page, MUSGO), MUSGO);
    await scrollDown(page);
    const top = await scrollTop(page);
    expect(top).toBeGreaterThan(0);
    const { pages, visits, clans } = requestsOf(page);
    changeNamed(MUSGO, "food = 5000, wellbeing = 'well', name = 'Musgoso'");
    giveUses(NOA, 'help', 1);

    await Promise.all([pageTaken(page), comeBackToTheApp(page)]);

    await expect(headingOne(page, 'Musgoso')).toBeAttached();
    await expect(
      drawn(page, LABELS.visitedPet('Musgoso', 'cría', IRIS, 'está bien')).first(),
    ).toBeAttached();
    await expectUses(page, 'help', 2, 3);
    await expect(back(page)).toBeFocused();
    expect(await scrollTop(page)).toBe(top);
    expect(new Set(pages().map(({ refresh }) => refresh))).toEqual(new Set(['auto']));
    expect(visits()).toEqual([]);
    expect(clans(), 'only the screen that is there').toEqual([]);
  });

  test('E06-REQ-25: both every 60 s, and only with the page in view', async ({ page }) => {
    await page.clock.install();
    givePet(IRIS, sick(MUSGO));
    await atClan(page);
    const { clans, pages, visits } = requestsOf(page);

    await page.clock.runFor(58_000);
    expect(clans()).toHaveLength(0);
    await page.clock.runFor(3000);
    await expect.poll(() => clans().length).toBe(1);
    expect(clans()[0]?.refresh).toBe('auto');

    await openVisit(page, card(page, MUSGO), MUSGO);
    const first = pages().length;
    await page.clock.runFor(58_000);
    expect(pages()).toHaveLength(first);
    await page.clock.runFor(3000);
    await expect.poll(() => pages().length).toBe(first + 1);
    expect(pages().at(-1)?.refresh).toBe('auto');
    expect(visits()).toHaveLength(1);

    await page.evaluate(() => {
      Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' });
      Object.defineProperty(document, 'hidden', { configurable: true, value: true });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    const [ofClan, ofVisit] = [clans().length, pages().length];
    await page.clock.runFor(200_000);
    expect([clans().length, pages().length]).toEqual([ofClan, ofVisit]);
  });

  test('E06-REQ-25: an older answer is dropped, of the Clan and of a visit', async ({ page }) => {
    givePet(IRIS, sick(MUSGO));
    await atClan(page);
    const now = Date.now();
    const serve = async (
      to: string | RegExp,
      change: (body: Record<string, unknown>) => unknown,
    ) => {
      await page.unrouteAll({ behavior: 'wait' });
      await altering(page, to, change);
      const read = page.waitForResponse((answer) =>
        typeof to === 'string' ? answer.url().endsWith(to) : to.test(answer.url()),
      );
      await comeBackToTheApp(page);
      await (await read).finished();
      await page.waitForTimeout(400);
    };

    await serve(CLAN, (body) => ({ ...body, serverNow: now + 60_000 }));
    await serve(CLAN, (body) => ({ ...body, serverNow: now + 30_000, needHelp: [], families: [] }));
    await expect(card(page, MUSGO)).toBeVisible();
    await expect(listed(page, FAMILY.name)).toBeVisible();
    await page.unrouteAll({ behavior: 'wait' });

    await openVisit(page, card(page, MUSGO), MUSGO);
    const as =
      (version: number, later: number, name: string) => (body: Record<string, unknown>) => ({
        ...body,
        serverNow: now + later,
        carogotchi: { ...(body.carogotchi as object), version, name },
      });
    await serve(PAGE, as(5, 60_000, 'Nuevo'));
    await expect(headingOne(page, 'Nuevo')).toBeVisible();
    // With the same `version`, the instant decides; and a lower one is older whatever its instant.
    await serve(PAGE, as(5, 30_000, 'Antiguo'));
    await expect(headingOne(page, 'Nuevo')).toBeVisible();
    await serve(PAGE, as(4, 90_000, 'Antiguo'));
    await expect(headingOne(page, 'Nuevo')).toBeVisible();
    await serve(PAGE, as(6, 50_000, 'Último'));
    await expect(headingOne(page, 'Último')).toBeVisible();
  });
});

test.describe('«Ya no está»', () => {
  async function expectGone(page: Page) {
    await expect(clanTitle(page)).toBeVisible();
    await expect(said(page, LABELS.gone)).toBeVisible();
    await expect(announced(page, LABELS.gone)).toBeAttached();
    await expect(clanTitle(page)).toBeFocused();
    expect(await scrollTop(page)).toBe(0);
    await expect(card(page, MUSGO)).toHaveCount(0);
    await expectBar(page, 'Clan');
    await expect(page.getByText(LABELS.actionFailed)).toHaveCount(0);
    // The visit is not left ahead nor behind.
    await expectNothingAhead(page);
    await page.goBack();
    await expectBar(page, 'Casa');
  }

  for (const [what, go] of [
    ['its owner is retired', () => retireProfile(IRIS)],
    ['it goes to rest', () => sendAway(MUSGO)],
  ] as const) {
    test(`E06-REQ-26: ${what} with the visit open: Clan, which is read again`, async ({ page }) => {
      longClan();
      await atClan(page);
      await unfold(page, OTHER_FAMILY.name);
      await openVisit(page, card(page, MUSGO), MUSGO);
      const { clans } = requestsOf(page);
      go();

      await comeBackToTheApp(page);

      await expect(clanTitle(page)).toBeVisible();
      await expectOpen(listed(page, OTHER_FAMILY.name));
      await expect.poll(() => clans().length).toBeGreaterThan(0);
      await expectGone(page);
    });

    test(`E06-REQ-26: ${what} between the list and its visit`, async ({ page }) => {
      longClan();
      await atClan(page);
      const target = card(page, MUSGO);
      go();

      await target.click();

      await expectGone(page);
      expect(visitsWritten(NOA)).toEqual({ rows: 0, facts: 0 });
    });
  }

  test('E06-REQ-26 (D-E06-51): it lasts 3 s and is said once, though Clan is read again meanwhile', async ({
    page,
  }) => {
    await page.clock.install();
    givePet(IRIS, sick(MUSGO));
    await atClan(page);
    await openVisit(page, card(page, MUSGO), MUSGO);
    sendAway(MUSGO);
    const messages = await countMessages(page, LABELS.gone);
    await stopTheClock(page);

    await comeBackToTheApp(page);
    await untilSaid(page, LABELS.gone);
    const read = page.waitForResponse((answer) => answer.url().endsWith(CLAN));
    await comeBackToTheApp(page);
    await (await read).finished();
    const told = await listenFor(page, 6000, [LABELS.gone]);

    expect(told.map(({ text }) => text)).toEqual([LABELS.gone]);
    expectThreeSeconds(told[0]);
    expect(await messages()).toBe(1);
  });

  test('E06-REQ-26: it is said once, and is not there the next time', async ({ page }) => {
    givePet(IRIS, sick(MUSGO));
    await atClan(page);
    await openVisit(page, card(page, MUSGO), MUSGO);
    sendAway(MUSGO);
    await comeBackToTheApp(page);
    await expect(said(page, LABELS.gone)).toBeVisible();
    await expect(page.getByText(LABELS.gone)).toHaveCount(0, { timeout: 8000 });

    const ever = await watchFor(page, [LABELS.gone]);
    // By every way back to Clan: each one leaves another screen.
    await openMe(page);
    await reading(page, CLAN, () => back(page).click());
    await expect(clanTitle(page)).toBeVisible();
    await page.waitForTimeout(300);
    for (const tab of [backpackTab, carodexTab, homeTab]) {
      await tab(page).click();
      await expect(tab(page)).toHaveAttribute('aria-current', 'page');
      await openClan(page);
      await page.waitForTimeout(300);
    }
    expect(await ever()).toEqual([]);
  });
});

test.describe('an answer that comes late (D-E06-39)', () => {
  /** From a visit whose read has no answer yet. Gives how to answer that it is not there. */
  async function waitingForOne(page: Page) {
    givePet(NOA, well(NUBE));
    givePets(IRIS, [sick(MUSGO), sick(BROTE)]);
    await atClan(page);
    let answer = () => {};
    const answered = new Promise<void>((resolve) => {
      answer = resolve;
    });
    await page.route(PAGE, async (route) => {
      await answered;
      await route.fulfill(failure(404, 'not_found'));
    });
    await card(page, MUSGO).click();
    await expect(back(page)).toBeVisible();
    return async () => {
      const late = page.waitForResponse((one) => PAGE.test(new URL(one.url()).pathname));
      answer();
      await late;
      await page.waitForTimeout(400);
    };
  }

  test('E06-REQ-26: once the visit is closed, it says nothing, not even the next time', async ({
    page,
  }) => {
    const answerIt = await waitingForOne(page);
    await back(page).click();
    await expect(card(page, MUSGO)).toBeFocused();
    const ever = await watchFor(page, [LABELS.gone, LABELS.actionFailed]);

    await answerIt();

    await expect(card(page, MUSGO)).toBeFocused();
    await clanReady(page);
    // Not through Casa, which may forget what was waiting to be said.
    await openMe(page);
    await reading(page, CLAN, () => back(page).click());
    await expect(clanTitle(page)).toBeVisible();
    await page.waitForTimeout(300);
    expect(await ever()).toEqual([]);
  });

  test('E06-REQ-26: nor does it say so of the next one that is visited', async ({ page }) => {
    const answerIt = await waitingForOne(page);
    await back(page).click();
    await expect(card(page, MUSGO)).toBeFocused();
    await answerIt();
    await page.unroute(PAGE);
    const ever = await watchFor(page, [LABELS.gone]);
    await clanReady(page);

    await openVisit(page, card(page, BROTE), BROTE);
    await back(page).click();

    await expect(card(page, BROTE)).toBeFocused();
    await page.waitForTimeout(300);
    expect(await ever()).toEqual([]);
  });

  test('E06-REQ-25: that of a Clan of before does not take out whoever has entered since', async ({
    page,
  }) => {
    givePet(NOA, well(NUBE));
    givePet(GIL, well(CARDO));
    await enter(page);
    let answer = () => {};
    const answered = new Promise<void>((resolve) => {
      answer = resolve;
    });
    await page.route(
      `**${CLAN}`,
      async (route) => {
        await answered;
        await route.fulfill(failure(401, 'unauthenticated'));
      },
      { times: 1 },
    );
    await clanTab(page).click();
    await expect(announced(page, LABELS.loading)).toBeAttached();
    await signOut(page);
    await profile(page, GIL).click();
    await typePin(page, PIN);
    await expect(shown(page, petNamed(CARDO))).toBeVisible();
    const late = page.waitForResponse((one) => one.url().endsWith(CLAN));

    answer();
    await late;
    await page.waitForTimeout(500);

    await expectBar(page, 'Casa');
    await expect(shown(page, petNamed(CARDO))).toBeVisible();
  });

  test('E06-REQ-26: nor does it take anybody out of the tab where they are', async ({ page }) => {
    const answerIt = await waitingForOne(page);
    await backpackTab(page).click();
    await expectBar(page, 'Mochila');
    const ever = await watchFor(page, [LABELS.gone, LABELS.actionFailed]);

    await answerIt();

    await expectBar(page, 'Mochila');
    await openClan(page);
    await page.waitForTimeout(300);
    expect(await ever()).toEqual([]);
    await page.goBack();
    await expectBar(page, 'Casa');
  });

  test('E06-REQ-22: that of one is never shown in the visit of another', async ({ page }) => {
    givePets(IRIS, [sick(MUSGO), sick(BROTE)]);
    await atClan(page);
    const id = petIdNamed(MUSGO);
    const release = await hold(page, `/api/carogotchis/${id}`);
    await card(page, MUSGO).click();
    await expect(back(page)).toBeVisible();
    await back(page).click();
    await clanReady(page);
    await openVisit(page, card(page, BROTE), BROTE);
    const late = page.waitForResponse((one) => one.url().endsWith(id));
    const ever = await watchFor(page, [MUSGO]);

    release();
    await late;
    await page.waitForTimeout(400);

    await expect(headingOne(page, BROTE)).toBeVisible();
    expect(await ever()).toEqual([]);
  });

  test('E06-REQ-22: nor is what was read of one, while another is read', async ({ page }) => {
    givePets(IRIS, [sick(MUSGO), sick(BROTE)]);
    await atClan(page);
    await openVisit(page, card(page, MUSGO), MUSGO);
    await back(page).click();
    await expect(card(page, MUSGO)).toBeFocused();
    const release = await hold(page, `/api/carogotchis/${petIdNamed(BROTE)}`);
    await clanReady(page);

    await card(page, BROTE).click();

    await expect(announced(page, LABELS.loading)).toBeAttached();
    expect(await everyWord(page)).not.toContain(MUSGO);
    release();
    await expect(headingOne(page, BROTE)).toBeVisible();
  });
});

/** The two screens, with the way to them and what is there once they are read. */
const SCREENS = [
  {
    name: 'Clan',
    path: CLAN as string | RegExp,
    before: (page: Page) => enter(page),
    open: (page: Page) => clanTab(page).click(),
    ready: (page: Page) => expect(card(page, MUSGO)).toBeVisible(),
    none: (page: Page) => [
      strip(page),
      families(page),
      page.getByText(LABELS.allWell),
      page.getByText(LABELS.noPetYet),
    ],
  },
  {
    name: 'a visit',
    path: PAGE as string | RegExp,
    before: (page: Page) => atClan(page),
    open: (page: Page) => card(page, MUSGO).click(),
    ready: (page: Page) => expectUses(page, 'help', 3, 3),
    none: (page: Page) => [page.locator('[data-limit]'), page.locator('[data-full]')],
  },
];

/** The `mist` boxes that stand for what is being read, which only the eye finds. */
async function boxesOf(page: Page) {
  const mist = await tokenColour(page, 'mist');
  return page.getByRole('main').evaluate(
    (element, colour) =>
      [...element.querySelectorAll('*')].filter((one) => {
        const { width, height } = one.getBoundingClientRect();
        const { backgroundColor } = getComputedStyle(one);
        const isHidden = !!one.closest('[aria-hidden="true"]');
        return backgroundColor === colour && isHidden && width > 80 && height >= 16;
      }).length,
    mist,
  );
}

test.describe('the first read', () => {
  for (const { name, path, before, open, ready, none } of SCREENS) {
    test(`E06-REQ-25: of ${name}: boxes, and «Un momento…» only for the reader`, async ({
      page,
    }) => {
      givePet(NOA, well(NUBE));
      givePet(IRIS, sick(MUSGO));
      await before(page);
      let release = () => {};
      const released = new Promise<void>((resolve) => {
        release = resolve;
      });
      await page.route(typeof path === 'string' ? `**${path}` : path, async (route) => {
        await released;
        await route.continue();
      });
      const ever = await watchFor(page, [LABELS.allWell, LABELS.noPetYet, LABELS.actionFailed]);

      await open(page);

      await expect(announced(page, LABELS.loading)).toBeAttached();
      expect(await isForScreenReadersOnly(announced(page, LABELS.loading))).toBe(true);
      for (const one of none(page)) await expect(one).toHaveCount(0);
      await expect(retry(page)).toHaveCount(0);
      await expectBar(page, 'Clan');
      expect(await boxesOf(page), 'the shape of what comes').toBeGreaterThanOrEqual(3);
      if (name === 'a visit') {
        await expect(back(page)).toBeFocused();
        await expect(visitMain(page, LABELS.visit)).toBeVisible();
        expect(await isForScreenReadersOnly(headingOne(page, LABELS.visit))).toBe(true);
      }
      release();
      await ready(page);
      await expect(page.getByText(LABELS.loading)).toHaveCount(0);
      if (name === 'a visit') await expect(back(page), 'nothing moves').toBeFocused();
      expect(await ever()).toEqual([]);
    });

    for (const [how, answer] of [
      ['the network fails', null],
      ['the server fails', failure(500, 'internal')],
    ] as const) {
      test(`E06-REQ-25: of ${name}, when ${how}: «No ha podido ser» and «Reintentar»`, async ({
        page,
      }) => {
        givePet(IRIS, sick(MUSGO));
        await before(page);
        const url = typeof path === 'string' ? `**${path}` : path;
        await page.route(url, (route) => (answer ? route.fulfill(answer) : route.abort()));

        await open(page);

        await expect(said(page, LABELS.actionFailed)).toBeVisible();
        await expect(retry(page)).toBeVisible();
        for (const one of none(page)) await expect(one).toHaveCount(0);
        await expectBar(page, 'Clan');
        if (name === 'a visit') await expect(visitMain(page, LABELS.visit)).toBeVisible();
        await retry(page).click();
        await expect(retry(page), 'it fails again').toBeVisible();
        await page.unroute(url);
        await retry(page).click();
        await ready(page);
        await expect(page.getByText(LABELS.actionFailed)).toHaveCount(0);
        await expect(retry(page)).toHaveCount(0);
        if (name !== 'a visit') return;
        await back(page).click();
        await expect(card(page, MUSGO)).toBeFocused();
      });
    }

    test(`E06-REQ-25: of ${name}, after 10 s: «Reintentar», which reads it`, async ({ page }) => {
      await page.clock.install();
      givePet(IRIS, sick(MUSGO));
      await before(page);
      let slow = true;
      await page.route(typeof path === 'string' ? `**${path}` : path, (route) =>
        slow ? undefined : route.continue(),
      );
      await open(page);
      await expect(announced(page, LABELS.loading)).toBeAttached();

      await page.clock.runFor(9000);
      await expect(retry(page)).toHaveCount(0);
      await page.clock.runFor(1500);
      await expect(retry(page)).toBeVisible();
      for (const one of none(page)) await expect(one).toHaveCount(0);
      slow = false;
      await retry(page).click();

      await ready(page);
      await expect(retry(page)).toHaveCount(0);
    });
  }

  test('E06-REQ-25: with something to show, a failure of either says nothing', async ({ page }) => {
    givePet(IRIS, sick(MUSGO));
    await atClan(page);
    await homeTab(page).click();
    await expectBar(page, 'Casa');
    let failed = 0;
    const fail = (to: string | RegExp) =>
      page.route(to, async (route) => {
        await route.fulfill(failure(500, 'internal'));
        failed += 1;
      });
    await fail(`**${CLAN}`);
    const ever = await watchFor(page, [LABELS.actionFailed, LABELS.loading]);
    await clanTab(page).click();
    await expect(card(page, MUSGO)).toBeVisible();
    await expect.poll(() => failed).toBe(1);
    await page.waitForTimeout(300);
    expect(await ever()).toEqual([]);

    await openVisit(page, card(page, MUSGO), MUSGO);
    const later = await watchFor(page, [LABELS.actionFailed, LABELS.loading]);
    await fail(PAGE);
    await comeBackToTheApp(page);
    await expect.poll(() => failed).toBeGreaterThan(1);
    await page.waitForTimeout(300);
    await expectUses(page, 'help', 3, 3);
    await expect(retry(page)).toHaveCount(0);
    expect(await later()).toEqual([]);
  });

  test('E06-REQ-25: without a connection, the band, and what was read stays', async ({ page }) => {
    givePet(NOA, well(NUBE));
    givePet(IRIS, sick(MUSGO));
    await atClan(page);
    await page.context().setOffline(true);
    await expectOfflineBand(page);

    await unfold(page, OTHER_FAMILY.name, IRIS);
    await expect(listed(page, petNamed(MUSGO, 'está malito'))).toBeVisible();
    await expect(page.getByText(LABELS.actionFailed)).toHaveCount(0);
    await card(page, MUSGO).click();
    await expect(said(page, LABELS.actionFailed)).toBeVisible();
    await expect(retry(page)).toBeVisible();
    await back(page).click();
    await expect(card(page, MUSGO)).toBeFocused();
    await expectOpen(listed(page, IRIS));
    await clanReady(page);

    await page.context().setOffline(false);
    await openVisit(page, card(page, MUSGO), MUSGO);
    await page.context().setOffline(true);
    await expectOfflineBand(page);
    await expectUses(page, 'help', 3, 3);
    await expect(page.getByText(LABELS.actionFailed)).toHaveCount(0);
    await page.context().setOffline(false);
  });

  for (const [how, answer] of [
    ['the network fails', null],
    ['internal', failure(500, 'internal')],
    ['conflict', failure(409, 'conflict')],
    ['not_found', failure(404, 'not_found')],
    ['unauthenticated', failure(401, 'unauthenticated')],
    ['forbidden', failure(403, 'forbidden')],
  ] as const) {
    test(`E06-REQ-21 (PINNED): a visit that cannot be written down (${how}) says nothing and is not sent again`, async ({
      page,
    }) => {
      givePet(IRIS, sick(MUSGO));
      await atClan(page);
      const { visits } = requestsOf(page);
      const ever = await watchFor(page, [LABELS.actionFailed, LABELS.gone, LABELS.retry]);
      await page.route(`**${VISIT}`, (route) => (answer ? route.fulfill(answer) : route.abort()));

      await card(page, MUSGO).click();

      await expectUses(page, 'help', 3, 3);
      await page.waitForTimeout(500);
      await expect(visitMain(page, MUSGO)).toBeVisible();
      await expect(back(page)).toBeFocused();
      expect(visits()).toHaveLength(1);
      expect(await ever()).toEqual([]);
    });
  }

  test('E06-REQ-21: a visit whose answer does not come does not hold the screen', async ({
    page,
  }) => {
    givePet(IRIS, sick(MUSGO));
    await atClan(page);
    const release = await hold(page, VISIT);

    await card(page, MUSGO).click();
    await expectUses(page, 'help', 3, 3);
    await back(page).click();
    await expect(card(page, MUSGO)).toBeFocused();

    release();
  });
});

test.describe('somebody else on the same device (D-E06-13)', () => {
  test('E06-REQ-01: neither what one had read nor what they had unfolded is shown to the next one', async ({
    page,
  }) => {
    givePet(NOA, sick(NUBE));
    givePet(GIL, sick(CARDO));
    givePet(IRIS, sick(MUSGO));
    await atClan(page);
    await unfold(page, OTHER_FAMILY.name, IRIS);
    // Of Noa: Gil is told of `CARDO` neither here nor in their own list.
    await expect(card(page, CARDO, GIL)).toBeVisible();
    await signOut(page);
    await profile(page, GIL).click();
    await typePin(page, PIN);
    await expectBar(page, 'Casa');
    const ever = await watchFor(page, [LABELS.needHelpCard(CARDO, GIL, 'está malito')]);
    const release = await hold(page, CLAN);

    await clanTab(page).click();

    await expect(announced(page, LABELS.loading)).toBeAttached();
    await expect(cards(page)).toHaveCount(0);
    release();
    await expect(card(page, NUBE, NOA)).toBeVisible();
    await expectOpen(listed(page, FAMILY.name));
    await expectOpen(listed(page, OTHER_FAMILY.name), false);
    expect(await ever()).toEqual([]);
  });

  test('E06-REQ-02: a Member of another Family has theirs first and unfolded', async ({ page }) => {
    givePet(IRIS, sick(MUSGO));
    givePet(NOA, sick(NUBE));
    await atClan(page);
    await expectOpen(listed(page, FAMILY.name));
    await signOut(page);
    await button(page, LABELS.otherFamily).click();
    await button(page, LABELS.yes).click();
    await redeemCode(page, OTHER_FAMILY.code);
    await profile(page, IRIS).click();
    await typePin(page, PIN);
    await expectBar(page, 'Casa');
    // The question of «Otra familia» has just closed (D-E04-41).
    await tabsReady(page);

    await openClan(page);

    expect((await buttonsOf(families(page)))[0]).toBe(OTHER_FAMILY.name);
    await expectOpen(listed(page, OTHER_FAMILY.name));
    await expectOpen(listed(page, FAMILY.name), false);
    await expect(card(page, NUBE, NOA)).toBeVisible();
    await expect(card(page, MUSGO)).toHaveCount(0);
  });

  for (const where of ['Clan', 'a visit'] as const) {
    test(`E06-REQ-25: another profile enters in another tab: ${where} left open starts again with them`, async ({
      page,
    }) => {
      givePet(NOA, sick(NUBE));
      givePet(GIL, sick(CARDO));
      givePet(IRIS, sick(MUSGO));
      giveUses(GIL, 'help', 2);
      await atClan(page);
      if (where === 'a visit') await openVisit(page, card(page, MUSGO), MUSGO);
      await gilEnters(page, GIL);
      const ever = await watchFor(page, [
        LABELS.needHelpCard(NUBE, NOA, 'está malito'),
        LABELS.usesLeft(LABELS.helpsToday, 1, 3),
      ]);

      await comeBackToTheApp(page);

      // `gilEnters` keeps «Yo» from the tab: it cannot tell yet who is there.
      await expect(retry(page)).toBeVisible();
      await expect(cards(page)).toHaveCount(0);
      await expect(page.locator('[data-limit]')).toHaveCount(0);
      expect(await ever()).toEqual([]);
      await page.unroute('**/api/me');
      await retry(page).click();
      await expect(tabBar(page)).toBeVisible();
      await homeTab(page).click();
      await openClan(page);
      await expect(card(page, NUBE, NOA)).toBeVisible();
      await expect(card(page, CARDO, GIL)).toHaveCount(0);
    });
  }

  for (const where of ['Clan', 'a visit'] as const) {
    test(`E06-REQ-25: a session that ends in ${where} asks for the PIN and returns there`, async ({
      page,
    }) => {
      givePet(NOA, well(NUBE));
      givePet(IRIS, sick(MUSGO));
      await atClan(page);
      if (where === 'a visit') await openVisit(page, card(page, MUSGO), MUSGO);
      closeSessionsOf(NOA);

      await comeBackToTheApp(page);

      await expect(button(page, LABELS.erase)).toBeVisible();
      await expect(page.getByText(MUSGO)).toHaveCount(0);
      await typePin(page, PIN);
      if (where === 'a visit') {
        await expect(visitMain(page, MUSGO)).toBeVisible();
        await expectUses(page, 'help', 3, 3);
        await page.goBack();
      }
      await expect(clanTitle(page)).toBeVisible();
      await expect(card(page, MUSGO)).toBeVisible();
      await page.goBack();
      await expectBar(page, 'Casa');
    });

    test(`E06-REQ-11: a session that had ended is found by ${where} itself, and is not a failure`, async ({
      page,
    }) => {
      givePet(NOA, well(NUBE));
      givePet(IRIS, sick(MUSGO));
      if (where === 'a visit') await atClan(page);
      else await enter(page);
      const ever = await watchFor(page, [LABELS.actionFailed, LABELS.gone]);
      closeSessionsOf(NOA);

      await (where === 'a visit' ? card(page, MUSGO) : clanTab(page)).click();

      await expect(button(page, LABELS.erase)).toBeVisible();
      await expect(retry(page)).toHaveCount(0);
      await typePin(page, PIN);
      if (where === 'a visit') await expectUses(page, 'help', 3, 3);
      else await expect(card(page, MUSGO)).toBeVisible();
      await expectBar(page, 'Clan');
      expect(await ever()).toEqual([]);
    });

    test(`E06-REQ-12: with a PIN that is temporary now, ${where} asks for a new one`, async ({
      page,
    }) => {
      givePet(IRIS, sick(MUSGO));
      if (where === 'a visit') await atClan(page);
      else await enter(page);
      localSql(`UPDATE members SET pin_temporary = 1 WHERE display_name = '${NOA}'`);

      await (where === 'a visit' ? card(page, MUSGO) : clanTab(page)).click();

      await expect(headingOne(page, LABELS.chooseNewPin)).toBeVisible();
      await expect(page.getByText(LABELS.actionFailed)).toHaveCount(0);
    });
  }
});

test.describe('layout', () => {
  for (const [width, height] of SIZES) {
    test(`E06-REQ-18, E06-REQ-20, E06-REQ-22: at ${width}×${height}`, { tag: '@desktop' }, async ({
      page,
    }) => {
      const WIDE_NAME = 'WWWWWWWW 007';
      await page.setViewportSize({ width, height });
      addFamily(WIDE_FAMILY.name, WIDE_FAMILY.code);
      addMembers(WIDE_FAMILY.name, ['MMMMMMMMMMMM'], PIN);
      givePet(NOA, well(NUBE));
      givePets('MMMMMMMMMMMM', [sick(WIDE_NAME), well(ZARZA), well(CARDO)]);
      await enter(page);
      const casa = await boxOf(page.getByRole('main'));
      await openClan(page);
      const frame = await boxOf(clanMain(page));
      expect(frame.width, 'as wide as the other screens').toBe(casa.width);
      expect(frame.x).toBe(casa.x);

      const one = card(page, WIDE_NAME, 'MMMMMMMMMMMM');
      const its = await boxOf(one);
      expect(its.height).toBeGreaterThanOrEqual(80);
      expect((await boxOf(strip(page))).width - its.width, 'the whole width').toBeLessThanOrEqual(
        8,
      );
      await unfold(page, WIDE_FAMILY.name, 'MMMMMMMMMMMM');
      await expectRoom(page);
      expect(await sidewaysScroll(page)).toBeLessThanOrEqual(0);
      for (const text of [WIDE_NAME, LABELS.ofOwner('MMMMMMMMMMMM')]) {
        await expectUncut(one.getByText(text, { exact: true }));
      }
      await expectUncut(listed(page, WIDE_FAMILY.name).getByText(WIDE_FAMILY.name));
      const pets = [WIDE_NAME, ZARZA, CARDO].map((name) =>
        listed(page, petNamed(name, name === WIDE_NAME ? 'está malito' : 'está bien')),
      );
      for (const pet of pets) {
        const box = await boxOf(pet);
        expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(48);
        expect(box.x + box.width).toBeLessThanOrEqual(frame.x + frame.width);
      }
      await expectApart(pets[0] as Locator, pets.slice(1));
      await scrollDown(page);
      const last = families(page).getByRole('button').last();
      await expectInSight(last);
      await expectApart(tabBar(page), [last]);

      await bringIntoView(one);
      await openVisit(page, one, WIDE_NAME);
      expect((await boxOf(visitMain(page, WIDE_NAME))).width).toBe(casa.width);
      await expectRoom(page);
      expect(await sidewaysScroll(page)).toBeLessThanOrEqual(0);
      await expectUncut(headingOne(page, WIDE_NAME));
      await expectUncut(
        page.getByText(LABELS.ofOwnerAndFamily('MMMMMMMMMMMM', WIDE_FAMILY.name), { exact: true }),
      );
      await expect(back(page)).toBeInViewport({ ratio: 1 });
      const square = await boxOf(squares(page, 'help').first());
      expect(square).toMatchObject({ width: 12, height: 12 });
      const friendship = page.getByRole('meter', { name: LABELS.friendship });
      // Without it, what follows would only run out of time.
      await expect(sendOf(page, 'date')).toBeVisible();
      for (const part of [
        row(page, 'help'),
        ...SEND_KEYS.map((kind) => sendOf(page, kind)),
        friendship,
      ]) {
        await bringIntoView(part);
        await expectUncut(part);
      }
      await scrollDown(page);
      await expectInSight(sendOf(page, 'emote'));
      await expectApart(tabBar(page), [sendOf(page, 'emote')]);
      // The card is the last thing over the bar (R170).
      await expectInSight(friendship);
      await expectApart(tabBar(page), [friendship]);
    });
  }

  test('E06-REQ-18, E08-REQ-16 (D-E06-29): the five tabs at 320 px, whose words were sized for them', {
    tag: '@desktop',
  }, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 480 });
    await enter(page);

    for (const tab of [homeTab, backpackTab, clanTab, wallTab, carodexTab].map((of) => of(page))) {
      const box = await boxOf(tab);
      expect(Math.abs(box.width - 64)).toBeLessThanOrEqual(1);
      const word = await tab.evaluate((element) => {
        const texts = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
        const range = document.createRange();
        while (texts.nextNode())
          if (texts.currentNode.nodeValue?.trim()) range.selectNode(texts.currentNode);
        const parent = range.startContainer as Element;
        return {
          width: range.getBoundingClientRect().width,
          size: Number.parseFloat(getComputedStyle(parent).fontSize),
        };
      });
      expect(word.width, 'a fifth of 320 px, inside').toBeLessThanOrEqual(60);
      expect(word.size).toBe(14);
    }
  });

  test('E06-REQ-20: with less motion nothing moves', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    longClan();
    await atClan(page);
    await unfold(page, OTHER_FAMILY.name, COUSINS[7] as string);
    await expectStill(page);

    await openVisit(page, card(page, MUSGO), MUSGO);
    await expectStill(page);
    await expect(layers(page).or(sprite(page)).first()).toBeVisible();
  });
});

test.describe('keyboard and colours', () => {
  test('E06-REQ-20, E06-REQ-21: the whole journey with the keyboard', { tag: '@desktop' }, async ({
    page,
  }) => {
    givePet(NOA, well(NUBE));
    givePets(IRIS, [sick(MUSGO), well(BROTE)]);
    await enter(page);
    await tabTo(page, clanTab(page));
    await reading(page, CLAN, () => page.keyboard.press('Enter'));
    await expect(clanMain(page)).toBeFocused();
    await expect(card(page, MUSGO)).toBeVisible();

    // «Yo», the strip, the Families in order and the bar.
    for (const next of [
      meButton(page),
      card(page, MUSGO),
      listed(page, FAMILY.name),
      listed(page, GIL),
      listed(page, NOA),
    ]) {
      await page.keyboard.press('Tab');
      await expect(next).toBeFocused();
      await expect(next, 'its ring is seen').toHaveCSS('outline-style', 'solid');
      await expectInSight(next);
    }
    await tabTo(page, listed(page, OTHER_FAMILY.name));
    await page.keyboard.press('Enter');
    await expectOpen(listed(page, OTHER_FAMILY.name));
    await expect(listed(page, OTHER_FAMILY.name)).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(listed(page, IRIS)).toBeFocused();
    await page.keyboard.press('Space');
    await expectOpen(listed(page, IRIS));
    await page.keyboard.press('Space');
    await expectOpen(listed(page, IRIS), false);
    await page.keyboard.press('Enter');
    await expectOpen(listed(page, IRIS));
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    const target = listed(page, petNamed(BROTE));
    await expect(target).toBeFocused();

    const answer = pageTaken(page);
    await page.keyboard.press('Enter');
    await answer;
    await expect(visitMain(page, BROTE)).toBeVisible();
    await expect(back(page)).toBeFocused();
    await expect(back(page)).toHaveCSS('outline-style', 'solid');
    await expectUses(page, 'help', 3, 3);
    // The pet, which jumps, the six buttons and the bar: no square takes the focus, nor the card.
    for (const next of [
      button(page, LABELS.visitedPet(BROTE, 'cría', IRIS, 'está bien')),
      ...HELPS.map((help) => button(page, helpName(help, 3))),
      sendKey(page, 'gift'),
      sendKey(page, 'date'),
      sendKey(page, 'emote'),
      homeTab(page),
      backpackTab(page),
      clanTab(page),
      wallTab(page),
      carodexTab(page),
    ]) {
      await page.keyboard.press('Tab');
      await expect(next).toBeFocused();
      await expectInSight(next);
    }
    await back(page).focus();
    await page.keyboard.press('Space');
    await expect(target).toBeFocused();
    await expectFocusOn(page, BROTE);

    // From there the order goes on where it was.
    await page.keyboard.press('Shift+Tab');
    await expect(listed(page, petNamed(MUSGO, 'está malito'))).toBeFocused();
  });

  test('E06-REQ-18, E06-REQ-23: with forced colours, the squares, what is open and the tab', {
    tag: '@desktop',
  }, async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    givePet(NOA, well(NUBE));
    givePet(IRIS, sick(MUSGO));
    giveUses(NOA, 'help', 1);
    await atClan(page);

    expect(await linesLeft(clanTab(page))).not.toBe(await linesLeft(homeTab(page)));
    // The arrow is a drawing, a character or a shape of the page: how it is turned, or which one it is.
    const arrowOf = (target: Locator) =>
      target.evaluate((element) =>
        [element, ...element.querySelectorAll('*')]
          .flatMap((part) =>
            [null, '::before', '::after'].map((pseudo) => {
              const style = getComputedStyle(part, pseudo);
              return [style.transform, style.rotate, style.scale, pseudo && style.content].join(
                ' ',
              );
            }),
          )
          .concat([...element.querySelectorAll('svg')].map(({ innerHTML }) => innerHTML))
          .concat(element.textContent ?? '')
          .join('|'),
      );
    const [open, closed] = [listed(page, FAMILY.name), listed(page, OTHER_FAMILY.name)];
    const folded = await arrowOf(closed);
    expect(await arrowOf(open)).not.toBe(folded);
    await unfold(page, OTHER_FAMILY.name);
    await expect.poll(() => arrowOf(closed)).not.toBe(folded);

    await openVisit(page, card(page, MUSGO), MUSGO);
    await expectUses(page, 'help', 2, 3);
    // The system changes every background, except where the page says that it keeps its own.
    const painted = (target: Locator) =>
      target.evaluate((element) => {
        const style = getComputedStyle(element);
        const keeps = style.getPropertyValue('forced-color-adjust') === 'none';
        return {
          fill: [
            keeps ? style.backgroundColor : 'of the system',
            style.borderTopWidth,
            element.innerHTML,
          ].join(' '),
          line: Number.parseFloat(style.borderTopWidth) > 0 && style.borderTopStyle !== 'none',
        };
      });
    const [full, empty] = [
      await painted(squares(page, 'help').first()),
      await painted(squares(page, 'help').last()),
    ];
    expect(full.line && empty.line, 'both have a border').toBe(true);
    expect(full.fill).not.toBe(empty.fill);
    expect(await linesLeft(clanTab(page))).not.toBe(await linesLeft(homeTab(page)));
  });

  test('E06-REQ-20, E06-REQ-23: with the colours of the game too', async ({ page }) => {
    givePet(NOA, well(NUBE));
    givePet(IRIS, sick(MUSGO));
    giveUses(NOA, 'help', 1);
    await atClan(page);
    await expect(clanTab(page)).toHaveCSS('background-color', await tokenColour(page, 'sun'));
    expect(await marksOf(clanTab(page))).not.toBe(await marksOf(homeTab(page)));

    await openVisit(page, card(page, MUSGO), MUSGO);

    await expect(clanTab(page)).toHaveCSS('background-color', await tokenColour(page, 'sun'));
    const colourOf = (at: Locator) =>
      at.evaluate((element) => getComputedStyle(element).backgroundColor);
    expect(await colourOf(squares(page, 'help').first())).not.toBe(
      await colourOf(squares(page, 'help').last()),
    );
  });
});

test('E06-REQ-20: without a Carogotchi of their own, a Member sees the Clan too', async ({
  page,
}) => {
  takePetAway(NOA);
  givePet(IRIS, sick(MUSGO));
  await atClan(page);

  await openVisit(page, card(page, MUSGO), MUSGO);

  await expectUses(page, 'help', 3, 3);
  await homeTab(page).click();
  await expect(home(page)).toBeVisible();
  await expect(homeStrip(page)).toHaveCount(0);
});

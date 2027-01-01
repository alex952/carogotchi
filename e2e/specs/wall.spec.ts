/**
 * Story 8.1: the Muro tells what happens in the Family and in the Clan. Screens and the list of tests in
 * `apps/api/test/CONTRACTS-8.1.md`, whose rules go from R260 to R326; steps in `support/wall.ts`; texts in
 * `support/labels.ts`.
 */
import { dayLabel } from '../../packages/contracts/src/wall';
import { announced, failure, isForScreenReadersOnly, retry, said } from '../support/adoption';
import {
  backpackTab,
  carodexTab,
  clanTab,
  drawingOf,
  expectApart,
  expectBar,
  homeTab,
  stopTheClock,
  tabBar,
  wallTab,
  watchFor,
} from '../support/backpack';
import { careKey, tokenColour } from '../support/care';
import { everyWord, reading, setAvatar } from '../support/carodex';
import { freshClanAdmin } from '../support/clan';
import { useOwnAddress } from '../support/client';
import { bringIntoView, drawnInDesign, resting, touch } from '../support/collection';
import {
  addFamily,
  addMembers,
  type FactSeed,
  forgetFacts,
  giveFacts,
  givePet,
  givePets,
  localSql,
  removeFamily,
  retireProfile,
  SPECIES,
  turnIntoEgg,
} from '../support/database';
import { CATALOGUE, RARE } from '../support/eggs';
import { button, profile, signOut, tabTo, typePin } from '../support/entry';
import { expectOfflineBand, offlineBand } from '../support/entry-notices';
import {
  expectUncut,
  headingOne,
  meButton,
  scrollDown,
  scrollTop,
  sidewaysScroll,
} from '../support/families';
import { closeScene, expectScene, goOnDate } from '../support/friendship';
import { INVENTED_CLAN_NAME } from '../support/invented-names';
import { LABELS } from '../support/labels';
import { comeBackToTheApp, expectInSight } from '../support/pin-session';
import { expectRanking, rankingTab } from '../support/ranking';
import { expectRoom } from '../support/scene-states';
import {
  back,
  boxOf,
  CLAN,
  card,
  changeNamed,
  clanTitle,
  EMOTES,
  enter,
  expectUses,
  FAMILY,
  GIL,
  HOLD_MS,
  helpOf,
  IRIS,
  linesLeft,
  NOA,
  OTHER_FAMILY,
  openClan,
  openVisit,
  PAGE,
  PIN,
  pageTaken,
  petIdNamed,
  requestsOf,
  SIZES,
  sendAway,
  sick,
  visitMain,
  well,
} from '../support/social';
import { expect, type Locator, type Page, test } from '../support/test';
import { closeSessionsOf, gilEnters, untilThere } from '../support/use-items';
import {
  alterEntries,
  atWall,
  choose,
  coloursIn,
  day,
  entries,
  entry,
  entryButton,
  expectIds,
  expectSegment,
  FIRST_PAGE,
  firstPageOf,
  hasShadow,
  holdWall,
  idsShown,
  lookAgain,
  NEXT_PAGE,
  nothingYet,
  openWall,
  panel,
  panelOf,
  readingWall,
  type Scope,
  SEGMENTS,
  seeMore,
  seenText,
  segment,
  segments,
  sprite,
  visitsTo,
  WALL,
  type WallEntry,
  wallDrawing,
  wallIcon,
  wallIconDrawing,
  wallMain,
  wallReads,
  wallReady,
  wallTaken,
  wallTitle,
  whose,
} from '../support/wall';

test.skip(!!process.env.E2E_BASE_URL, 'needs the local operator secret and a local database');
test.beforeEach(({ context, baseURL }) => useOwnAddress(context, baseURL as string));

test.beforeEach(async ({ request, baseURL }) => {
  // Starts the Clan on an empty database.
  await freshClanAdmin(request, baseURL as string);
  addFamily(FAMILY.name, FAMILY.code);
  addMembers(FAMILY.name, [NOA, GIL], PIN);
  addFamily(OTHER_FAMILY.name, OTHER_FAMILY.code);
  addMembers(OTHER_FAMILY.name, [IRIS], PIN);
  forgetFacts();
});
test.afterEach(() => {
  removeFamily(FAMILY.name);
  removeFamily(OTHER_FAMILY.name);
});

/** `MUSGO` is of Noa, who reads. `BRISA` and `NUBE` are of Iris, of the other Family; `ZARZA`, of Gil. */
const [MUSGO, BRISA, NUBE, ZARZA] = ['Musgo', 'Brisa', 'Nube', 'Zarza'] as const;
/** The name of an egg until its facts are saved: see `turnIntoEgg`. */
const HUEVITO = 'Huevito';

const TODAY = LABELS.today;
const toBrisa = { actor: NOA, owner: IRIS, pet: BRISA } as const;

/** With its four stats full and nobody near, it fell sick a minute ago and nobody has saved it. */
const FELL_SICK = {
  stats: { food: 7200, hygiene: 7200, happiness: 7200, energy: 7200 },
  minutesAlone: 3361,
};

/** Gives those facts and says which one is each. */
function giveNamed<Name extends string>(seeds: Readonly<Record<Name, FactSeed>>) {
  const names = Object.keys(seeds) as Name[];
  const ids = giveFacts(names.map((name) => seeds[name]));
  return Object.fromEntries(names.map((name, at) => [name, ids[at]])) as Record<Name, string>;
}

/** Of a list that it has to be long enough for. */
function at<Item>(list: readonly Item[], place: number): Item {
  const found = list[place];
  if (found === undefined) throw new Error(`there is no number ${place}`);
  return found;
}

/** With the clock of the page stopped, until one visit has been read. */
const untilAsked = (page: Page, pages: () => readonly unknown[]) =>
  expect
    .poll(async () => {
      await page.clock.runFor(20);
      return pages().length;
    })
    .toBe(1);

/** The visit of the entry with that id, by its button. */
const visitFrom = (page: Page, id: string, name: string = BRISA) =>
  openVisit(page, entryButton(page, id), name);

test('E08-REQ-10, E08-REQ-19, E08-REQ-22 (UJ-3): the Muro of the Clan shows «ha enfermado», which nobody has saved, and «Visitar» opens the visit', {
  tag: '@ci',
}, async ({ page }) => {
  givePet(NOA, well(MUSGO));
  givePet(IRIS, { name: BRISA, ...FELL_SICK });
  await enter(page);
  await openWall(page);
  // It is of the other Family.
  await expect(entries(page).filter({ hasText: LABELS.wallSick(BRISA) })).toHaveCount(0);

  await choose(page, 'clan');

  await expectBar(page, 'Muro');
  const its = entries(page).filter({ hasText: LABELS.wallSick(BRISA) });
  await expect(its).toHaveCount(1);
  await expect(its).toHaveAttribute('data-type', 'carogotchi.became_sick');
  await expect(its.getByText(LABELS.wallSick(BRISA), { exact: true })).toBeVisible();
  const visitIt = button(its, LABELS.visitPet(BRISA));
  await expect(visitIt).toBeVisible();
  await expect(its.getByText(LABELS.visitSomebody, { exact: true })).toBeVisible();

  await openVisit(page, visitIt, BRISA);

  await expectUses(page, 'help', 3, 3);
  await expectBar(page, 'Muro');
});

test('E08-REQ-02 (INV-1): the Muro without a session answers `unauthenticated`', {
  tag: '@ci',
}, async ({ page }) => {
  givePet(IRIS, well(BRISA));
  giveFacts([toBrisaVisit()]);
  await page.goto('/');

  const answers = await page.evaluate(() =>
    Promise.all(
      ['family', 'clan'].map(async (scope) => {
        const response = await fetch(`/api/wall?scope=${scope}`);
        return { status: response.status, text: await response.text() };
      }),
    ),
  );

  for (const { status, text } of answers) {
    expect(status).toBe(401);
    expect(JSON.parse(text)).toMatchObject({ error: { code: 'unauthenticated' } });
    for (const secret of [BRISA, IRIS, NOA]) expect(text).not.toContain(secret);
  }
  await expect(tabBar(page)).toHaveCount(0);
});

function toBrisaVisit(): FactSeed {
  return { type: 'visit.made', ...toBrisa };
}

/* ---------- The sentences ---------- */

interface Told {
  readonly seed: FactSeed;
  readonly sentence: string;
  readonly icon: string;
  readonly stage: 'egg' | 'baby' | 'adult';
  /** The number of the avatar: that of Noa is 3; of Gil, 5; of Iris, 6. */
  readonly avatar: 3 | 5 | 6;
  /** Which Emote is heard. */
  readonly emote?: string;
  readonly species?: string;
}

const EMOTE_ROWS: readonly Told[] = EMOTES.map(({ id, name }) => ({
  seed: { type: 'interaction.emote', ...toBrisa, payload: { emoteId: id } },
  sentence: LABELS.wallEmote(NOA, BRISA),
  icon: `emote-${id}`,
  stage: 'baby',
  avatar: 3,
  emote: name,
}));

/** R297, from the newest to the oldest: a whole page. */
const TOLD: readonly Told[] = [
  {
    seed: toBrisaVisit(),
    sentence: LABELS.wallVisited(NOA, BRISA),
    icon: 'wall-visit',
    stage: 'baby',
    avatar: 3,
  },
  ...(['feed', 'clean', 'cheer'] as const).map(
    (kind): Told => ({
      seed: { type: 'interaction.help', ...toBrisa, payload: { kind } },
      sentence: LABELS.wallHelped(NOA, BRISA, kind),
      icon: `help-${kind}`,
      stage: 'baby',
      avatar: 3,
    }),
  ),
  {
    seed: { type: 'interaction.gift', actor: NOA, owner: IRIS, pet: NUBE },
    sentence: LABELS.wallGift(NOA, NUBE),
    icon: 'gift',
    stage: 'adult',
    avatar: 3,
  },
  {
    seed: { type: 'interaction.date', ...toBrisa, other: MUSGO },
    sentence: LABELS.wallDate(MUSGO, BRISA),
    icon: 'date',
    stage: 'baby',
    avatar: 3,
  },
  ...EMOTE_ROWS,
  {
    // It is an adult by now, and is drawn as it was born.
    seed: { type: 'carogotchi.hatched', actor: IRIS, pet: NUBE },
    sentence: LABELS.wallHatched(NUBE),
    icon: 'wall-hatch',
    stage: 'baby',
    avatar: 6,
  },
  {
    // The drawing is that of the fact, and not that of its row, which says that it is a baby.
    seed: { type: 'carogotchi.evolved', actor: IRIS, pet: BRISA },
    sentence: LABELS.wallGrown(BRISA),
    icon: 'wall-evolve',
    stage: 'adult',
    avatar: 6,
  },
  {
    seed: {
      type: 'egg.granted',
      actor: IRIS,
      payload: { speciesId: RARE.id, reason: 'streak' },
    },
    sentence: LABELS.wallEgg(IRIS),
    icon: 'wall-egg',
    stage: 'egg',
    avatar: 6,
    species: RARE.id,
  },
  {
    // That of an adoption, which has hatched since then.
    seed: { type: 'egg.granted', actor: IRIS, pet: NUBE },
    sentence: LABELS.wallEgg(IRIS),
    icon: 'wall-egg',
    stage: 'egg',
    avatar: 6,
  },
  {
    // Of a friend of Noa: only its owner is there.
    seed: { type: 'egg.granted', actor: NOA, owner: IRIS, origin: 'friendship' },
    sentence: LABELS.wallFriendshipEgg(IRIS),
    icon: 'wall-egg',
    stage: 'egg',
    avatar: 6,
  },
  {
    seed: { type: 'carogotchi.became_sick', owner: GIL, pet: ZARZA },
    sentence: LABELS.wallSick(ZARZA),
    icon: 'wall-sick',
    stage: 'baby',
    avatar: 5,
  },
  {
    seed: { type: 'visit.made', actor: NOA, owner: IRIS, pet: HUEVITO },
    sentence: LABELS.wallVisited(NOA, LABELS.anEgg),
    icon: 'wall-visit',
    stage: 'egg',
    avatar: 3,
  },
  {
    seed: {
      type: 'interaction.emote',
      actor: NOA,
      owner: IRIS,
      pet: HUEVITO,
      payload: { emoteId: 'risa' },
    },
    sentence: LABELS.wallEmote(NOA, LABELS.anEgg),
    icon: 'emote-risa',
    stage: 'egg',
    avatar: 3,
    emote: EMOTES.find(({ id }) => id === 'risa')?.name,
  },
];

/** Everybody with theirs and their own avatar, and every fact of `TOLD`. Gives their ids, in order. */
function giveEverything(): string[] {
  for (const [who, number] of [
    [NOA, 3],
    [GIL, 5],
    [IRIS, 6],
  ] as const) {
    setAvatar(who, number);
  }
  givePet(NOA, well(MUSGO));
  givePet(GIL, sick(ZARZA));
  givePets(IRIS, [well(BRISA), well(NUBE, { stage: 'adult' }), well(HUEVITO)]);
  const ids = giveFacts(TOLD.map(({ seed }) => seed));
  turnIntoEgg(HUEVITO);
  return ids;
}

/** What the visit answers has no name, or the web leaves one out on purpose. */
const nameOf = ({ seed, sentence, emote }: Told) =>
  seed.type === 'carogotchi.became_sick'
    ? LABELS.visitPet(ZARZA)
    : LABELS.wallEntry(sentence, TODAY, emote);
/** An egg that waits is no Carogotchi, so there is nobody to visit. */
const isVisitable = ({ seed }: Told) => !!seed.pet;

test.describe('what an entry says', () => {
  test('E08-REQ-17, E08-REQ-18, E08-REQ-19: each sentence, its day, its icon, its drawing and its avatar', async ({
    page,
  }) => {
    const ids = giveEverything();
    await atWall(page);

    await expectIds(page, ids);
    for (const [place, told] of TOLD.entries()) {
      const one = entry(page, at(ids, place));
      const { sentence, icon, stage, avatar, species = SPECIES.id } = told;
      await expect(one, sentence).toHaveAttribute('data-type', told.seed.type);
      await expect(one.getByText(sentence, { exact: true }), sentence).toHaveCount(1);
      await expect(one.getByText(sentence, { exact: true })).toBeVisible();
      await expect(day(one)).toHaveText(TODAY);
      await expect(wallIcon(one), sentence).toHaveCount(1);
      await expect(wallIcon(one), sentence).toHaveAttribute('data-wall-icon', icon);
      await expect(whose(one), sentence).toHaveCount(1);
      await expect(whose(one), sentence).toHaveAttribute('data-avatar', `avatar-${avatar}`);
      await expect(sprite(one), sentence).toHaveCount(1);
      await expect(sprite(one), sentence).toHaveAttribute('data-stage', stage);
      await expect(sprite(one), sentence).toHaveAttribute('data-species', species);
    }
  });

  test('E08-REQ-21: each icon is the drawing of DESIGN.md, twice its size', async ({ page }) => {
    const ids = giveEverything();
    await atWall(page);
    await expectIds(page, ids);

    for (const [place, { icon }] of TOLD.entries()) {
      const one = entry(page, at(ids, place));
      await bringIntoView(one);
      const drawing = wallIconDrawing(one);
      expect(await drawingOf(drawing, 16), icon).toEqual(wallDrawing(icon));
      expect(await drawing.boundingBox(), icon).toMatchObject({ width: 32, height: 32 });
      expect(await sprite(one).boundingBox(), icon).toMatchObject({ width: 64, height: 64 });
      expect(await whose(one).boundingBox(), icon).toMatchObject({ width: 32, height: 32 });
    }
    const ofTheTab = await drawingOf(wallTab(page).locator('svg'), 16);
    expect(ofTheTab, 'that of the tab').toEqual(drawnInDesign('tab-wall'));
  });

  test('E08-REQ-27 (R302, R312): what is heard of each: a list, the name of its button and no drawing', async ({
    page,
  }) => {
    const ids = giveEverything();
    await atWall(page);
    await expectIds(page, ids);

    await expect(panel(page).getByRole('list')).toHaveCount(1);
    await expect(panel(page).getByRole('listitem')).toHaveCount(TOLD.length);
    for (const [place, told] of TOLD.entries()) {
      const one = entry(page, at(ids, place));
      if (isVisitable(told)) {
        await expect(one.getByRole('button'), told.sentence).toHaveCount(1);
        await expect(one.getByRole('button')).toHaveAccessibleName(nameOf(told));
      } else {
        await expect(one.getByRole('button'), told.sentence).toHaveCount(0);
        const heard = await one.ariaSnapshot();
        expect(heard).toContain(told.sentence);
        expect(heard).toContain(TODAY);
      }
      await expect(one.getByRole('img'), told.sentence).toHaveCount(0);
    }
    // That of a sickness says «Visitar», and its sentence and its day are read as text (R312).
    const sickness = entry(
      page,
      at(
        ids,
        TOLD.findIndex(({ icon }) => icon === 'wall-sick'),
      ),
    );
    await expect(sickness.getByText(LABELS.visitSomebody, { exact: true })).toBeVisible();
    const heard = await sickness.ariaSnapshot();
    expect(heard).toContain(LABELS.wallSick(ZARZA));
    expect(heard).toContain(TODAY);
  });

  test('E08-REQ-18, E08-REQ-27 (R312): which Emote it was is only for the screen reader', async ({
    page,
  }) => {
    givePet(NOA, well(MUSGO));
    givePet(IRIS, well(BRISA));
    const risa = { emoteId: 'risa' };
    const { toTheirs, toMine } = giveNamed({
      toTheirs: { type: 'interaction.emote', ...toBrisa, payload: risa },
      toMine: { type: 'interaction.emote', actor: IRIS, owner: NOA, pet: MUSGO, payload: risa },
    });
    const heardAs = at(
      EMOTES.filter(({ id }) => id === 'risa').map(({ name }) => name),
      0,
    );
    await atWall(page);
    await expectIds(page, [toTheirs, toMine]);

    expect(await seenText(panel(page))).not.toContain(heardAs);
    await expect(entryButton(page, toTheirs)).toHaveAccessibleName(
      LABELS.wallEntry(LABELS.wallEmote(NOA, BRISA), TODAY, heardAs),
    );
    // One's own has no button: it is read, and nobody sees it.
    const own = entry(page, toMine);
    expect(await own.ariaSnapshot()).toContain(heardAs);
    expect(await isForScreenReadersOnly(own.getByText(heardAs).last())).toBe(true);
  });

  test('E08-REQ-18 (AD-44, R297, R298): a help, an Emote and a type that the web does not know', async ({
    page,
  }) => {
    givePet(NOA, well(MUSGO));
    givePet(IRIS, well(BRISA));
    const help = { type: 'interaction.help', ...toBrisa } as const;
    const emote = { type: 'interaction.emote', ...toBrisa } as const;
    const ids = giveNamed({
      sung: help,
      without: help,
      gone: toBrisaVisit(),
      later: emote,
      mute: emote,
      last: toBrisaVisit(),
    });
    const changes: Readonly<Record<string, object>> = {
      [ids.sung]: { detail: { kind: 'sing' } },
      [ids.without]: { detail: {} },
      [ids.gone]: { type: 'carogotchi.flew' },
      [ids.later]: { detail: { emoteId: 'later' } },
      [ids.mute]: { detail: {} },
    };
    await enter(page);
    await alterEntries(page, (one) => ({ ...one, ...changes[one.id] }));
    await openWall(page);

    // The one that nobody knows leaves no gap.
    await expectIds(page, [ids.sung, ids.without, ids.later, ids.mute, ids.last]);
    await expect(panel(page).getByRole('listitem')).toHaveCount(5);
    for (const id of [ids.sung, ids.without]) {
      const sentence = LABELS.wallHelped(NOA, BRISA);
      await expect(entryButton(page, id)).toHaveAccessibleName(LABELS.wallEntry(sentence, TODAY));
      await expect(wallIcon(entry(page, id))).toHaveAttribute('data-wall-icon', 'help-cheer');
    }
    for (const id of [ids.later, ids.mute]) {
      const sentence = LABELS.wallEmote(NOA, BRISA);
      await expect(entryButton(page, id)).toHaveAccessibleName(LABELS.wallEntry(sentence, TODAY));
      const icon = wallIconDrawing(entry(page, id));
      await expect(wallIcon(entry(page, id))).toHaveAttribute('data-wall-icon', 'emote');
      expect(await drawingOf(icon, 16)).toEqual(wallDrawing('emote'));
    }
    expect(await seenText(panel(page))).not.toMatch(/later|sing|flew/);
  });

  test('E08-REQ-24 (R298): with nothing left to paint, it is as if nothing had happened', async ({
    page,
  }) => {
    givePet(IRIS, well(BRISA));
    giveFacts(visitsTo(BRISA, 2));
    await enter(page);
    await alterEntries(page, (one) => ({ ...one, type: 'carogotchi.flew' }));
    await openWall(page);

    await expect(nothingYet(page)).toBeVisible();
    await expect(entries(page)).toHaveCount(0);
  });

  test('E08-REQ-24 (R298, R310): with nothing to paint in the first page and more after it, only «Ver más»', async ({
    page,
  }) => {
    givePet(IRIS, well(BRISA));
    const ids = giveFacts(visitsTo(BRISA, 22));
    const unknown = ids.slice(0, 20);
    await enter(page);
    await alterEntries(page, (one) =>
      unknown.includes(one.id) ? { ...one, type: 'carogotchi.flew' } : one,
    );
    await openWall(page);

    await expect(seeMore(page)).toBeVisible();
    await expect(entries(page)).toHaveCount(0);
    await expect(nothingYet(page)).toHaveCount(0);
    await seeMore(page).click();
    await expectIds(page, ids.slice(20));
  });

  test('E08-REQ-17 (R301): the avatar, the icon under it, the words and the drawing', async ({
    page,
  }) => {
    givePet(IRIS, well(BRISA));
    const [id] = giveFacts([toBrisaVisit()]);
    await atWall(page);
    const one = entry(page, id as string);

    const [face, icon, words, date] = [
      await boxOf(whose(one)),
      await boxOf(wallIconDrawing(one)),
      await boxOf(one.getByText(LABELS.wallVisited(NOA, BRISA), { exact: true })),
      await boxOf(day(one)),
    ];
    expect(icon.y).toBeGreaterThanOrEqual(face.y + face.height);
    expect(Math.abs(icon.x - face.x)).toBeLessThanOrEqual(1);
    expect(words.x).toBeGreaterThanOrEqual(face.x + face.width);
    expect(date.y).toBeGreaterThanOrEqual(words.y + words.height - 1);
    await expectApart(sprite(one), [whose(one), wallIconDrawing(one), day(one)]);
  });
});

test.describe('eggs (D-E08-18)', () => {
  test('E08-REQ-19 (R299): nothing names a Species, neither seen nor heard', async ({ page }) => {
    const ids = giveEverything();
    await atWall(page);
    await expectIds(page, ids);

    const words = await everyWord(page);
    for (const { name } of CATALOGUE) expect(words, name).not.toContain(name);
  });

  test('E08-REQ-17 (R299): without a Species of its own, it is drawn as the egg of its Carogotchi', async ({
    page,
  }) => {
    givePet(IRIS, well(BRISA, { speciesId: RARE.id }));
    const [id] = giveFacts([{ type: 'egg.granted', actor: IRIS, pet: BRISA }]);
    await enter(page);
    await alterEntries(page, (one) => ({ ...one, detail: { origin: 'normal' } }));
    await openWall(page);
    await readingWall(page, () => segment(page, 'clan').click());

    const drawing = sprite(entry(page, id as string));
    await expect(drawing).toHaveAttribute('data-species', RARE.id);
    await expect(drawing).toHaveAttribute('data-stage', 'egg');
  });
});

test.describe('the day (R300)', () => {
  const AGO = [0, 1, 4, 10] as const;
  const seeds = () => AGO.map((daysAgo): FactSeed => ({ ...toBrisaVisit(), daysAgo }));

  test('E08-REQ-20: «Hoy», «Ayer», the day of the week and «3 ene», whatever the device says', async ({
    page,
  }) => {
    // The page believes that it is years later: only the server says what day it is.
    await page.clock.install({ time: new Date('2031-05-05T10:00:00Z') });
    givePet(IRIS, well(BRISA));
    const ids = giveFacts(seeds());
    const { today, entries: sent } = await atWall(page);
    await expectIds(page, ids);

    const labels = [];
    for (const [place, id] of ids.entries()) {
      const label = dayLabel(at(sent, place).clanDay, today);
      await expect(day(entry(page, id))).toHaveText(label);
      await expect(entryButton(page, id)).toHaveAccessibleName(
        LABELS.wallEntry(LABELS.wallVisited(NOA, BRISA), label),
      );
      labels.push(label);
    }
    expect(labels.slice(0, 2)).toEqual([LABELS.today, LABELS.yesterday]);
    expect(labels[2]).toMatch(/^(lunes|martes|miércoles|jueves|viernes|sábado|domingo)$/);
    expect(labels[3]).toMatch(
      /^([1-9]|[12]\d|3[01]) (ene|feb|mar|abr|may|jun|jul|ago|sep|oct|nov|dic)$/,
    );
  });

  test('E08-REQ-20, E08-REQ-26 (R316): no hour, no counter and no mark in the tab', async ({
    page,
  }) => {
    givePet(IRIS, well(BRISA));
    const ids = giveFacts([...seeds().slice(0, 3), ...visitsTo(BRISA, 3, 5)]);
    await atWall(page);
    await expectIds(page, ids);

    const words = (await everyWord(page))
      .replaceAll(NOA, '')
      .replaceAll(GIL, '')
      .replaceAll(IRIS, '');
    // The rest of the page, such as a script or the version, is not of the Muro.
    const heard = (await wallMain(page, 'clan').ariaSnapshot())
      .replaceAll(NOA, '')
      // How the snapshot says the level of a heading.
      .replaceAll(/\[[^\]]*\]/g, '');
    expect((await seenText(wallMain(page, 'clan'))).replaceAll(NOA, '')).not.toMatch(/\d/);
    expect(heard).not.toMatch(/\d/);
    expect(words).not.toMatch(/última conexión|sin leer|nuev[oa]s/i);
    await expect(wallTab(page)).toHaveText(LABELS.wall);
    await expect(wallTab(page)).toHaveAccessibleName(LABELS.wall);
    await expect(wallTab(page).locator('.news-dot')).toHaveCount(0);
  });
});

/* ---------- The segments ---------- */

/** One of each: of both Families, of that of Noa and of that of Iris. */
function giveBoth() {
  givePet(NOA, well(MUSGO));
  givePet(GIL, well(ZARZA));
  givePets(IRIS, [well(BRISA), well(NUBE)]);
  return giveNamed({
    across: toBrisaVisit(),
    ofIris: { type: 'carogotchi.hatched', actor: IRIS, pet: NUBE },
    within: { type: 'interaction.help', actor: GIL, owner: NOA, pet: MUSGO },
    // The egg of a friend from another Family is not in one's own (D-E08-13).
    eggOfIris: { type: 'egg.granted', actor: NOA, owner: IRIS, origin: 'friendship' },
    ofGil: { type: 'carogotchi.evolved', actor: GIL, pet: ZARZA },
  });
}

test.describe('the segments', () => {
  test('E08-REQ-03, E08-REQ-04, E08-REQ-16: «Familia» first and «Clan», each with its title and its entries', async ({
    page,
  }) => {
    const ids = giveBoth();
    await enter(page);
    await openWall(page);

    await expectBar(page, 'Muro');
    await expect(wallMain(page)).toBeFocused();
    await expect(meButton(page)).toBeVisible();
    await expect(wallMain(page).locator('.device-frame')).toHaveCount(0);
    await expect(segments(page).getByRole('tab')).toHaveText([
      LABELS.ofFamily,
      LABELS.clanTab,
      LABELS.rankingTab,
    ]);
    await expectSegment(page, 'family');
    await expectIds(page, [ids.across, ids.within, ids.ofGil]);

    await choose(page, 'clan');

    await expect(wallTitle(page, 'clan')).toHaveText(INVENTED_CLAN_NAME);
    await expect(wallMain(page, 'clan')).toBeVisible();
    await expect(headingOne(page, LABELS.wall)).toHaveCount(0);
    await expectIds(page, Object.values(ids));
    // Of the ranking, only its segment (R403 of story 8.3): its own tests are in `ranking.spec.ts`.
    for (const text of [LABELS.thisWeek, LABELS.lastWeek, LABELS.rankingFoot]) {
      expect(await everyWord(page)).not.toContain(text);
    }
  });

  test('E08-REQ-16 (R296): changing segment is not a step, and each one is read as it is chosen', async ({
    page,
  }) => {
    givePet(NOA, well(MUSGO));
    givePet(IRIS, well(BRISA));
    giveFacts(visitsTo(BRISA, 2));
    await enter(page);
    const reads = wallReads(page);
    await openWall(page);
    const start = await page.evaluate(() => history.length);
    await choose(page, 'clan');
    await choose(page, 'family');
    await choose(page, 'clan');

    expect(await page.evaluate(() => history.length)).toBe(start);
    expect(reads).toEqual(
      ['family', 'clan', 'family', 'clan'].map((scope) => ({
        scope,
        cursor: null,
        refresh: undefined,
      })),
    );
    await page.goBack();
    await expectBar(page, 'Casa');
  });

  test('E08-REQ-16 (R296): the segment, what was loaded and the scroll stay on changing tab', async ({
    page,
  }) => {
    givePet(NOA, well(MUSGO));
    givePet(IRIS, well(BRISA));
    const ids = giveFacts(visitsTo(BRISA, 30));
    await atWall(page);
    await seeMore(page).click();
    await expectIds(page, ids);
    await wallReady(page);
    await bringIntoView(entry(page, at(ids, 24)));
    const top = await scrollTop(page);
    expect(top, 'control: it scrolls').toBeGreaterThan(300);

    for (const [name, tab] of [
      ['Mochila', backpackTab],
      ['Casa', homeTab],
      ['Clan', clanTab],
    ] as const) {
      // By the page itself: Playwright would scroll to the end of the page to touch the bar.
      await tab(page).evaluate((element: HTMLElement) => element.click());
      await expectBar(page, name);
      await readingWall(page, () => wallTab(page).click(), firstPageOf('clan'));
      await expectSegment(page, 'clan');
      await expectIds(page, ids);
      await expect.poll(async () => Math.abs((await scrollTop(page)) - top)).toBeLessThanOrEqual(1);
    }
  });

  test('E08-REQ-16 (R296): the scroll stays also if the touch that leaves comes before any event of it', async ({
    page,
  }) => {
    givePet(IRIS, well(BRISA));
    giveFacts(visitsTo(BRISA, 20));
    await atWall(page);
    await homeTab(page).evaluate((tab: HTMLElement) => {
      window.scrollTo(0, 300);
      tab.click();
    });
    await expectBar(page, 'Casa');

    await readingWall(page, () => wallTab(page).click(), firstPageOf('clan'));

    await expect.poll(() => scrollTop(page)).toBe(300);
  });

  test('E08-REQ-16 (R296): each segment keeps its own scroll', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 480 });
    givePet(IRIS, well(BRISA));
    giveFacts(visitsTo(BRISA, 20));
    await atWall(page);
    /** By the page itself: Playwright would scroll to touch it. */
    const change = async (scope: Scope) => {
      await segment(page, scope).evaluate((tab: HTMLElement) => tab.click());
      await expectSegment(page, scope);
    };
    await page.evaluate(() => window.scrollTo(0, 300));

    await change('family');
    await expect.poll(() => scrollTop(page)).toBe(0);
    await page.evaluate(() => window.scrollTo(0, 500));
    await change('clan');
    await expect.poll(() => scrollTop(page)).toBe(300);
    await change('family');
    await expect.poll(() => scrollTop(page)).toBe(500);
  });

  test('E08-REQ-16 (R296): a reload starts again in «Familia»', async ({ page }) => {
    givePet(NOA, well(MUSGO));
    givePet(IRIS, well(BRISA));
    const ids = giveFacts(visitsTo(BRISA, 25));
    await atWall(page);
    await seeMore(page).click();
    await expectIds(page, ids);

    await page.reload();
    await expect(tabBar(page)).toBeVisible();
    await homeTab(page).click();
    await openWall(page);

    await expectSegment(page, 'family');
    await expectIds(page, ids.slice(0, 20));
  });
});

/* ---------- What can be touched ---------- */

test.describe('what can be visited', () => {
  test('E08-REQ-22 (R302): the whole entry opens the visit, also that of a sickness', async ({
    page,
  }) => {
    givePet(NOA, well(MUSGO));
    givePet(GIL, sick(ZARZA));
    givePet(IRIS, well(BRISA));
    const ids = giveNamed({
      visit: toBrisaVisit(),
      sickness: { type: 'carogotchi.became_sick', owner: GIL, pet: ZARZA },
    });
    await atWall(page);
    await expectIds(page, Object.values(ids));

    const whole = await boxOf(entry(page, ids.visit));
    const its = await boxOf(entryButton(page, ids.visit));
    expect(whole.width - its.width, 'all of it is the button').toBeLessThanOrEqual(8);
    expect(whole.height - its.height).toBeLessThanOrEqual(8);
    expect(await hasShadow(entry(page, ids.visit))).toBe(true);
    // By its avatar and by its drawing: neither is the button «Visitar».
    for (const [id, name, part] of [
      [ids.visit, BRISA, sprite(entry(page, ids.visit))],
      [ids.sickness, ZARZA, whose(entry(page, ids.sickness))],
      [ids.sickness, ZARZA, sprite(entry(page, ids.sickness))],
    ] as const) {
      const [card, target] = [await boxOf(entry(page, id)), await boxOf(part)];
      const position = {
        x: target.x + target.width / 2 - card.x,
        y: target.y + target.height / 2 - card.y,
      };
      const taken = pageTaken(page);
      await entry(page, id).click({ position });
      await taken;
      await expect(visitMain(page, name)).toBeVisible();
      await readingWall(page, () => back(page).click());
      await wallReady(page);
    }
  });

  test('E08-REQ-13, E08-REQ-14, E08-REQ-22 (R303): not one’s own, nor one that rests, nor one of a retired Member', async ({
    page,
  }) => {
    const VERA = 'Vera 26';
    addMembers(OTHER_FAMILY.name, [VERA], PIN);
    givePet(NOA, well(MUSGO));
    givePet(VERA, well(ZARZA));
    givePets(IRIS, [well(BRISA), resting(NUBE)]);
    const help = { type: 'interaction.help', actor: GIL } as const;
    const ids = giveNamed({
      own: { ...help, owner: NOA, pet: MUSGO },
      resting: { ...help, owner: IRIS, pet: NUBE },
      retired: { ...help, owner: VERA, pet: ZARZA },
      byRetired: { type: 'visit.made', actor: VERA, owner: IRIS, pet: BRISA },
      egg: { type: 'egg.granted', actor: IRIS },
    });
    retireProfile(VERA);
    await atWall(page);
    await expectIds(page, Object.values(ids));
    const { sent } = requestsOf(page);

    for (const [id, sentence] of [
      [ids.own, LABELS.wallHelped(GIL, MUSGO, 'feed')],
      [ids.resting, LABELS.wallHelped(GIL, NUBE, 'feed')],
      [ids.retired, LABELS.wallHelped(GIL, ZARZA, 'feed')],
      [ids.egg, LABELS.wallEgg(IRIS)],
    ] as const) {
      const one = entry(page, id);
      await expect(one.getByText(sentence, { exact: true })).toBeVisible();
      await expect(one.getByRole('button')).toHaveCount(0);
      await expect(one.locator('a, [role="link"], [tabindex="0"]')).toHaveCount(0);
      expect(await hasShadow(one), sentence).toBe(false);
      await one.click();
      await page.waitForTimeout(150);
      await expectSegment(page, 'clan');
    }
    expect(sent).toEqual([]);
    // Whoever is retired is still named, and what they did can be opened.
    await expect(entryButton(page, ids.byRetired)).toHaveAccessibleName(
      LABELS.wallEntry(LABELS.wallVisited(VERA, BRISA), TODAY),
    );
    await visitFrom(page, ids.byRetired);
  });

  test('E08-REQ-14 (R303): a sickness of one’s own says so, without «Visitar»', async ({
    page,
  }) => {
    givePet(NOA, sick(MUSGO));
    const [id] = giveFacts([{ type: 'carogotchi.became_sick', owner: NOA, pet: MUSGO }]);
    await enter(page);
    await openWall(page);

    const one = entry(page, id as string);
    await expect(one.getByText(LABELS.wallSick(MUSGO), { exact: true })).toBeVisible();
    await expect(one.getByText(LABELS.visitSomebody)).toHaveCount(0);
    await expect(one.getByRole('button')).toHaveCount(0);
  });

  test('E08-REQ-26 (R304): nothing sends anything from here', async ({ page }) => {
    const ids = giveEverything();
    await enter(page);
    const { posts } = requestsOf(page);
    await openWall(page);
    await choose(page, 'clan');
    await expectIds(page, ids);

    expect(await everyWord(page)).not.toContain('Responder');
    await expect(wallMain(page, 'clan').getByRole('textbox')).toHaveCount(0);
    expect(posts()).toEqual([]);
  });
});

/* ---------- «Ver más» ---------- */

test.describe('«Ver más»', () => {
  test('E08-REQ-23: with 20 there is none', async ({ page }) => {
    givePet(IRIS, well(BRISA));
    const ids = giveFacts(visitsTo(BRISA, 20));
    await atWall(page);
    await expectIds(page, ids);
    await expect(seeMore(page)).toHaveCount(0);
  });

  test('E08-REQ-23 (R309): with 25 it brings five, moves nothing above and goes away', async ({
    page,
  }) => {
    givePet(IRIS, well(BRISA));
    const ids = giveFacts(visitsTo(BRISA, 25));
    await atWall(page);
    await expectIds(page, ids.slice(0, 20));
    const reads = wallReads(page);
    const last = await boxOf(entry(page, at(ids, 19)));
    const more = await boxOf(seeMore(page));
    expect(more.y, 'under the entries').toBeGreaterThanOrEqual(last.y + last.height);
    const inPage = async (id: string) => (await boxOf(entry(page, id))).y + (await scrollTop(page));
    const before = await inPage(at(ids, 19));

    await seeMore(page).click();

    await expectIds(page, ids);
    await expect(seeMore(page)).toHaveCount(0);
    await expect(entryButton(page, at(ids, 20))).toBeFocused();
    expect(Math.abs((await inPage(at(ids, 19))) - before)).toBeLessThanOrEqual(1);
    expect(reads).toEqual([{ scope: 'clan', cursor: ids[19], refresh: undefined }]);
    await expectSegment(page, 'clan');
  });

  test('E08-REQ-23: with 45, twice, in the segment where it is touched', async ({ page }) => {
    givePet(IRIS, well(BRISA));
    const ids = giveFacts(visitsTo(BRISA, 45));
    await atWall(page, 'family');
    const reads = wallReads(page);

    await seeMore(page).click();
    await expectIds(page, ids.slice(0, 40));
    await wallReady(page);
    await seeMore(page).click();

    await expectIds(page, ids);
    await expect(seeMore(page)).toHaveCount(0);
    expect(reads.map(({ scope, cursor }) => [scope, cursor])).toEqual([
      ['family', ids[19]],
      ['family', ids[39]],
    ]);
    // The other segment has only its first page.
    await wallReady(page);
    await choose(page, 'clan');
    await expectIds(page, ids.slice(0, 20));
    await expect(seeMore(page)).toBeVisible();
  });

  test('E08-REQ-23 (R309): one that is already on the screen is not painted twice', async ({
    page,
  }) => {
    givePet(IRIS, well(BRISA));
    const ids = giveFacts(visitsTo(BRISA, 25));
    const { entries: first } = await atWall(page);
    await page.route(NEXT_PAGE, async (route) => {
      const response = await route.fetch();
      const body = (await response.json()) as { entries: WallEntry[] };
      const [shown] = first.slice(-1);
      await route.fulfill({ response, json: { ...body, entries: [shown, ...body.entries] } });
    });

    await seeMore(page).click();

    await expectIds(page, ids);
    await expect(entryButton(page, at(ids, 20))).toBeFocused();
  });

  test('E08-REQ-23 (R309): the focus goes to the first new entry, also if it cannot be touched', async ({
    page,
  }) => {
    givePet(NOA, well(MUSGO));
    givePet(IRIS, well(BRISA));
    const own = { type: 'visit.made', actor: IRIS, owner: NOA, pet: MUSGO } as const;
    const ids = giveFacts([...visitsTo(BRISA, 20), own, ...visitsTo(BRISA, 2)]);
    await atWall(page);
    await seeMore(page).focus();

    await page.keyboard.press('Enter');

    await expectIds(page, ids);
    await expect(entry(page, at(ids, 20))).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(entryButton(page, at(ids, 21))).toBeFocused();
  });

  for (const [where, from] of [
    ['on the page', (page: Page) => wallMain(page, 'clan')],
    ['on the segment', (page: Page) => segment(page, 'clan')],
  ] as const) {
    // Safari gives the focus to no button that is touched: to what is behind it that takes it, or to nothing.
    test(`E08-REQ-23 (R309, R435 of story 8.3): as in Safari, with the focus left ${where}, it goes to the first new entry all the same`, async ({
      page,
    }) => {
      givePet(IRIS, well(BRISA));
      const ids = giveFacts(visitsTo(BRISA, 25));
      await atWall(page);
      await from(page).evaluate((element: HTMLElement) => element.focus({ preventScroll: true }));
      await expect(from(page)).toBeFocused();

      await seeMore(page).evaluate((element: HTMLElement) => element.click());

      await expectIds(page, ids);
      await expect(entryButton(page, at(ids, 20))).toBeFocused();
    });
  }

  test('E08-REQ-23 (R309, R435 of story 8.3): whoever goes somewhere else while it waits stays there', async ({
    page,
  }) => {
    givePet(IRIS, well(BRISA));
    const ids = giveFacts(visitsTo(BRISA, 25));
    await atWall(page);
    const release = await holdWall(page, NEXT_PAGE);
    await wallMain(page, 'clan').evaluate((main) => main.focus({ preventScroll: true }));
    await seeMore(page).evaluate((element: HTMLElement) => element.click());
    await expect(panel(page).getByText(LABELS.loading)).not.toHaveCount(0);

    await entryButton(page, at(ids, 3)).focus();
    release();

    await expectIds(page, ids);
    await expect(entryButton(page, at(ids, 3))).toBeFocused();
  });

  test('E08-REQ-23 (R309): while it waits it says «Un momento…» and takes no other touch', async ({
    page,
  }) => {
    givePet(IRIS, well(BRISA));
    const ids = giveFacts(visitsTo(BRISA, 25));
    await atWall(page);
    const reads = wallReads(page);
    const release = await holdWall(page, NEXT_PAGE);
    // Of the page itself: by the second one its name is another.
    const target = await seeMore(page).elementHandle();

    await target?.evaluate((element) => {
      (element as HTMLElement).click();
      (element as HTMLElement).click();
    });

    await expect(panel(page).getByText(LABELS.loading)).not.toHaveCount(0);
    await target?.evaluate((element) => (element as HTMLElement).click());
    await expectIds(page, ids.slice(0, 20));
    release();
    await expectIds(page, ids);
    await expect(panel(page).getByText(LABELS.loading)).toHaveCount(0);
    expect(reads).toHaveLength(1);
  });

  test('E08-REQ-23 (R306): what comes under the finger takes no touch for 400 ms', async ({
    page,
  }) => {
    await page.clock.install();
    givePet(IRIS, well(BRISA));
    const ids = giveFacts(visitsTo(BRISA, 25));
    await atWall(page);
    await expect(seeMore(page)).toBeVisible();
    const { pages } = requestsOf(page);
    await stopTheClock(page);

    await seeMore(page).evaluate((element: HTMLElement) => element.click());
    await expect
      .poll(async () => {
        await page.clock.runFor(20);
        return idsShown(page);
      })
      .toEqual(ids);
    await touch(entryButton(page, at(ids, 20)));
    await homeTab(page).click();
    await page.clock.runFor(50);

    await expectBar(page, 'Muro');
    expect(pages()).toEqual([]);
    expect(await entryButton(page, at(ids, 20)).getAttribute('aria-disabled')).not.toBe('true');
    // And the keyboard never waits.
    await entryButton(page, at(ids, 20)).press('Enter');
    await untilAsked(page, pages);
  });

  for (const [how, answer] of [
    ['the network fails', null],
    ['the server fails', failure(500, 'internal')],
  ] as const) {
    test(`E08-REQ-23 (R309): when ${how}: «No ha podido ser» and «Reintentar» in its place, and what was loaded stays`, async ({
      page,
    }) => {
      givePet(IRIS, well(BRISA));
      const ids = giveFacts(visitsTo(BRISA, 25));
      await atWall(page);
      await page.route(NEXT_PAGE, (route) => (answer ? route.fulfill(answer) : route.abort()));

      await seeMore(page).click();

      await expect(said(page, LABELS.actionFailed)).toBeVisible();
      await expect(retry(page)).toBeVisible();
      await expect(seeMore(page)).toHaveCount(0);
      await expectIds(page, ids.slice(0, 20));
      const last = await boxOf(entry(page, at(ids, 19)));
      expect((await boxOf(retry(page))).y, 'after the list').toBeGreaterThanOrEqual(
        last.y + last.height,
      );
      await page.unroute(NEXT_PAGE);
      await retry(page).click();
      await expectIds(page, ids);
      await expect(retry(page)).toHaveCount(0);
      await expect(page.getByText(LABELS.actionFailed)).toHaveCount(0);
    });
  }

  test('E08-REQ-23 (R309): after 10 s without an answer, «Reintentar»', async ({ page }) => {
    await page.clock.install();
    givePet(IRIS, well(BRISA));
    const ids = giveFacts(visitsTo(BRISA, 25));
    await atWall(page);
    let slow = true;
    await page.route(NEXT_PAGE, (route) => (slow ? undefined : route.continue()));

    await seeMore(page).click();
    await page.clock.runFor(9000);
    await expect(retry(page)).toHaveCount(0);
    await page.clock.runFor(1500);

    await expect(retry(page)).toBeVisible();
    await expectIds(page, ids.slice(0, 20));
    slow = false;
    await retry(page).click();
    await expectIds(page, ids);
  });

  test('E08-REQ-23 (R309): without a connection it is disabled', async ({ page }) => {
    givePet(IRIS, well(BRISA));
    const ids = giveFacts(visitsTo(BRISA, 25));
    await atWall(page);
    await page.context().setOffline(true);
    await expectOfflineBand(page);

    await expect(seeMore(page)).toBeDisabled();
    await expectIds(page, ids.slice(0, 20));

    await page.context().setOffline(false);
    await expect(seeMore(page)).toBeEnabled();
    await seeMore(page).click();
    await expectIds(page, ids);
  });

  test('E08-REQ-23, E08-REQ-25 (R309, PINNED): if a refresh has changed the cursor meanwhile, its answer is dropped', async ({
    page,
  }) => {
    givePet(IRIS, well(BRISA));
    const before = giveFacts(visitsTo(BRISA, 25));
    await atWall(page);
    await expectIds(page, before.slice(0, 20));
    const release = await holdWall(page, NEXT_PAGE);
    await seeMore(page).click();
    // More than a page: it shares nothing with what is seen.
    const after = giveFacts(visitsTo(BRISA, 21));

    await readingWall(page, () => lookAgain(page));
    await expectIds(page, after.slice(0, 20));
    const late = wallTaken(page, NEXT_PAGE);
    release();
    await late;
    await page.waitForTimeout(400);

    await expectIds(page, after.slice(0, 20));
    await expect(retry(page)).toHaveCount(0);
    await seeMore(page).click();
    await expectIds(page, [...after, ...before.slice(0, 19)]);
  });
});

/* ---------- Nothing yet ---------- */

test.describe('nothing yet', () => {
  for (const { scope, name } of SEGMENTS) {
    test(`E08-REQ-24: in «${name}»: «Aún no ha pasado nada» and «Visitar», which goes to Clan`, async ({
      page,
    }) => {
      givePet(NOA, well(MUSGO));
      givePet(IRIS, sick(BRISA));
      await atWall(page, scope);

      await expect(nothingYet(page)).toBeVisible();
      await expect(entries(page)).toHaveCount(0);
      await expect(seeMore(page)).toHaveCount(0);
      await expectBar(page, 'Muro');

      await reading(page, CLAN, () => button(panel(page), LABELS.visitSomebody).click());

      await expect(clanTitle(page)).toBeVisible();
      await expectBar(page, 'Clan');
      await expect(card(page, BRISA)).toBeVisible();
      await page.goBack();
      await expectBar(page, 'Casa');
    });
  }

  test('E08-REQ-24: it goes as soon as something happens', async ({ page }) => {
    givePet(IRIS, well(BRISA));
    await atWall(page);
    await expect(nothingYet(page)).toBeVisible();
    const ids = giveFacts([toBrisaVisit()]);

    await readingWall(page, () => comeBackToTheApp(page));

    await expectIds(page, ids);
    await expect(nothingYet(page)).toHaveCount(0);
  });
});

/* ---------- Reading again ---------- */

test.describe('reading again', () => {
  /** What the page is served from now on: these of the real entries, by their letters and with that cursor. */
  type Served = { readonly shown: string; readonly cursor: string | null };

  for (const { name, first, next, stays, asks } of [
    {
      name: 'what was after the deepest one that both share stays',
      first: { shown: 'abcd', cursor: 'd' },
      next: { shown: 'xac', cursor: 'y' },
      stays: 'xacd',
      asks: 'd',
    },
    {
      name: 'without any in common, the page takes the place of everything',
      first: { shown: 'abcd', cursor: 'd' },
      next: { shown: 'xy', cursor: 'y' },
      stays: 'xy',
      asks: 'y',
    },
    {
      name: 'the same page changes nothing',
      first: { shown: 'abcd', cursor: 'd' },
      next: { shown: 'abcd', cursor: 'y' },
      stays: 'abcd',
      asks: 'd',
    },
    {
      name: 'at the end there is no more',
      first: { shown: 'a', cursor: null },
      next: { shown: 'xa', cursor: 'y' },
      stays: 'xa',
      asks: null,
    },
  ] as const satisfies readonly {
    name: string;
    first: Served;
    next: Served;
    stays: string;
    asks: string | null;
  }[]) {
    test(`E08-REQ-25 (R308): ${name}`, async ({ page }) => {
      givePet(IRIS, well(BRISA));
      const letters = 'xyabcd';
      const ids = giveFacts(visitsTo(BRISA, letters.length));
      const idOf = (letter: string) => at(ids, letters.indexOf(letter));
      let served: Served = first;
      await page.route(FIRST_PAGE, async (route) => {
        const response = await route.fetch();
        const body = (await response.json()) as { entries: WallEntry[] };
        const { shown, cursor } = served;
        await route.fulfill({
          response,
          json: {
            ...body,
            entries: [...shown].map((letter) => body.entries.find(({ id }) => id === idOf(letter))),
            nextCursor: cursor && idOf(cursor),
          },
        });
      });
      await atWall(page);
      await expectIds(page, [...first.shown].map(idOf));

      served = next;
      await readingWall(page, () => comeBackToTheApp(page));

      await expectIds(page, [...stays].map(idOf));
      await page.waitForTimeout(300);
      await expectIds(page, [...stays].map(idOf), 'nor does it change later');
      if (asks === null) {
        await expect(seeMore(page)).toHaveCount(0);
        return;
      }
      const reads = wallReads(page);
      await seeMore(page).click();
      await expect.poll(() => reads.filter(({ cursor }) => cursor).length).toBe(1);
      expect(reads.find(({ cursor }) => cursor)?.cursor).toBe(idOf(asks));
    });
  }

  test('E08-REQ-25 (R308): on coming back only the first page is read, without renewing, and what was loaded stays', async ({
    page,
  }) => {
    givePet(IRIS, well(BRISA));
    const before = giveFacts(visitsTo(BRISA, 30));
    await atWall(page);
    await seeMore(page).click();
    await expectIds(page, before);
    const reads = wallReads(page);
    const { posts } = requestsOf(page);
    const added = giveFacts([toBrisaVisit()]);

    await readingWall(page, () => comeBackToTheApp(page));

    await expectIds(page, [...added, ...before]);
    expect(reads.length).toBeGreaterThan(0);
    for (const read of reads)
      expect(read).toEqual({ scope: 'clan', cursor: null, refresh: 'auto' });
    expect(posts()).toEqual([]);
  });

  test('E08-REQ-25 (R307): every 60 s, only the segment of the screen, and only with the page in view', async ({
    page,
  }) => {
    await page.clock.install();
    givePet(IRIS, well(BRISA));
    giveFacts(visitsTo(BRISA, 2));
    await atWall(page);
    const reads = wallReads(page);

    await page.clock.runFor(58_000);
    expect(reads).toHaveLength(0);
    await page.clock.runFor(3000);
    await expect.poll(() => reads.length).toBe(1);
    expect(reads[0]).toEqual({ scope: 'clan', cursor: null, refresh: 'auto' });

    await page.evaluate(() => {
      Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' });
      Object.defineProperty(document, 'hidden', { configurable: true, value: true });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    const seen = reads.length;
    await page.clock.runFor(200_000);
    expect(reads).toHaveLength(seen);
  });

  test('E08-REQ-25 (R307): out of the Muro it is not read', async ({ page }) => {
    await page.clock.install();
    givePet(NOA, well(MUSGO));
    givePet(IRIS, well(BRISA));
    giveFacts(visitsTo(BRISA, 2));
    await atWall(page);
    await homeTab(page).click();
    await expectBar(page, 'Casa');
    const reads = wallReads(page);

    await page.clock.runFor(130_000);

    expect(reads).toEqual([]);
  });

  test('E08-REQ-25 (R307): what comes above moves neither the focus nor what is being looked at, and nothing is said', async ({
    page,
  }) => {
    givePet(IRIS, well(BRISA));
    const before = giveFacts(visitsTo(BRISA, 20));
    await atWall(page);
    const target = entryButton(page, at(before, 12));
    await bringIntoView(target);
    await target.focus();
    const y = (await boxOf(target)).y;
    expect(await scrollTop(page), 'control: it scrolls').toBeGreaterThan(100);
    const ever = await watchFor(page, [LABELS.loading, LABELS.actionFailed]);
    const added = giveFacts(visitsTo(BRISA, 2));

    await readingWall(page, () => comeBackToTheApp(page));

    await expectIds(page, [...added, ...before]);
    await page.waitForTimeout(300);
    expect(Math.abs((await boxOf(target)).y - y)).toBeLessThanOrEqual(1);
    await expect(target).toBeFocused();
    expect(await ever()).toEqual([]);
  });

  test('E08-REQ-25 (R321): with the page at its very top, what is new comes under the segments', async ({
    page,
  }) => {
    givePet(IRIS, well(BRISA));
    const before = giveFacts(visitsTo(BRISA, 12));
    await atWall(page);
    await wallReady(page);
    expect(await scrollTop(page), 'control').toBe(0);
    const { y } = await boxOf(entry(page, at(before, 0)));
    const added = giveFacts([toBrisaVisit()]);

    await readingWall(page, () => comeBackToTheApp(page));

    await expectIds(page, [...added, ...before]);
    expect(await scrollTop(page)).toBe(0);
    expect(Math.abs((await boxOf(entry(page, at(added, 0)))).y - y)).toBeLessThanOrEqual(1);
  });

  test('AD-44 (R320): an answer that says more of an entry is read all the same', async ({
    page,
  }) => {
    givePet(IRIS, well(BRISA));
    const ids = giveFacts([toBrisaVisit()]);
    await alterEntries(page, (one) => ({
      ...one,
      later: true,
      detail: { ...one.detail, itemId: 'tirita', later: { deep: 1 } },
    }));

    await atWall(page);

    await expectIds(page, ids);
    await expect(panel(page)).not.toContainText('tirita');
    await expect(retry(page)).toHaveCount(0);
  });

  test('E08-REQ-14, E08-REQ-25 (R323): one of a later page that cannot be visited any more ends in «Ya no está»', async ({
    page,
  }) => {
    givePet(NOA, well(MUSGO));
    givePets(IRIS, [well(BRISA), well(NUBE)]);
    const ids = giveFacts([...visitsTo(BRISA, 20), ...visitsTo(NUBE, 2)]);
    await atWall(page);
    await seeMore(page).click();
    await expectIds(page, ids);
    await wallReady(page);
    sendAway(NUBE);
    await readingWall(page, () => comeBackToTheApp(page));
    await expect(entryButton(page, at(ids, 21))).toBeVisible();

    await readingWall(page, () => entryButton(page, at(ids, 21)).click());

    await expectSegment(page, 'clan');
    await expect(said(page, LABELS.gone)).toBeVisible();
    await expect(segment(page, 'clan')).toBeFocused();
  });

  test('E08-REQ-10, E08-REQ-25: a sickness that is healed goes, and its focus to the tab of the segment', async ({
    page,
  }) => {
    givePet(IRIS, sick(BRISA));
    const ids = giveNamed({
      visit: toBrisaVisit(),
      sickness: { type: 'carogotchi.became_sick', owner: IRIS, pet: BRISA },
    });
    await atWall(page);
    await entryButton(page, ids.sickness).focus();
    changeNamed(BRISA, "food = 5000, wellbeing = 'well'");

    await readingWall(page, () => comeBackToTheApp(page));

    await expectIds(page, [ids.visit]);
    await expect(segment(page, 'clan')).toBeFocused();
  });

  test('E08-REQ-10, E08-REQ-25 (R326): a sickness that was the last one of the first page goes too', async ({
    page,
  }) => {
    givePet(IRIS, sick(BRISA));
    const visits = visitsTo(BRISA, 21);
    const ids = giveFacts([
      ...visits.slice(0, 19),
      { type: 'carogotchi.became_sick', owner: IRIS, pet: BRISA },
      ...visits.slice(19),
    ]);
    await atWall(page);
    await expectIds(page, ids.slice(0, 20));
    changeNamed(BRISA, "food = 5000, wellbeing = 'well'");

    await readingWall(page, () => comeBackToTheApp(page));

    await expectIds(page, [...ids.slice(0, 19), at(ids, 20)]);
    await seeMore(page).click();
    await expectIds(page, [...ids.slice(0, 19), ...ids.slice(20)]);
  });

  test('E08-REQ-12, E08-REQ-25: a new name is in every entry', async ({ page }) => {
    givePet(IRIS, well(BRISA));
    const ids = giveFacts(visitsTo(BRISA, 3));
    await atWall(page);
    changeNamed(BRISA, "name = 'Brisita'");

    await readingWall(page, () => comeBackToTheApp(page));

    for (const id of ids) {
      await expect(entryButton(page, id)).toHaveAccessibleName(
        LABELS.wallEntry(LABELS.wallVisited(NOA, 'Brisita'), TODAY),
      );
    }
  });

  test('E08-REQ-25 (R307): an older answer is dropped, and a failure is not told', async ({
    page,
  }) => {
    givePet(IRIS, well(BRISA));
    const ids = giveFacts(visitsTo(BRISA, 3));
    await atWall(page);
    const now = Date.now();
    const ever = await watchFor(page, [LABELS.actionFailed, LABELS.nothingYet, LABELS.retry]);
    const serve = async (later: number, changes: object) => {
      await page.unrouteAll({ behavior: 'wait' });
      await page.route(WALL, async (route) => {
        const response = await route.fetch();
        const body = (await response.json()) as object;
        await route.fulfill({ response, json: { ...body, serverNow: now + later, ...changes } });
      });
      await readingWall(page, () => comeBackToTheApp(page));
      await page.waitForTimeout(400);
    };

    await serve(60_000, {});
    await serve(30_000, { entries: [], nextCursor: null });
    await expectIds(page, ids);

    await page.unrouteAll({ behavior: 'wait' });
    let failed = 0;
    await page.route(WALL, async (route) => {
      await route.fulfill(failure(500, 'internal'));
      failed += 1;
    });
    await comeBackToTheApp(page);
    await expect.poll(() => failed).toBeGreaterThan(0);
    await page.waitForTimeout(300);

    await expectIds(page, ids);
    expect(await ever()).toEqual([]);
  });
});

/* ---------- The visit from the Muro ---------- */

test.describe('a visit from the Muro (R305)', () => {
  /** The Muro of the Clan with two pages, scrolled to the entry `BRISA` number 30, which is looked at. */
  async function deepInTheWall(page: Page) {
    givePet(NOA, well(MUSGO));
    givePet(IRIS, well(BRISA));
    const ids = giveFacts(visitsTo(BRISA, 35));
    await atWall(page);
    await seeMore(page).click();
    await expectIds(page, ids);
    await wallReady(page);
    const id = at(ids, 29);
    await bringIntoView(entry(page, id));
    const top = await scrollTop(page);
    expect(top, 'control: it scrolls').toBeGreaterThan(300);
    return { ids, id, top, y: (await boxOf(entry(page, id))).y };
  }

  for (const [how, goBack] of [
    ['«Atrás»', (page: Page) => back(page).click()],
    ['the back of the browser', (page: Page) => page.goBack()],
  ] as const) {
    test(`E08-REQ-22: with ${how}, the Muro is as it was left, before it is read again`, async ({
      page,
    }) => {
      const { ids, id, top, y } = await deepInTheWall(page);
      await visitFrom(page, id);
      await expectBar(page, 'Muro');
      expect(await scrollTop(page), 'a visit opens at its top').toBe(0);
      const release = await holdWall(page);
      const ever = await watchFor(page, [LABELS.loading]);

      await goBack(page);

      await expectSegment(page, 'clan');
      await expectIds(page, ids);
      await expect(entryButton(page, id)).toBeFocused();
      expect(Math.abs((await scrollTop(page)) - top)).toBeLessThanOrEqual(1);
      expect(await ever()).toEqual([]);
      const read = wallTaken(page);
      release();
      await read;
      // The visit itself is one entry more, over the others: what is looked at stays.
      await expect(entries(page)).toHaveCount(ids.length + 1);
      await page.waitForTimeout(300);
      await expect(entryButton(page, id)).toBeFocused();
      expect(Math.abs((await boxOf(entry(page, id))).y - y)).toBeLessThanOrEqual(1);
      await expectBar(page, 'Muro');
      await page.goBack();
      await expectBar(page, 'Casa');
    });
  }

  test('E08-REQ-22: if the entry that opened it is not there any more, the focus goes to its segment', async ({
    page,
  }) => {
    givePet(NOA, well(MUSGO));
    givePet(IRIS, sick(BRISA));
    const [id] = giveFacts([{ type: 'carogotchi.became_sick', owner: IRIS, pet: BRISA }]);
    await atWall(page);
    await visitFrom(page, id as string);
    changeNamed(BRISA, "food = 5000, wellbeing = 'well'");

    await readingWall(page, () => back(page).click());

    await expect(entry(page, id as string)).toHaveCount(0);
    await expect(segment(page, 'clan')).toBeFocused();
  });

  /** Forward stays in the Muro, and asks for no visit. */
  async function expectNothingAhead(page: Page) {
    // The move of the page itself has ended.
    await page.waitForTimeout(300);
    const { pages, visits } = requestsOf(page);
    await page.goForward();
    await page.waitForTimeout(400);
    await expectSegment(page, 'clan');
    await expect(back(page)).toHaveCount(0);
    expect([...pages(), ...visits()]).toEqual([]);
  }

  test('E08-REQ-22: the tab «Muro» goes to its top, in the same segment, with nothing ahead', async ({
    page,
  }) => {
    const { id } = await deepInTheWall(page);
    await visitFrom(page, id);

    await readingWall(page, () => wallTab(page).click());

    await expectSegment(page, 'clan');
    await expectBar(page, 'Muro');
    await expect.poll(() => scrollTop(page)).toBe(0);
    await expectNothingAhead(page);
    await page.goBack();
    await expectBar(page, 'Casa');
  });

  for (const [name, tab] of [
    ['Mochila', backpackTab],
    ['Clan', clanTab],
    ['Carodex', carodexTab],
  ] as const) {
    test(`E08-REQ-22: «${name}» from it, and back goes to Casa, never into the visit`, async ({
      page,
    }) => {
      givePet(NOA, well(MUSGO));
      givePet(IRIS, well(BRISA));
      const [id] = giveFacts([toBrisaVisit()]);
      await atWall(page);
      await visitFrom(page, id as string);
      const { visits } = requestsOf(page);

      await tab(page).click();
      await expectBar(page, name);
      await expect(visitMain(page, BRISA)).toHaveCount(0);
      await page.goBack();
      await expectBar(page, 'Casa');
      await expect(careKey(page, 'feed')).toBeVisible();
      await page.waitForTimeout(300);

      await expectBar(page, 'Casa');
      expect(visits()).toEqual([]);
    });
  }

  test('E08-REQ-22: forward from the Muro opens the visit again, read afresh', async ({ page }) => {
    givePet(NOA, well(MUSGO));
    givePet(IRIS, well(BRISA));
    const [id] = giveFacts([toBrisaVisit()]);
    await atWall(page);
    await visitFrom(page, id as string);
    await readingWall(page, () => back(page).click());
    await expect(entryButton(page, id as string)).toBeFocused();
    changeNamed(BRISA, "name = 'Brisita'");
    const { pages } = requestsOf(page);

    await page.goForward();

    await expect(visitMain(page, 'Brisita')).toBeVisible();
    expect(pages()).toHaveLength(1);
    await expectBar(page, 'Muro');
    await back(page).click();
    await expectSegment(page, 'clan');
    await expect(entryButton(page, id as string)).toBeFocused();
  });

  /** The Muro at its top, in the same segment, with what happened said once and the focus on its tab. */
  async function expectGone(page: Page) {
    await expectSegment(page, 'clan');
    await expect(said(page, LABELS.gone)).toBeVisible();
    await expect(announced(page, LABELS.gone)).toBeAttached();
    await expect(segment(page, 'clan')).toBeFocused();
    await expect.poll(() => scrollTop(page)).toBe(0);
    await expectBar(page, 'Muro');
    await expect(page.getByText(LABELS.actionFailed)).toHaveCount(0);
  }

  for (const [what, go] of [
    ['its owner is retired', () => retireProfile(IRIS)],
    ['it goes to rest', () => sendAway(BRISA)],
  ] as const) {
    test(`E08-REQ-22 (R305): ${what} with the visit open: the Muro, which is read again`, async ({
      page,
    }) => {
      const { ids, id } = await deepInTheWall(page);
      await visitFrom(page, id);
      const reads = wallReads(page);
      go();

      await comeBackToTheApp(page);

      await expectGone(page);
      await expect.poll(() => reads.length).toBeGreaterThan(0);
      // Of the page that has been read again: still there, and it cannot be visited. The deeper ones
      // stay as they were loaded (R308).
      await expect(entry(page, at(ids, 0))).toHaveCount(1);
      await expect(entryButton(page, at(ids, 0))).toHaveCount(0);
      await expect(page.getByText(LABELS.gone)).toHaveCount(0, { timeout: 8000 });
      await expectNothingAhead(page);
      const ever = await watchFor(page, [LABELS.gone]);
      await backpackTab(page).click();
      await expectBar(page, 'Mochila');
      await readingWall(page, () => wallTab(page).click());
      await page.waitForTimeout(300);
      expect(await ever(), 'only once').toEqual([]);
    });
  }

  test('E08-REQ-22 (R305): it goes between the list and its visit', async ({ page }) => {
    givePet(NOA, well(MUSGO));
    givePet(IRIS, well(BRISA));
    const [id] = giveFacts([toBrisaVisit()]);
    await atWall(page);
    sendAway(BRISA);

    await entryButton(page, id as string).click();

    await expectGone(page);
    await expect(entryButton(page, id as string)).toHaveCount(0);
    await expectNothingAhead(page);
  });

  test('E08-REQ-22 (R305): it goes while it is helped', async ({ page }) => {
    givePet(NOA, well(MUSGO));
    givePet(IRIS, sick(BRISA));
    const [id] = giveFacts([toBrisaVisit()]);
    await atWall(page);
    await visitFrom(page, id as string);
    sendAway(BRISA);

    await helpOf(page, 'feed').click();

    await expectGone(page);
  });

  test('E08-REQ-22 (R305, R200): it goes with the scene of a date open, and closing it goes to the Muro', async ({
    page,
  }) => {
    givePet(NOA, well(MUSGO));
    givePet(IRIS, well(BRISA));
    const [id] = giveFacts([toBrisaVisit()]);
    await atWall(page);
    await visitFrom(page, id as string);
    await goOnDate(page);
    await expectScene(page);
    retireProfile(IRIS);
    const gone = page.waitForResponse(
      (answer) => PAGE.test(new URL(answer.url()).pathname) && answer.status() === 404,
    );
    await comeBackToTheApp(page);
    await gone;
    await page.waitForTimeout(300);
    await expectScene(page);

    await closeScene(page);

    await expectGone(page);
  });

  test('E08-REQ-22 (R305): the session ends in it: the PIN, the visit and the Muro under it', async ({
    page,
  }) => {
    givePet(NOA, well(MUSGO));
    givePet(IRIS, well(BRISA));
    const [id] = giveFacts([toBrisaVisit()]);
    await atWall(page);
    await visitFrom(page, id as string);
    closeSessionsOf(NOA);

    await comeBackToTheApp(page);

    await expect(button(page, LABELS.erase)).toBeVisible();
    await expect(page.getByText(BRISA)).toHaveCount(0);
    await typePin(page, PIN);
    await expect(visitMain(page, BRISA)).toBeVisible();
    await expectBar(page, 'Muro');
    await page.goBack();
    await expectBar(page, 'Muro');
    await expect(segments(page)).toBeVisible();
    await expect(entry(page, id as string)).toBeVisible();
    await page.goBack();
    await expectBar(page, 'Casa');
  });

  test('E08-REQ-22 (R305): a visit from Clan still goes back to Clan, also after one from the Muro', async ({
    page,
  }) => {
    givePet(NOA, well(MUSGO));
    givePet(IRIS, sick(BRISA));
    const [id] = giveFacts([toBrisaVisit()]);
    await atWall(page);
    await visitFrom(page, id as string);
    await readingWall(page, () => back(page).click());
    await wallReady(page);

    await openClan(page);
    await openVisit(page, card(page, BRISA), BRISA);
    await expectBar(page, 'Clan');
    await back(page).click();
    await expect(card(page, BRISA)).toBeFocused();
    await expectBar(page, 'Clan');

    await page.waitForTimeout(HOLD_MS + 100);
    await openVisit(page, card(page, BRISA), BRISA);
    sendAway(BRISA);
    await comeBackToTheApp(page);
    await expect(said(page, LABELS.gone)).toBeVisible();
    await expectBar(page, 'Clan');
    await expect(segments(page)).toHaveCount(0);
  });

  for (const [how, leave] of [
    ['«Atrás»', (page: Page) => back(page).click()],
    ['the back of the browser', (page: Page) => page.goBack()],
  ] as const) {
    test(`E08-REQ-22 (R306): by ${how}, neither the entries nor the bar take a touch for 400 ms, and the keyboard does not wait`, async ({
      page,
    }) => {
      await page.clock.install();
      givePet(NOA, well(MUSGO));
      givePet(IRIS, well(BRISA));
      const [id] = giveFacts([toBrisaVisit()]);
      await atWall(page);
      await visitFrom(page, id as string);
      await stopTheClock(page);
      const { pages } = requestsOf(page);

      await leave(page);
      await untilThere(page, entryButton(page, id as string));
      await touch(entryButton(page, id as string));
      await homeTab(page).click();
      // Nor «Yo» nor the segments (R322).
      await touch(meButton(page));
      await touch(segment(page, 'family'));
      await page.clock.runFor(150);

      await expectSegment(page, 'clan');
      await expectBar(page, 'Muro');
      await expect(entryButton(page, id as string)).toBeVisible();
      expect(pages()).toEqual([]);
      expect(await entryButton(page, id as string).getAttribute('aria-disabled')).not.toBe('true');
      await entryButton(page, id as string).press('Enter');
      await untilAsked(page, pages);
    });
  }
});

/* ---------- The first read, and whose it is ---------- */

/** The `mist` boxes that stand for what is being read, which only the eye finds. */
async function boxesOf(page: Page) {
  const mist = await tokenColour(page, 'mist');
  return page.getByRole('main').evaluate(
    (element, colour) =>
      [...element.querySelectorAll('*')].filter((one) => {
        const { width, height } = one.getBoundingClientRect();
        const isHidden = !!one.closest('[aria-hidden="true"]');
        const { backgroundColor } = getComputedStyle(one);
        return backgroundColor === colour && isHidden && width > 80 && height >= 16;
      }).length,
    mist,
  );
}

test.describe('the first read of each segment (R311)', () => {
  /** Shows that segment, without waiting for what it reads. */
  async function show(page: Page, scope: Scope) {
    if (scope === 'family') await wallTab(page).click();
    else {
      await openWall(page);
      await segment(page, 'clan').click();
    }
    await expect(panelOf(page, scope)).toBeVisible();
  }

  for (const { scope, name } of SEGMENTS) {
    test(`E08-REQ-25: of «${name}»: boxes, and «Un momento…» only for the reader`, async ({
      page,
    }) => {
      givePet(IRIS, well(BRISA));
      const ids = giveFacts(visitsTo(BRISA, 3));
      await enter(page);
      const release = await holdWall(page, firstPageOf(scope));
      const ever = await watchFor(page, [LABELS.nothingYet, LABELS.actionFailed]);

      await show(page, scope);

      await expect(announced(page, LABELS.loading)).toBeAttached();
      expect(await isForScreenReadersOnly(announced(page, LABELS.loading))).toBe(true);
      await expect(entries(page)).toHaveCount(0);
      await expect(retry(page)).toHaveCount(0);
      expect(await boxesOf(page), 'the shape of what comes').toBeGreaterThanOrEqual(2);
      await expectBar(page, 'Muro');
      release();
      await expectIds(page, ids);
      await expect(page.getByText(LABELS.loading)).toHaveCount(0);
      expect(await ever()).toEqual([]);
    });

    for (const [how, answer] of [
      ['the network fails', null],
      ['the server fails', failure(500, 'internal')],
    ] as const) {
      test(`E08-REQ-24, E08-REQ-25: when ${how} in «${name}»: «No ha podido ser» and «Reintentar», and not that nothing has happened`, async ({
        page,
      }) => {
        givePet(IRIS, well(BRISA));
        const ids = giveFacts(visitsTo(BRISA, 3));
        await enter(page);
        const which = firstPageOf(scope);
        await page.route(which, (route) => (answer ? route.fulfill(answer) : route.abort()));

        await show(page, scope);

        await expect(said(page, LABELS.actionFailed)).toBeVisible();
        await expect(retry(page)).toBeVisible();
        await expect(nothingYet(page)).toHaveCount(0);
        await expect(entries(page)).toHaveCount(0);
        // The other segment is another list.
        await wallReady(page);
        await choose(page, scope === 'family' ? 'clan' : 'family');
        await expectIds(page, ids);
        await expect(retry(page)).toHaveCount(0);
        await segment(page, scope).click();
        await expect(retry(page)).toBeVisible();
        await wallReady(page);
        await page.unroute(which);
        await retry(page).click();
        await expectIds(page, ids);
        await expect(page.getByText(LABELS.actionFailed)).toHaveCount(0);
      });
    }

    test(`E08-REQ-25: of «${name}», after 10 s: «Reintentar», which reads it`, async ({ page }) => {
      await page.clock.install();
      givePet(IRIS, well(BRISA));
      const ids = giveFacts(visitsTo(BRISA, 3));
      await enter(page);
      let slow = true;
      await page.route(firstPageOf(scope), (route) => (slow ? undefined : route.continue()));
      await show(page, scope);
      await expect(announced(page, LABELS.loading)).toBeAttached();

      await page.clock.runFor(9000);
      await expect(retry(page)).toHaveCount(0);
      await page.clock.runFor(1500);
      await expect(retry(page)).toBeVisible();
      await expect(nothingYet(page)).toHaveCount(0);
      slow = false;
      await retry(page).click();

      await expectIds(page, ids);
      await expect(retry(page)).toHaveCount(0);
    });
  }

  test('E08-REQ-25 (R311): without a connection, the band, and what was read stays', async ({
    page,
  }) => {
    givePet(NOA, well(MUSGO));
    givePet(IRIS, well(BRISA));
    const ids = giveFacts(visitsTo(BRISA, 3));
    await atWall(page);
    await expectIds(page, ids);
    await page.context().setOffline(true);
    await expectOfflineBand(page);

    await segment(page, 'family').click();
    await expectSegment(page, 'family');
    await expectIds(page, ids);
    await wallReady(page);
    await homeTab(page).click();
    await expectBar(page, 'Casa');
    await wallTab(page).click();
    await expectIds(page, ids);
    await expect(page.getByText(LABELS.actionFailed)).toHaveCount(0);
    await expect(retry(page)).toHaveCount(0);
    await page.context().setOffline(false);
  });
});

test('E08-REQ-25 (R311, R383): scrolled down, the whole band is seen over the segments', async ({
  page,
}) => {
  givePet(IRIS, well(BRISA));
  const ids = giveFacts(visitsTo(BRISA, 12));
  await atWall(page);
  await expectIds(page, ids);
  await scrollDown(page);
  expect(await scrollTop(page), 'control').toBeGreaterThan(100);
  await page.context().setOffline(true);

  await expectOfflineBand(page);
  await expectInSight(offlineBand(page));
  await expectInSight(segment(page, 'clan'));
  await page.context().setOffline(false);
  await expect(offlineBand(page)).toHaveCount(0);
  await expectInSight(segment(page, 'clan'));
});

test.describe('somebody else on the same device (R296, R307)', () => {
  test('E08-REQ-25 (R382): after «Salir» nothing is kept of the Muro, also for the same one', async ({
    page,
  }) => {
    givePet(IRIS, well(BRISA));
    giveFacts(visitsTo(BRISA, 25));
    await atWall(page);
    await homeTab(page).click();
    await signOut(page);
    await profile(page, NOA).click();
    await typePin(page, PIN);
    await expectBar(page, 'Casa');
    const release = await holdWall(page);

    await wallTab(page).click();

    // As the first time: «Familia», and nothing until it is read.
    await expectSegment(page, 'family');
    await expect(entries(page)).toHaveCount(0);
    release();
    await expect(entries(page)).toHaveCount(20);
  });

  test('E08-REQ-25 (INV-1): the next one starts in «Familia», without anything of who was there', async ({
    page,
  }) => {
    givePet(NOA, well(MUSGO));
    givePet(GIL, well(ZARZA));
    givePet(IRIS, well(BRISA));
    const ids = giveFacts([toBrisaVisit()]);
    await atWall(page);
    await expectIds(page, ids);
    await signOut(page);
    await profile(page, GIL).click();
    await typePin(page, PIN);
    await expectBar(page, 'Casa');
    const release = await holdWall(page);

    await wallTab(page).click();

    await expect(announced(page, LABELS.loading)).toBeAttached();
    await expectSegment(page, 'family');
    await expect(entries(page)).toHaveCount(0);
    release();
    await expectIds(page, ids);
  });

  test('E08-REQ-25 (R307): with the `memberId` of another one, the web starts again', async ({
    page,
  }) => {
    givePet(NOA, well(MUSGO));
    givePet(GIL, well(ZARZA));
    givePet(IRIS, well(BRISA));
    giveFacts([toBrisaVisit()]);
    await atWall(page);
    await gilEnters(page, GIL);

    await comeBackToTheApp(page);

    // `gilEnters` keeps «Yo» from the tab: it cannot tell yet who is there.
    await expect(retry(page)).toBeVisible();
    await expect(entries(page)).toHaveCount(0);
    await page.unroute('**/api/me');
    await retry(page).click();
    await expect(tabBar(page)).toBeVisible();
  });

  test('E08-REQ-02 (R307): a session that ends asks for the PIN and returns to the Muro', async ({
    page,
  }) => {
    givePet(NOA, well(MUSGO));
    givePet(IRIS, well(BRISA));
    const ids = giveFacts([toBrisaVisit()]);
    await atWall(page);
    closeSessionsOf(NOA);

    await comeBackToTheApp(page);

    await expect(button(page, LABELS.erase)).toBeVisible();
    await expect(page.getByText(BRISA)).toHaveCount(0);
    await typePin(page, PIN);
    await expectBar(page, 'Muro');
    await expectIds(page, ids);
    await page.goBack();
    await expectBar(page, 'Casa');
  });

  test('E08-REQ-02 (R307): with a PIN that is temporary now, it asks for a new one', async ({
    page,
  }) => {
    givePet(NOA, well(MUSGO));
    await enter(page);
    localSql(`UPDATE members SET pin_temporary = 1 WHERE display_name = '${NOA}'`);

    await wallTab(page).click();

    await expect(headingOne(page, LABELS.chooseNewPin)).toBeVisible();
    await expect(page.getByText(LABELS.actionFailed)).toHaveCount(0);
  });
});

/* ---------- Layout, keyboard and colours ---------- */

test.describe('layout (R295, R296, R314)', () => {
  const WIDE_MEMBER = 'MMMMMMMMMMMM';
  const [WIDE, WIDER] = ['WWWWWWWW 007', 'WWWWWWWW 008'];

  for (const [width, height] of SIZES) {
    test(`E08-REQ-16, E08-REQ-17: at ${width}×${height}: the bar, the segments, the longest names, the last entry and «Ver más»`, {
      tag: '@desktop',
    }, async ({ page }) => {
      await page.setViewportSize({ width, height });
      addMembers(OTHER_FAMILY.name, [WIDE_MEMBER], PIN);
      givePet(NOA, well(WIDER));
      givePet(WIDE_MEMBER, sick(WIDE));
      const theirs = { owner: WIDE_MEMBER, pet: WIDE } as const;
      const ids = giveFacts([
        { type: 'interaction.date', actor: NOA, other: WIDER, ...theirs },
        { type: 'interaction.help', actor: WIDE_MEMBER, owner: NOA, pet: WIDER },
        { type: 'egg.granted', actor: WIDE_MEMBER },
        { type: 'carogotchi.became_sick', ...theirs },
        ...Array.from(
          { length: 21 },
          (): FactSeed => ({ type: 'visit.made', actor: NOA, ...theirs }),
        ),
      ]);
      await enter(page);
      const casa = await boxOf(page.getByRole('main'));
      await openWall(page);

      await expectBar(page, 'Muro');
      const bar = [];
      for (const tab of [homeTab, backpackTab, clanTab, wallTab, carodexTab]) {
        bar.push(await boxOf(tab(page)));
        await expectUncut(tab(page));
      }
      const widths = bar.map((box) => box.width);
      expect(Math.max(...widths) - Math.min(...widths)).toBeLessThanOrEqual(1);
      // A third of the width each (R403 of story 8.3).
      const [left, middle, right] = [
        await boxOf(segment(page, 'family')),
        await boxOf(segment(page, 'clan')),
        await boxOf(rankingTab(page)),
      ];
      for (const other of [middle, right]) {
        expect(Math.abs(left.width - other.width)).toBeLessThanOrEqual(1);
        expect(other.y).toBe(left.y);
      }
      expect(Math.min(left.height, middle.height, right.height)).toBeGreaterThanOrEqual(48);
      expect(left.x + left.width).toBeLessThanOrEqual(middle.x + 5);
      expect(middle.x + middle.width).toBeLessThanOrEqual(right.x + 5);

      await choose(page, 'clan');
      await expectIds(page, ids.slice(0, 20));
      const frame = await boxOf(wallMain(page, 'clan'));
      expect(frame.width, 'one column, as wide as the other screens').toBe(casa.width);
      expect(frame.x).toBe(casa.x);
      await expectRoom(page);
      expect(await sidewaysScroll(page)).toBeLessThanOrEqual(0);
      for (const [place, sentence] of [
        LABELS.wallDate(WIDER, WIDE),
        LABELS.wallHelped(WIDE_MEMBER, WIDER, 'feed'),
        LABELS.wallEgg(WIDE_MEMBER),
        LABELS.wallSick(WIDE),
        LABELS.wallVisited(NOA, WIDE),
      ].entries()) {
        const one = entry(page, at(ids, place));
        await bringIntoView(one);
        await expectUncut(one.getByText(sentence, { exact: true }));
        const [card, face, drawing] = [
          await boxOf(one),
          await boxOf(whose(one)),
          await boxOf(sprite(one)),
        ];
        expect(card.x).toBeGreaterThanOrEqual(frame.x);
        expect(card.x + card.width).toBeLessThanOrEqual(frame.x + frame.width);
        expect(drawing.x + drawing.width).toBeLessThanOrEqual(card.x + card.width);
        expect(drawing.y + drawing.height).toBeLessThanOrEqual(card.y + card.height);
        // Beside the words only if they have 9rem: otherwise, under them (R301).
        const words = await boxOf(one.getByText(sentence, { exact: true }));
        const isBeside = drawing.y < words.y + words.height;
        if (isBeside) expect(drawing.x - (face.x + face.width)).toBeGreaterThanOrEqual(144);
      }

      await scrollDown(page);
      await expectInSight(seeMore(page));
      await expectApart(tabBar(page), [seeMore(page)]);
      expect((await boxOf(seeMore(page))).height).toBeGreaterThanOrEqual(48);
      if (height >= 560) {
        for (const { scope } of SEGMENTS) await expectInSight(segment(page, scope));
      }
      await bringIntoView(entry(page, at(ids, 19)));
      await expectInSight(entry(page, at(ids, 19)));
      await expectApart(tabBar(page), [entry(page, at(ids, 19))]);

      await seeMore(page).click();
      await expectIds(page, ids);
      await wallReady(page);
      await scrollDown(page);
      const last = entry(page, at(ids, 24));
      await expectInSight(last);
      await expectApart(tabBar(page), [last]);
      await expectRoom(page);
    });
  }
});

test.describe('keyboard (R296, R312, R313)', () => {
  test('E08-REQ-16, E08-REQ-22, E08-REQ-23: the whole journey', { tag: '@desktop' }, async ({
    page,
  }) => {
    givePet(NOA, well(MUSGO));
    givePet(IRIS, sick(BRISA));
    const ids = giveFacts([
      toBrisaVisit(),
      { type: 'visit.made', actor: IRIS, owner: NOA, pet: MUSGO },
      { type: 'carogotchi.became_sick', owner: IRIS, pet: BRISA },
      ...Array.from(
        { length: 17 },
        (): FactSeed => ({ type: 'visit.made', actor: IRIS, owner: NOA, pet: MUSGO }),
      ),
      ...visitsTo(BRISA, 3),
    ]);
    const [first, , sickness] = ids as [string, string, string];
    await enter(page);
    await tabTo(page, wallTab(page));
    await readingWall(page, () => page.keyboard.press('Enter'));
    await expect(wallMain(page)).toBeFocused();

    await page.keyboard.press('Tab');
    await expect(meButton(page)).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(segment(page, 'family')).toBeFocused();
    await expect(segment(page, 'family'), 'its ring is seen').toHaveCSS('outline-style', 'solid');
    // They go round the three (R403 of story 8.3).
    for (const [key, chosen] of [
      ['ArrowRight', 'clan'],
      ['ArrowRight', 'ranking'],
      ['ArrowRight', 'family'],
      ['ArrowLeft', 'ranking'],
      ['ArrowLeft', 'clan'],
      ['ArrowLeft', 'family'],
      ['End', 'ranking'],
      ['End', 'ranking'],
      ['Home', 'family'],
      ['Home', 'family'],
      ['ArrowRight', 'clan'],
    ] as const) {
      await page.keyboard.press(key);
      const tab = chosen === 'ranking' ? rankingTab(page) : segment(page, chosen);
      await expect(tab, key).toBeFocused();
      await (chosen === 'ranking' ? expectRanking(page) : expectSegment(page, chosen));
    }
    await expectIds(page, ids.slice(0, 20));

    // One stop for the segments, only the entries with a button, «Ver más» and the bar.
    for (const next of [
      entryButton(page, first),
      entryButton(page, sickness),
      seeMore(page),
      homeTab(page),
      backpackTab(page),
      clanTab(page),
      wallTab(page),
      carodexTab(page),
    ]) {
      await page.keyboard.press('Tab');
      await expect(next).toBeFocused();
      await expect(next, 'its ring is seen').toHaveCSS('outline-style', 'solid');
    }

    await entryButton(page, sickness).focus();
    const answer = pageTaken(page);
    await page.keyboard.press('Enter');
    await answer;
    await expect(visitMain(page, BRISA)).toBeVisible();
    await expect(back(page)).toBeFocused();
    await expect(helpOf(page, 'feed')).toBeVisible();
    await readingWall(page, () => page.keyboard.press('Space'));
    await expectSegment(page, 'clan');
    await expect(entryButton(page, sickness)).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(entry(page, first).getByRole('button')).toBeFocused();

    // The visit has added one over the twenty.
    await expect(entries(page)).toHaveCount(21);
    await tabTo(page, seeMore(page));
    await page.keyboard.press('Space');
    await expect(entries(page)).toHaveCount(24);
    const added = entries(page).nth(21);
    await expect(added.getByRole('button').or(added).and(page.locator(':focus'))).toHaveCount(1);
  });
});

test.describe('forced colours (R315)', () => {
  for (const [what, media, isText] of [
    ['forced, on a light system', { forcedColors: 'active', colorScheme: 'light' }, false],
    ['forced, on a dark system', { forcedColors: 'active', colorScheme: 'dark' }, true],
  ] as const) {
    test(`E08-REQ-21: colours ${what}: the segment, the edge of each entry, «Visitar» and the icons are told apart`, {
      tag: '@desktop',
    }, async ({ page }) => {
      const ids = giveEverything();
      await atWall(page);
      await expectIds(page, ids);
      const wall = TOLD.map(({ icon }, place) => ({ icon, id: at(ids, place) })).filter(
        ({ icon }, place, all) =>
          icon.startsWith('wall-') && all.findIndex((one) => one.icon === icon) === place,
      );
      expect(wall, 'control').toHaveLength(5);
      const insideOf = new Map<string, string[]>();
      for (const { icon, id } of wall) {
        const drawing = wallIconDrawing(entry(page, id));
        insideOf.set(icon, (await coloursIn(drawing, wallDrawing(icon))).inside);
      }

      await page.emulateMedia(media);

      expect(await linesLeft(segment(page, 'clan'))).not.toBe(
        await linesLeft(segment(page, 'family')),
      );
      expect(await linesLeft(wallTab(page))).not.toBe(await linesLeft(homeTab(page)));
      const hasLine = (target: Locator) =>
        target.evaluate((element) =>
          [element, ...element.querySelectorAll('*:not(svg, svg *)')].some((part) => {
            const { borderTopStyle, borderTopWidth } = getComputedStyle(part);
            return borderTopStyle !== 'none' && Number.parseFloat(borderTopWidth) > 0;
          }),
        );
      for (const id of ids) expect(await hasLine(entry(page, id)), id).toBe(true);
      const visitIt = entry(
        page,
        at(
          ids,
          TOLD.findIndex(({ icon }) => icon === 'wall-sick'),
        ),
      ).getByText(LABELS.visitSomebody, { exact: true });
      await expect(visitIt).toBeVisible();
      const hasEdge = await visitIt.evaluate((element) => {
        for (
          let one: Element | null = element;
          one && !one.matches('li');
          one = one.parentElement
        ) {
          const { borderTopStyle, borderTopWidth, width } = getComputedStyle(one);
          // Of the button, and not of the whole entry.
          const isIts = Number.parseFloat(width) < 0.95 * (one.closest('li')?.clientWidth ?? 0);
          if (isIts && borderTopStyle !== 'none' && Number.parseFloat(borderTopWidth) > 0)
            return true;
        }
        return false;
      });
      expect(hasEdge, '«Visitar» has an edge of its own').toBe(true);
      const text = await entry(page, at(ids, 0))
        .getByText(at(TOLD, 0).sentence, { exact: true })
        .evaluate((element) => getComputedStyle(element).color);
      for (const { icon, id } of wall) {
        const found = await coloursIn(wallIconDrawing(entry(page, id)), wallDrawing(icon));
        expect(found.line, icon).toEqual([isText ? text : 'rgb(43, 34, 51)']);
        expect(found.inside, `inside ${icon}`).toEqual(insideOf.get(icon));
      }
      // What is drawn with ink inside stays as it is, also in the faces of the Emotes (R259).
      let withInk = 0;
      for (const [place, { icon }] of TOLD.entries()) {
        if (!/^(wall|emote)-/.test(icon)) continue;
        const { ink } = await coloursIn(
          wallIconDrawing(entry(page, at(ids, place))),
          wallDrawing(icon),
        );
        if (!ink.length) continue;
        withInk += 1;
        expect(ink, `the ink inside ${icon}`).toEqual(['rgb(43, 34, 51)']);
      }
      expect(withInk, 'control').toBeGreaterThan(5);
      // All the kinds of icon are different drawings, whatever their colours are.
      const drawings = new Map<string, string>();
      for (const [place, { icon }] of TOLD.entries()) {
        const drawing = wallIconDrawing(entry(page, at(ids, place)));
        const shape = await drawing.evaluate((svg) =>
          [...svg.querySelectorAll('rect')]
            .map((pixel) => `${pixel.outerHTML} ${getComputedStyle(pixel).fill}`)
            .join('|'),
        );
        drawings.set(icon, shape);
      }
      expect(new Set(drawings.values()).size).toBe(drawings.size);
    });
  }
});

test('E08-REQ-22 (R305): the id of the visited one is that of the entry, and not that of the one that had the date', async ({
  page,
}) => {
  givePet(NOA, well(MUSGO));
  givePet(GIL, well(ZARZA));
  givePet(IRIS, well(BRISA));
  // Gil had it with Zarza, which Noa could visit too.
  const [id] = giveFacts([
    { type: 'interaction.date', actor: GIL, owner: IRIS, pet: BRISA, other: ZARZA },
  ]);
  await atWall(page);
  const { visits } = requestsOf(page);

  await visitFrom(page, id as string);

  expect(visits().map(({ path }) => path)).toEqual([`/api/carogotchis/${petIdNamed(BRISA)}/visit`]);
});

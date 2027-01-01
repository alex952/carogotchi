/**
 * Story 9.1: the game is installed from the browser, and, of story 9.2, what the installed game paints:
 * R520 and R521 of `CONTRACTS-9.2.md`. Rules R436 to R481 and the list of tests are in
 * `apps/api/test/CONTRACTS-9.1.md`; what stands for the browser and the steps, in `support/install.ts`;
 * texts in `support/labels.ts`. The pure functions are in `apps/api/test/node/install/`.
 */
import {
  announced,
  CARE,
  closeNewSpecies,
  hatchAs,
  hold,
  LIST,
  openNaming,
  retry,
  said,
} from '../support/adoption';
import {
  backpackTab,
  carodexTab,
  clanTab,
  drawingOf,
  expectBar,
  expectThreeSeconds,
  homeTab,
  listenFor,
  stopTheClock,
  tabBar,
  untilSaid,
  wallTab,
  watchFor,
} from '../support/backpack';
import { careKey, listenToAnnouncements, tokenColour } from '../support/care';
import { type Credentials, freshClanAdmin } from '../support/clan';
import { useOwnAddress } from '../support/client';
import {
  allPetsButton,
  closeAllPets,
  drawnInDesign,
  movingIn,
  openAllPets,
  saidOutside,
  thumbnail,
  touch,
  touchesInVain,
} from '../support/collection';
import {
  addFamily,
  addMembers,
  forgetFacts,
  giveFacts,
  givePet,
  givePets,
  giveStreak,
  MINUTES_TO_GROW,
  makeFamilyAdmin,
  markAsSeen,
  removeFamily,
  SPECIES,
} from '../support/database';
import { later, prize, prizeReady } from '../support/eggs';
import {
  backButton,
  button,
  chooseTwice,
  codeField,
  FIRST_VISIT,
  home,
  profile,
  reachPinPad,
  signOut,
  tabTo,
  typePin,
  watchConsole,
} from '../support/entry';
import { expectOfflineBand } from '../support/entry-notices';
import {
  expectFitsInside,
  expectUncut,
  expectWholeWords,
  headingOne,
  meButton,
  nameField,
  openMe,
  scrollDown,
  scrollTop,
  sidewaysScroll,
} from '../support/families';
import { growButton, grownHeading, okayButton } from '../support/growth-names';
import {
  asInstalled,
  asIos,
  asMacSafari,
  asWithoutStorage,
  CARD_SEEN,
  cardInView,
  EARLIER_DAY,
  expectNoRow,
  installCard,
  installKept,
  installKey,
  installSheet,
  installWords,
  notNowKey,
  OPEN_DAYS,
  offerInstall,
  openedOn,
  scrollToCard,
  seeHowKey,
  stepRows,
  stepsKey,
  stepWords,
  tellInstalled,
  todayOf,
  touchReady,
  understoodKey,
  withNotch,
} from '../support/install';
import { LABELS } from '../support/labels';
import { builtOutput } from '../support/local-server';
import { comeBackToTheApp, expectInSight, RATE_LIMITED } from '../support/pin-session';
import { familiesWith, openRanking, serveRanking } from '../support/ranking';
import { expectRoom, holdOne, placesOfControls } from '../support/scene-states';
import {
  boxOf,
  enter,
  FAMILY,
  fingerOn,
  GIL,
  HOLD_MS,
  IRIS,
  linesOfText,
  NOA,
  OTHER_FAMILY,
  PIN,
  requestsOf,
  SIZES,
  well,
} from '../support/social';
import { expect, type Locator, type Page, test } from '../support/test';
import {
  closeSessionsOf,
  expectFocusKept,
  expectNothingBehind,
  stopped,
  untilThere,
} from '../support/use-items';
import { segments } from '../support/wall';
import {
  atPin,
  backAway,
  comeIn,
  expectCasa,
  goThrough,
  okayAway,
  summary,
} from '../support/while-away';

test.skip(!!process.env.E2E_BASE_URL, 'needs the local operator secret and a local database');
test.beforeEach(({ context, baseURL }) => useOwnAddress(context, baseURL as string));

const [BROTE, MUSGO, BRISA] = ['Brote', 'Musgo', 'Brisa'];
/** As high as the whole of Casa: the card is in the view as soon as it comes. */
const TALL = { width: 360, height: 1600 };
const PHONE = { width: 360, height: 740 };
const A_DAY = 86_400_000;

let clanAdmin: Credentials;

test.beforeEach(async ({ request, baseURL }) => {
  // Starts the Clan on an empty database.
  clanAdmin = await freshClanAdmin(request, baseURL as string);
  addFamily(FAMILY.name, FAMILY.code);
  addMembers(FAMILY.name, [NOA, GIL], PIN);
  forgetFacts();
  givePets(NOA, [well(BROTE), well(MUSGO)]);
});
test.afterEach(() => {
  for (const { name } of [FAMILY, OTHER_FAMILY]) removeFamily(name);
});

/* ---------- Steps ---------- */

const signOutKey = (page: Page) => button(page, LABELS.signOut);
const lessMotion = (page: Page) =>
  page
    .getByRole('switch', { name: LABELS.lessMotion })
    .or(page.getByRole('checkbox', { name: LABELS.lessMotion }));
const onMe = (page: Page) => headingOne(page, LABELS.me);

async function atMe(page: Page, name = NOA) {
  await enter(page, name);
  await openMe(page);
}

async function enterAsClanAdmin(page: Page) {
  await reachPinPad(page, clanAdmin);
  await typePin(page, clanAdmin.temporaryPin);
  await chooseTwice(page, PIN);
  await expect(home(page)).toBeVisible();
}

/** Casa of Noa on an iPhone, on the second day: with the card. */
async function atCard(page: Page) {
  await asIos(page);
  await openedOn(page);
  await enter(page);
  await expect(installCard(page)).toBeVisible();
}

/** The same one where the browser offers to install. Gives the offer. */
async function atCardWithOffer(page: Page) {
  await openedOn(page);
  await enter(page);
  const offer = await offerInstall(page);
  await expect(installCard(page)).toBeVisible();
  return offer;
}

async function openSteps(page: Page) {
  await stepsKey(page).click();
  await expect(installSheet(page)).toBeVisible();
}

/** With the clock of the page stopped, moves it a little until that is no longer there. */
const untilGone = (page: Page, target: Locator) =>
  expect
    .poll(
      async () => {
        await page.clock.runFor(20);
        return target.count();
      },
      { intervals: [20] },
    )
    .toBe(0);

const expectSeen = (page: Page, value: string | null) =>
  expect.poll(async () => (await installKept(page)).cardSeen).toBe(value);

/** Long enough for what must not come to have come. */
const wait = (page: Page) => page.waitForTimeout(300);

/** An offer that `offerInstall` does not stand for. What `prompt()` gives is not what the person says. */
async function oddOffer(
  page: Page,
  kind: 'its answer fails' | 'prompt says accepted at once' | 'prompt never ends',
) {
  await page.evaluate((which) => {
    const scope = window as Window & { oddAnswer?: () => void };
    const userChoice =
      which === 'its answer fails'
        ? Promise.reject(new DOMException('invented', 'AbortError'))
        : new Promise((resolve) => {
            scope.oddAnswer = () => resolve({ outcome: 'dismissed', platform: '' });
          });
    userChoice.catch(() => {});
    const event = new Event('beforeinstallprompt', { cancelable: true });
    const prompt = () =>
      which === 'prompt never ends'
        ? new Promise(() => {})
        : Promise.resolve({ outcome: 'accepted', platform: 'web' });
    Object.assign(event, { platforms: ['web'], prompt, userChoice });
    window.dispatchEvent(event);
  }, kind);
  return {
    dismiss: () => page.evaluate(() => (window as { oddAnswer?: () => void }).oddAnswer?.()),
  };
}

/** The names of the last controls of the page, in the order of the document. */
const lastControls = (page: Page, count: number) =>
  page.evaluate(
    (wanted) =>
      [...document.querySelectorAll('button, input, a')]
        .filter((one) => one.checkVisibility())
        .slice(-wanted)
        .map((one) => one.getAttribute('aria-label') ?? one.textContent?.trim()),
    count,
  );

/** `later` comes after `earlier` in the document. */
const comesAfter = async (earlier: Locator, one: Locator) => {
  const other = await one.elementHandle();
  return earlier.evaluate(
    (first, second) =>
      !!second && !!(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING),
    other,
  );
};

/** Where it is on the page, however much that is scrolled. */
const topOf = async (page: Page, target: Locator) =>
  Math.round((await boxOf(target)).y + (await scrollTop(page)));

const isInLiveRegion = (target: Locator) =>
  target.evaluate((element) => !!element.closest('[aria-live], [role="status"], [role="alert"]'));

const expectColour = async (page: Page, control: Locator, token: 'sun' | 'cream') =>
  expect(control).toHaveCSS('background-color', await tokenColour(page, token));
/** DESIGN.md: `button-primary` is `sun` and `button-secondary`, `cream`. */
const expectPrimary = (page: Page, control: Locator) => expectColour(page, control, 'sun');
const expectSecondary = (page: Page, control: Locator) => expectColour(page, control, 'cream');

/* ---------- As it is served ---------- */

test('E09-REQ-01, E09-REQ-08, E09-REQ-19 (R436, R437, R441): the manifest and the icons, with their types, fields and headers', async ({
  page,
  request,
}) => {
  test.skip(!builtOutput, 'only the built output applies `_headers`');
  const home = await page.goto('/');
  const policy = home?.headers()['content-security-policy'];
  expect(policy, 'control').toContain("default-src 'self'");
  expect(policy).not.toContain('manifest-src');
  const expectKept = (headers: Record<string, string>) => {
    expect(headers['content-security-policy']).toBe(policy);
    expect(headers['x-content-type-options']).toBe('nosniff');
    expect(headers['referrer-policy']).toBe('same-origin');
  };

  const address = await page.locator('link[rel="manifest"]').getAttribute('href');
  expect(address).toBe('/manifest.webmanifest');
  const manifest = await request.get('/manifest.webmanifest');
  expect(manifest.status()).toBe(200);
  expect(manifest.headers()['content-type']).toMatch(/^application\/manifest\+json\b/);
  expect(manifest.headers()['cache-control']).toBe('no-cache');
  expectKept(manifest.headers());
  const body = await manifest.json();
  expect(body).toMatchObject({
    name: 'Caromagotchi',
    short_name: 'Caromagotchi',
    start_url: '/',
    display: 'standalone',
  });
  expect(body.icons).toHaveLength(3);

  const ofIos = await page.locator('link[rel="apple-touch-icon"]').getAttribute('href');
  const icons = [
    ...(body.icons as { src: string; sizes: string }[]).map(({ src, sizes }) => [src, sizes]),
    [ofIos, '180x180'],
  ] as const;
  for (const [src, sizes] of icons) {
    const icon = await request.get(src as string);
    expect(icon.headers()['content-type'], src as string).toBe('image/png');
    expect(icon.headers()['cache-control']).toBe('public, max-age=86400');
    expectKept(icon.headers());
    // A path that does not exist answers 200 too: the bytes say that it is the PNG.
    const bytes = await icon.body();
    expect(bytes.subarray(0, 8).toString('hex'), src as string).toBe('89504e470d0a1a0a');
    expect(`${bytes.readUInt32BE(16)}x${bytes.readUInt32BE(20)}`).toBe(sizes);
  }
});

/* ---------- The row of «Yo» ---------- */

test.describe('the row of «Yo» (R444 to R446, R450)', () => {
  test('E09-REQ-10, E09-REQ-15 (R444, R450, R470): where nothing is offered there is no row and no card, also on the second day', async ({
    page,
  }) => {
    await openedOn(page);
    await enter(page);
    await expectSeen(page, null);
    expect((await installKept(page)).openDays, 'control: two days').toContain(await todayOf(page));
    await expect(installCard(page)).toHaveCount(0);

    await openMe(page);

    await expectNoRow(page);
    expect(await lastControls(page, 1)).toEqual([LABELS.signOut]);
  });

  test('E09-REQ-10, E09-REQ-11 (R446, R450): an offer brings the words and «Instalar» right before «Salir», in silence; a reload forgets it', async ({
    page,
  }) => {
    await atMe(page);
    const before = await topOf(page, signOutKey(page));
    await nameField(page).focus();
    const heard = await listenToAnnouncements(page);

    const offer = await offerInstall(page);

    expect(offer.prevented, 'the browser shows nothing of its own').toBe(true);
    await expect(installWords(page)).toHaveCount(1);
    await expect(installWords(page)).toBeVisible();
    await expect(installKey(page)).toBeVisible();
    await expect(installKey(page)).toHaveAccessibleDescription(LABELS.onHomeScreen);
    await expect(installKey(page)).toHaveAttribute('aria-describedby', /./);
    await expect(stepsKey(page), 'the words are no button here').toHaveCount(0);
    await expectSecondary(page, installKey(page));
    expect(await lastControls(page, 2)).toEqual([LABELS.install, LABELS.signOut]);
    expect(await comesAfter(lessMotion(page), installWords(page))).toBe(true);
    expect(await comesAfter(installWords(page), signOutKey(page))).toBe(true);
    await expect(nameField(page), 'it does not take the focus').toBeFocused();
    await wait(page);
    expect(await heard()).toBe('');
    expect(await isInLiveRegion(installWords(page))).toBe(false);
    expect(await topOf(page, signOutKey(page)), 'control: it takes room').toBeGreaterThan(before);
    expect(await offer.prompts(), 'nobody has touched it').toBe(0);

    await page.reload();
    await openMe(page);
    await expectNoRow(page);
    expect(await topOf(page, signOutKey(page)), 'without a gap').toBe(before);
  });

  test('E09-REQ-11 (R445, R446): an offer that comes before anybody has a session is kept', async ({
    page,
  }) => {
    markAsSeen(NOA);
    await page.goto('/');
    await expect(codeField(page)).toBeVisible();
    const offer = await offerInstall(page);
    expect(offer.prevented).toBe(true);
    await codeField(page).fill(FAMILY.code);
    await button(page, LABELS.enter).click();
    await profile(page, NOA).click();
    await typePin(page, PIN);
    await expect(home(page)).toBeVisible();

    await openMe(page);
    await installKey(page).click();

    await expect.poll(offer.prompts).toBe(1);
  });

  test('E09-REQ-11 (R446): of several offers, only the last one counts', async ({ page }) => {
    await atMe(page);
    const first = await offerInstall(page);
    const last = await offerInstall(page);
    expect([first.prevented, last.prevented]).toEqual([true, true]);
    await expect(installWords(page)).toHaveCount(1);

    await installKey(page).click();

    await expect.poll(last.prompts).toBe(1);
    expect(await first.prompts()).toBe(0);
  });

  test('E09-REQ-13 (R444, R445, R450): on an iPhone it is one button as wide as the page, whatever the browser calls itself and however wide the window is', async ({
    page,
  }) => {
    await asIos(page);
    await atMe(page);

    for (const viewport of [PHONE, { width: 1280, height: 800 }]) {
      await page.setViewportSize(viewport);
      await expect(stepsKey(page)).toBeVisible();
      await expect(installWords(page)).toHaveCount(1);
      await expect(installKey(page)).toHaveCount(0);
      await expectSecondary(page, stepsKey(page));
      expect(await lastControls(page, 2)).toEqual([LABELS.onHomeScreen, LABELS.signOut]);
    }
    await page.setViewportSize(PHONE);
    // The margins of the page are of 12 px.
    expect((await boxOf(stepsKey(page))).width).toBeGreaterThanOrEqual(PHONE.width - 2 * 16);
  });

  test('E09-REQ-15 (R445): a phone that has `standalone` but can offer to install is no iPhone', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'standalone', { value: false, configurable: true });
      Object.defineProperty(navigator, 'maxTouchPoints', { value: 5, configurable: true });
    });
    await openedOn(page);
    await enter(page);
    expect(await page.evaluate(() => 'onbeforeinstallprompt' in window), 'control').toBe(true);
    await expect(installCard(page)).toHaveCount(0);
    await openMe(page);
    await expectNoRow(page);
  });

  test('E09-REQ-15 (R445): the name of an iPhone alone makes no iPhone', async ({ page }) => {
    const devtools = await page.context().newCDPSession(page);
    await devtools.send('Emulation.setUserAgentOverride', {
      userAgent:
        'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 ' +
        '(KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
    });
    await openedOn(page);
    await enter(page);
    expect(await page.evaluate(() => navigator.userAgent), 'control').toContain('iPhone');
    await expect(installCard(page)).toHaveCount(0);
    await openMe(page);
    await expectNoRow(page);
  });

  for (const [where, arrange] of [
    ['Safari on a Mac', asMacSafari],
    [
      'the game opened from its icon on an iPhone',
      (page: Page) => asIos(page, { installed: true }),
    ],
    ['the game opened from its icon on Android or a computer', asInstalled],
  ] as const) {
    test(`E09-REQ-10, E09-REQ-15 (R444, R445): in ${where} there is neither row nor card`, async ({
      page,
    }) => {
      await arrange(page);
      await openedOn(page);
      await enter(page);
      // Even if the browser offers it.
      if (arrange === asInstalled) await offerInstall(page);
      await wait(page);
      await expect(installCard(page)).toHaveCount(0);

      await openMe(page);
      await expectNoRow(page);
    });
  }

  test('E09-REQ-10, E09-REQ-13 (R450): it is for every role', async ({
    page,
    browser,
    baseURL,
  }) => {
    makeFamilyAdmin(GIL);
    await asIos(page);
    await atMe(page, GIL);
    await expect(button(page, LABELS.myFamily), 'control').toBeVisible();
    await expect(stepsKey(page)).toBeVisible();

    const context = await browser.newContext({ baseURL });
    await useOwnAddress(context, baseURL as string);
    const other = await context.newPage();
    await asIos(other);
    await enterAsClanAdmin(other);
    await openMe(other);
    await expect(button(other, LABELS.administerClan), 'control').toBeVisible();
    await expect(stepsKey(other)).toBeVisible();
    await context.close();
  });

  test('E09-REQ-10, E09-REQ-13 (R450): it works without connection, and is disabled only while «Yo» waits for the server', async ({
    page,
  }) => {
    await asIos(page);
    await atMe(page);
    const release = await hold(page, '/api/me/profile');
    await nameField(page).fill('Noa 25 B');
    await button(page, LABELS.save).click();
    await expect(stepsKey(page)).toBeDisabled();
    release();
    await expect(said(page, LABELS.saved)).toBeVisible();
    await expect(stepsKey(page)).toBeEnabled();

    await page.context().setOffline(true);
    await expectOfflineBand(page);
    await expect(stepsKey(page)).toBeEnabled();
    await openSteps(page);
    await understoodKey(page).click();
    await page.context().setOffline(false);
  });
});

/* ---------- «Instalar» ---------- */

test.describe('«Instalar» (R447 to R449, R451, R452)', () => {
  /** What nobody is told unless it happens. */
  const WORDS = [LABELS.installed, LABELS.actionFailed];

  test('E09-REQ-11, E09-REQ-12 (R447, R448, R451): sunken and once until the answer; accepted, the row goes and nothing is said; installed is for good', async ({
    page,
  }) => {
    await atMe(page);
    const offer = await offerInstall(page);
    const ever = await watchFor(page, WORDS);
    await expect(installKey(page)).not.toHaveAttribute('aria-disabled', 'true');
    await installKey(page).focus();
    await page.keyboard.press('Enter');

    await expect(installKey(page)).toHaveAttribute('aria-disabled', 'true');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Space');
    await touch(installKey(page));
    await wait(page);
    expect(await offer.prompts()).toBe(1);
    await expect(installKey(page)).toBeFocused();
    await expect(installWords(page)).toBeVisible();

    await offer.answer('accepted');
    await expectNoRow(page);
    const other = await offerInstall(page);
    await wait(page);
    await expectNoRow(page);
    expect(await ever(), 'who has no `appinstalled` is told nothing').toEqual([]);
    expect(await other.prompts()).toBe(0);

    // A reload looks again.
    await page.reload();
    await openMe(page);
    await offerInstall(page);
    await expect(installKey(page)).toBeVisible();
  });

  test('E09-REQ-11, E09-REQ-15 (R444, R446, R447): closed without installing, the row goes in silence until another offer', async ({
    page,
  }) => {
    await atMe(page);
    const first = await offerInstall(page);
    const ever = await watchFor(page, WORDS);
    await installKey(page).click();
    await expect.poll(first.prompts).toBe(1);

    await first.answer('dismissed');

    await expectNoRow(page);
    await wait(page);
    expect(await ever()).toEqual([]);
    const second = await offerInstall(page);
    await expect(installKey(page)).toBeVisible();
    await expect(installKey(page)).not.toHaveAttribute('aria-disabled', 'true');
    await touchReady(page);
    await installKey(page).click();
    await expect.poll(second.prompts).toBe(1);
    expect(await first.prompts()).toBe(1);
  });

  test('E09-REQ-11 (R447, R479): an offer that comes with the dialog open takes its place', async ({
    page,
  }) => {
    await atMe(page);
    const first = await offerInstall(page);
    await installKey(page).click();
    await expect.poll(first.prompts).toBe(1);
    await expect(installKey(page)).toHaveAttribute('aria-disabled', 'true');

    const second = await offerInstall(page);
    await expect(installKey(page)).not.toHaveAttribute('aria-disabled', 'true');
    await installKey(page).click();
    await expect.poll(second.prompts).toBe(1);

    // A late answer of the one before says nothing of this one.
    await first.answer('dismissed');
    await wait(page);
    await expect(installKey(page)).toHaveAttribute('aria-disabled', 'true');
    await second.answer('dismissed');
    await expectNoRow(page);

    // Unless it is that the game is installed.
    await touchReady(page);
    const third = await offerInstall(page);
    await installKey(page).click();
    await expect.poll(third.prompts).toBe(1);
    await offerInstall(page);
    await third.answer('accepted');
    await expectNoRow(page);
  });

  test('E09-REQ-11 (R447, R479): the answer counts also if `prompt()` never ends', async ({
    page,
  }) => {
    await atMe(page);
    const offer = await oddOffer(page, 'prompt never ends');
    await installKey(page).click();
    await expect(installKey(page)).toHaveAttribute('aria-disabled', 'true');

    await offer.dismiss();

    await expectNoRow(page);
    await touchReady(page);
    const next = await offerInstall(page);
    await installKey(page).click();
    await expect.poll(next.prompts).toBe(1);
  });

  for (const how of ['its dialog does not open', 'its answer fails'] as const) {
    test(`E09-REQ-11 (R447, R449): when ${how}: «No ha podido ser», without «Reintentar», and the row goes`, async ({
      page,
    }) => {
      const watch = watchConsole(page);
      watch.expect401(...FIRST_VISIT);
      await atMe(page);
      if (how === 'its answer fails') await oddOffer(page, how);
      else await offerInstall(page, { fails: true });

      await installKey(page).click();

      await expect(said(page, LABELS.actionFailed)).toBeVisible();
      await expect(announced(page, LABELS.actionFailed)).toBeAttached();
      expect(await comesAfter(signOutKey(page), said(page, LABELS.actionFailed))).toBe(true);
      await expectInSight(said(page, LABELS.actionFailed));
      await expectNoRow(page);
      await expect(retry(page)).toHaveCount(0);
      await offerInstall(page);
      await expect(installKey(page)).toBeVisible();
      expect(watch.errors).toEqual([]);
    });
  }

  test('E09-REQ-11 (R447, R474): «No ha podido ser» lasts 3 s in «Yo», and in Casa until the next message', async ({
    page,
  }) => {
    await page.clock.install();
    await openedOn(page);
    await atMe(page);
    await offerInstall(page, { fails: true });
    await stopTheClock(page);
    await installKey(page).click();
    await untilSaid(page, LABELS.actionFailed);
    const inMe = await listenFor(page, 7000, [LABELS.actionFailed]);
    expect(inMe).toHaveLength(1);
    inMe.forEach(expectThreeSeconds);

    await backButton(page).click();
    await untilThere(page, home(page));
    await offerInstall(page, { fails: true });
    await untilThere(page, seeHowKey(page));
    await seeHowKey(page).click();
    await untilSaid(page, LABELS.actionFailed);
    const inCasa = await listenFor(page, 7000, [LABELS.actionFailed]);
    expect(inCasa).toEqual([{ text: LABELS.actionFailed, ms: 7000 }]);
    await careKey(page, 'clean').click();
    await untilGone(page, said(page, LABELS.actionFailed));
  });

  test('E09-REQ-11 (R447): the answer is that of `userChoice`, and not what `prompt()` gives', async ({
    page,
  }) => {
    await atMe(page);
    const offer = await oddOffer(page, 'prompt says accepted at once');
    await installKey(page).click();
    await wait(page);
    await expect(installKey(page), 'nobody has answered').toHaveAttribute('aria-disabled', 'true');

    await offer.dismiss();
    await expectNoRow(page);
    // If it had been taken for installed, another offer would change nothing.
    await offerInstall(page);
    await expect(installKey(page)).toBeVisible();
  });

  test('E09-REQ-12 (R449): in «Yo», only `appinstalled` says «¡Listo!», once, for 3 s, after «Salir» and in view, and nothing moves', async ({
    page,
  }) => {
    await page.clock.install();
    await page.setViewportSize({ width: 320, height: 480 });
    await atMe(page);
    const offer = await offerInstall(page);
    await installKey(page).click();
    await expect.poll(offer.prompts).toBe(1);
    await offer.answer('accepted');
    await expectNoRow(page);
    const place = await topOf(page, signOutKey(page));
    await stopTheClock(page);

    await tellInstalled(page);
    await untilSaid(page, LABELS.installed);

    const words = said(page, LABELS.installed);
    await expect(announced(page, LABELS.installed)).toBeAttached();
    await expect(announced(page, LABELS.installed)).toContainText('✓');
    expect(await comesAfter(signOutKey(page), words), 'the last thing of the page').toBe(true);
    expect((await boxOf(words)).y).toBeGreaterThan((await boxOf(signOutKey(page))).y);
    await expectInSight(words);
    expect(await topOf(page, signOutKey(page))).toBe(place);
    const told = await listenFor(page, 7000, [LABELS.installed]);
    expect(told.map(({ text }) => text)).toEqual([LABELS.installed]);
    told.forEach(expectThreeSeconds);
    expect(await topOf(page, signOutKey(page)), 'as it goes').toBe(place);
  });

  test('E09-REQ-12 (R449, R480): as «¡Listo!» scrolls the page, a touch does not land on «Salir»; the keyboard never waits', async ({
    page,
  }) => {
    await page.clock.install();
    await page.setViewportSize({ width: 320, height: 480 });
    await atMe(page);
    const offer = await offerInstall(page);
    await installKey(page).click();
    await expect.poll(offer.prompts).toBe(1);
    await offer.answer('accepted');
    await expectNoRow(page);
    // What the row held as it went is over, and the notice is out of view.
    await page.clock.runFor(1000);
    await page.evaluate(() => window.scrollTo(0, 0));
    await stopTheClock(page);

    await tellInstalled(page);
    await untilSaid(page, LABELS.installed);
    await expectInSight(said(page, LABELS.installed));
    expect(await scrollTop(page), 'control: the page has moved').toBeGreaterThan(0);
    await page.mouse.click(...(await fingerOn(signOutKey(page))));
    await page.clock.runFor(50);

    await expect(onMe(page)).toBeVisible();
    await expect(signOutKey(page)).not.toHaveAttribute('aria-disabled', 'true');
    await signOutKey(page).focus();
    await page.keyboard.press('Enter');
    await untilThere(page, profile(page, NOA));
  });

  test('E09-REQ-12 (R448, R449): installed from the menu of the browser, the row goes and «Yo» says it', async ({
    page,
  }) => {
    await atMe(page);
    await offerInstall(page);
    await expect(installKey(page)).toBeVisible();

    await tellInstalled(page);

    await expect(said(page, LABELS.installed)).toBeVisible();
    await expectNoRow(page);
    await offerInstall(page);
    await wait(page);
    await expectNoRow(page);
  });

  test('E09-REQ-12 (R449): with something over Casa, «¡Listo!» waits until it closes; then it lasts 3 s', async ({
    page,
  }) => {
    await page.clock.install();
    await enter(page);
    await openAllPets(page);
    await stopTheClock(page);
    await tellInstalled(page);
    expect(await listenFor(page, 1000, [LABELS.installed])).toEqual([]);
    expect(await saidOutside(page, LABELS.installed)).toBe(0);

    await page.keyboard.press('Escape');

    await untilSaid(page, LABELS.installed);
    await expect(announced(page, LABELS.installed)).toBeAttached();
    const told = await listenFor(page, 7000, [LABELS.installed]);
    expect(told).toHaveLength(1);
    told.forEach(expectThreeSeconds);
  });

  test('E09-REQ-12 (R449): on any other screen nothing is said, neither then nor on coming back', async ({
    page,
  }) => {
    await enter(page);
    await backpackTab(page).click();
    await expectBar(page, 'Mochila');
    const ever = await watchFor(page, WORDS);

    await tellInstalled(page);
    await wait(page);
    await homeTab(page).click();
    await expectBar(page, 'Casa');
    await wait(page);
    await openMe(page);
    await wait(page);

    expect(await ever()).toEqual([]);
  });

  for (const [who, before] of [
    ['the clan admin', (page: Page) => button(page, LABELS.administerClan)],
    ['a family admin', (page: Page) => button(page, LABELS.myFamily)],
    ['anybody else', lessMotion],
  ] as const) {
    test(`E09-REQ-11 (R452): for ${who}, the focus goes to the control before the row, without scrolling`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 320, height: 480 });
      if (who === 'a family admin') makeFamilyAdmin(GIL);
      if (who === 'the clan admin') await enterAsClanAdmin(page);
      else await enter(page, who === 'a family admin' ? GIL : NOA);
      await openMe(page);
      const offer = await offerInstall(page);
      await installKey(page).focus();
      await scrollDown(page);
      const top = await scrollTop(page);
      await page.keyboard.press('Enter');
      await expect.poll(offer.prompts).toBe(1);

      await offer.answer('dismissed');

      await expectNoRow(page);
      await expect(before(page)).toBeFocused();
      await expect(signOutKey(page)).not.toBeFocused();
      // The page is shorter now, so it may not be able to stay where it was.
      const end = await page.evaluate(
        () => document.documentElement.scrollHeight - window.innerHeight,
      );
      expect(Math.abs((await scrollTop(page)) - Math.min(top, end))).toBeLessThanOrEqual(1);
    });
  }

  const blur = (page: Page) =>
    page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  for (const [where, first, leave] of [
    ['the screen itself', lessMotion, (page: Page) => page.locator('main').focus()],
    ['nothing at all', lessMotion, blur],
    ['nothing at all, after «Instalar»', installKey, blur],
  ] as const) {
    test(`E09-REQ-11, E09-REQ-12 (R452, R471): with the focus on ${where}, no control takes it as the row goes`, async ({
      page,
    }) => {
      const isNobody = () =>
        page.evaluate(() =>
          [document.body, document.querySelector('main')].includes(
            document.activeElement as HTMLElement,
          ),
        );
      await atMe(page);
      await offerInstall(page);
      await expect(installKey(page)).toBeVisible();
      await first(page).focus();
      await leave(page);
      expect(await isNobody(), 'control').toBe(true);

      await tellInstalled(page);

      await expectNoRow(page);
      await wait(page);
      expect(await isNobody()).toBe(true);
    });
  }

  test('E09-REQ-11 (R452): whoever has gone to another control by then keeps the focus there', async ({
    page,
  }) => {
    await atMe(page);
    const offer = await offerInstall(page);
    await installKey(page).click();
    await expect.poll(offer.prompts).toBe(1);
    await nameField(page).focus();

    await offer.answer('dismissed');

    await expectNoRow(page);
    await expect(nameField(page)).toBeFocused();
  });

  test('E09-REQ-11 (R452): as the row goes, a touch does not land on «Salir»; the keyboard never waits', async ({
    page,
  }) => {
    await page.clock.install();
    await atMe(page);
    const offer = await offerInstall(page);
    await installKey(page).click();
    await expect.poll(offer.prompts).toBe(1);
    await stopTheClock(page);

    await offer.answer('dismissed');
    await untilGone(page, installWords(page));
    await scrollDown(page);
    await expectInSight(signOutKey(page));
    await page.mouse.click(...(await fingerOn(signOutKey(page))));
    await page.clock.runFor(50);

    await expect(onMe(page)).toBeVisible();
    await expect(signOutKey(page)).not.toHaveAttribute('aria-disabled', 'true');
    await signOutKey(page).focus();
    await page.keyboard.press('Enter');
    await untilThere(page, profile(page, NOA));
  });
});

/* ---------- The sheet ---------- */

test.describe('the sheet «Ponlo en tu pantalla» (R453 to R455)', () => {
  test('E09-REQ-13, E09-REQ-14 (R453, R469): has its title, three steps with their drawings, a line and one button', async ({
    page,
  }) => {
    await asIos(page);
    await atMe(page);
    const { sent } = requestsOf(page);
    await openSteps(page);
    const sheet = installSheet(page);

    expect(await sheet.evaluate((element) => element.matches(':modal'))).toBe(true);
    const title = sheet.getByRole('heading', { level: 2, name: LABELS.installSheet, exact: true });
    await expect(title).toBeVisible();
    const list = sheet.getByRole('list');
    await expect(list).toHaveCount(1);
    expect(await list.evaluate((element) => element.tagName)).toBe('OL');
    await expect(stepRows(page)).toHaveCount(3);
    await expect(sheet.getByRole('button')).toHaveText([LABELS.understood]);
    await expectPrimary(page, understoodKey(page));
    const ownDevice = sheet.getByText(LABELS.ownDevice, { exact: true });
    await expect(ownDevice).toBeVisible();
    const tops = [];
    for (const one of [title, list, ownDevice, understoodKey(page)]) {
      tops.push((await boxOf(one)).y);
    }
    expect(tops, 'in this order').toEqual([...tops].sort((one, other) => one - other));

    const lefts = [];
    for (const [at, text] of LABELS.installSteps.entries()) {
      const row = stepRows(page).nth(at);
      await expect(stepWords(row)).toHaveText(text);
      expect(await stepWords(row).evaluate((element) => element.textContent?.trim())).toBe(text);
      const words = await boxOf(stepWords(row));
      lefts.push(words.x);
      // Of the list, by its own marker or by a counter: in neither case is it a text of the page.
      const isNumbered = await row.evaluate((element) =>
        [element, ...element.querySelectorAll('*')].some((part) => {
          const { display, listStyleType } = getComputedStyle(part);
          const isCounted = ['::before', '::marker'].some((pseudo) =>
            getComputedStyle(part, pseudo).content.includes('counter'),
          );
          return isCounted || (display.includes('list-item') && listStyleType !== 'none');
        }),
      );
      expect(isNumbered, `the number of «${text}»`).toBe(true);
      const drawing = row.locator('svg');
      const name = ['install-share', 'install-add'][at];
      await expect(drawing).toHaveCount(name ? 1 : 0);
      if (!name) continue;
      expect(await drawing.evaluate((svg) => !!svg.closest('[aria-hidden="true"]'))).toBe(true);
      const box = await boxOf(drawing);
      expect([box.width, box.height]).toEqual([32, 32]);
      expect(box.x + box.width, 'on the left of its text').toBeLessThanOrEqual(words.x);
      expect(await drawingOf(drawing, 16)).toEqual(drawnInDesign(name));
    }
    // The marker of a list goes outside its item: that room is what keeps it inside the sheet. A counter
    // needs none (R472).
    const isOutside = await stepRows(page)
      .first()
      .evaluate((element) => {
        const { listStylePosition, listStyleType } = getComputedStyle(element);
        return listStyleType !== 'none' && listStylePosition === 'outside';
      });
    const room = (await boxOf(stepRows(page).first())).x - (await boxOf(sheet)).x;
    expect(room, 'the numbers are seen').toBeGreaterThanOrEqual(isOutside ? 24 : 0);
    expect(Math.max(...lefts) - Math.min(...lefts), 'the three start together').toBeLessThanOrEqual(
      1,
    );
    await expect(sheet).not.toContainText(/instalad|¡Listo!|\?/);
    await expect(button(sheet, LABELS.close)).toHaveCount(0);
    expect(sent, 'it asks the server for nothing').toEqual([]);
  });

  for (const [how, close] of [
    ['«Entendido»', (page: Page) => understoodKey(page).click()],
    ['Esc', (page: Page) => page.keyboard.press('Escape')],
    ['the back of the browser', (page: Page) => page.goBack()],
  ] as const) {
    test(`E09-REQ-14 (R454): ${how} closes it and does nothing else; the focus goes back to the row`, async ({
      page,
    }) => {
      await asIos(page);
      await atMe(page);
      await scrollDown(page);
      const top = await scrollTop(page);
      await openSteps(page);
      await expect(understoodKey(page)).toBeFocused();
      expect(await scrollTop(page)).toBe(top);
      await expectNothingBehind(installSheet(page));
      await expectFocusKept(page, installSheet(page));
      await touchReady(page);
      await page.mouse.click(5, 5);
      await wait(page);
      await expect(installSheet(page), 'a touch outside does not close it').toBeVisible();

      await close(page);

      await expect(installSheet(page)).toHaveCount(0);
      await expect(onMe(page)).toBeVisible();
      await expect(stepsKey(page)).toBeFocused();
      expect(await scrollTop(page)).toBe(top);
      expect((await installKept(page)).cardSeen, 'the row does not spend the card').toBeNull();
      // And it opens again.
      await touchReady(page);
      await openSteps(page);
    });
  }

  test('E09-REQ-14 (R455): opening it holds «Entendido», and «Entendido» holds «Salir»: a double touch does not leave the session', async ({
    page,
  }) => {
    await page.clock.install();
    await asIos(page);
    await atMe(page);
    await stopTheClock(page);
    await stepsKey(page).click();
    await untilThere(page, installSheet(page));

    await touch(understoodKey(page));
    await page.clock.runFor(50);
    await expect(installSheet(page), 'the second touch of the first double one').toBeVisible();
    await expect(understoodKey(page)).not.toHaveAttribute('aria-disabled', 'true');

    await page.clock.runFor(HOLD_MS);
    const finger = await fingerOn(understoodKey(page));
    await page.mouse.click(...finger);
    await untilGone(page, installSheet(page));
    await page.mouse.click(...finger);
    await touch(signOutKey(page));
    await page.clock.runFor(50);
    await expect(onMe(page)).toBeVisible();
    await expect(signOutKey(page)).not.toHaveAttribute('aria-disabled', 'true');

    await page.clock.runFor(HOLD_MS);
    await signOutKey(page).click();
    await untilThere(page, profile(page, NOA));
  });

  test('E09-REQ-14 (R455): the keyboard never waits, and Esc holds nothing', async ({ page }) => {
    await page.clock.install();
    await asIos(page);
    await atMe(page);
    await stopTheClock(page);
    await stepsKey(page).focus();
    await page.keyboard.press('Enter');
    await untilThere(page, installSheet(page));
    // At once, with the focus where it opens.
    await page.keyboard.press('Enter');
    await untilGone(page, installSheet(page));

    await page.keyboard.press('Enter');
    await untilThere(page, installSheet(page));
    await page.clock.runFor(HOLD_MS);
    await page.keyboard.press('Escape');
    await untilGone(page, installSheet(page));
    await signOutKey(page).click();
    await untilThere(page, profile(page, NOA));
  });
});

/* ---------- The card of Casa ---------- */

test.describe('when the card is there (R457, R458)', () => {
  test('E09-REQ-16 (R457, R458): not on the first day; on the second one it comes with Casa open, on coming back', async ({
    page,
  }) => {
    await asIos(page);
    await enter(page);
    const today = await todayOf(page);
    await comeBackToTheApp(page);
    await wait(page);
    expect(await installKept(page)).toEqual({ openDays: JSON.stringify([today]), cardSeen: null });
    await expect(installCard(page)).toHaveCount(0);

    await page.clock.setFixedTime(new Date(Date.now() + A_DAY));
    await comeBackToTheApp(page);

    await expect(installCard(page)).toBeVisible();
    expect((await installKept(page)).openDays).toBe(JSON.stringify([today, await todayOf(page)]));
  });

  test('E09-REQ-16 (R457): a day counts without a session, in any browser; what cannot be read is written over', async ({
    page,
  }) => {
    await page.addInitScript((key) => {
      if (!sessionStorage.getItem('test-wrote')) localStorage.setItem(key, '["4 de enero"]');
      sessionStorage.setItem('test-wrote', 'yes');
    }, OPEN_DAYS);
    await page.goto('/');
    await expect(codeField(page)).toBeVisible();

    const today = await todayOf(page);
    await expect
      .poll(() => installKept(page))
      .toEqual({ openDays: JSON.stringify([today]), cardSeen: null });
  });

  test.describe('far from the Clan', () => {
    test.use({ timezoneId: 'Pacific/Kiritimati' });

    test('E09-REQ-16 (R457): the day is that of the device, and not that of the Clan nor of UTC', async ({
      page,
    }) => {
      await page.clock.setFixedTime(new Date('2027-01-04T12:00:00Z'));
      await page.goto('/');
      await expect(codeField(page)).toBeVisible();

      await expect.poll(async () => (await installKept(page)).openDays).toBe('["2027-01-05"]');
    });
  });

  test('E09-REQ-16, E09-REQ-18 (R457): with two days, nothing is written again', async ({
    page,
  }) => {
    await atCard(page);
    await page.evaluate((key) => {
      const write = Storage.prototype.setItem;
      Object.assign(window, { daysWritten: 0 });
      Storage.prototype.setItem = function (name, value) {
        if (name === key) (window as unknown as { daysWritten: number }).daysWritten += 1;
        write.call(this, name, value);
      };
    }, OPEN_DAYS);

    await page.clock.setFixedTime(new Date(Date.now() + A_DAY));
    await comeBackToTheApp(page);
    await wait(page);

    expect(
      await page.evaluate(() => (window as unknown as { daysWritten: number }).daysWritten),
    ).toBe(0);
    await expect(installCard(page)).toBeVisible();
  });

  test('E09-REQ-16 (R446, R458, R459): it comes and goes with the offer, in silence and without moving anything', async ({
    page,
  }) => {
    await openedOn(page);
    await enter(page);
    await careKey(page, 'clean').focus();
    await page.evaluate(() => window.scrollTo(0, 0));
    const before = await placesOfControls(page);
    const heard = await listenToAnnouncements(page);

    await offerInstall(page);
    await expect(installCard(page)).toBeVisible();

    const now = await placesOfControls(page);
    expect(now).toHaveLength(before.length + 2);
    expect(
      before.filter((place) => !now.includes(place)),
      'what has moved',
    ).toEqual([]);
    expect(await scrollTop(page)).toBe(0);
    await expect(careKey(page, 'clean')).toBeFocused();
    await wait(page);
    expect(await heard()).toBe('');
    expect(await isInLiveRegion(installCard(page))).toBe(false);

    await tellInstalled(page);
    await expect(installCard(page)).toHaveCount(0);
    await expect(said(page, LABELS.installed), 'Casa says it (R449)').toBeVisible();
    await expect(said(page, LABELS.installed)).toHaveCount(0);
    expect(await placesOfControls(page)).toEqual(before);
    await expectSeen(page, null);
  });

  test('E09-REQ-16 (R458): not once `install.cardSeen` is there, whatever it holds', async ({
    page,
  }) => {
    await page.addInitScript((key) => localStorage.setItem(key, ''), CARD_SEEN);
    await asIos(page);
    await openedOn(page);
    await enter(page);
    await wait(page);

    await expect(installCard(page)).toHaveCount(0);
    await openMe(page);
    await expect(stepsKey(page), 'the row stays').toBeVisible();
  });

  test('E09-REQ-16 (R458): with an egg, and without a Carogotchi, also for both admins', async ({
    page,
    browser,
    baseURL,
  }) => {
    makeFamilyAdmin(GIL);
    givePet(GIL, { warmth: 1 });
    await asIos(page);
    await openedOn(page);
    await enter(page, GIL);
    await expect(installCard(page)).toBeVisible();

    const context = await browser.newContext({ baseURL });
    await useOwnAddress(context, baseURL as string);
    const other = await context.newPage();
    await asIos(other);
    await openedOn(other);
    await enterAsClanAdmin(other);
    await expect(installCard(other)).toBeVisible();
    await context.close();
  });

  test('E09-REQ-16 (R458): not while Casa has nothing to show yet', async ({ page }) => {
    markAsSeen(NOA);
    await asIos(page);
    await openedOn(page);
    await atPin(page, NOA, FAMILY.code);
    const list = await holdOne(page, LIST);
    await typePin(page, PIN);
    await list.reached;
    await wait(page);
    await expect(installCard(page)).toHaveCount(0);

    list.release();

    await expect(installCard(page)).toBeVisible();
  });
});

test.describe('what the card has and does (R459, R460)', () => {
  test('E09-REQ-16 (R459, R460): a region with its title and two buttons, the last thing of Casa', async ({
    page,
  }) => {
    await atCard(page);
    const card = installCard(page);

    await expect(
      card.getByRole('heading', { level: 2, name: LABELS.installCard, exact: true }),
    ).toBeVisible();
    await expect(card.getByRole('button')).toHaveText([LABELS.seeHow, LABELS.notNow]);
    await expectPrimary(page, seeHowKey(page));
    await expectSecondary(page, notNowKey(page));
    await expect(card.locator('svg, img, [role="img"]')).toHaveCount(0);
    for (const key of ['feed', 'clean', 'play'] as const) {
      expect(await comesAfter(careKey(page, key), card)).toBe(true);
      const box = await boxOf(careKey(page, key));
      expect((await boxOf(card)).y).toBeGreaterThanOrEqual(box.y + box.height);
    }
    expect(await comesAfter(card, tabBar(page)), 'before the bar').toBe(true);
    await expect(card).not.toHaveCSS('position', /fixed|sticky|absolute/);
  });

  test('E09-REQ-13, E09-REQ-16, E09-REQ-17 (R454, R460): on an iPhone «Ver cómo» spends it and opens the sheet, whose end leaves the focus on «Yo»; it never comes back', async ({
    page,
  }) => {
    await atCard(page);
    await page.reload();
    await expect(installCard(page), 'a reload does not spend it').toBeVisible();
    await expectSeen(page, null);
    await page.context().setOffline(true);
    await expectOfflineBand(page);

    await seeHowKey(page).click();

    await expect(installSheet(page)).toBeVisible();
    await expect(understoodKey(page)).toBeFocused();
    await expectSeen(page, '1');
    await expect(installCard(page)).toHaveCount(0);
    await page.context().setOffline(false);
    await touchReady(page);
    await understoodKey(page).click();
    await expect(installSheet(page)).toHaveCount(0);
    await expect(meButton(page)).toBeFocused();
    await expectBar(page, 'Casa');
    await page.reload();
    await expectBar(page, 'Casa');
    await wait(page);
    await expect(installCard(page)).toHaveCount(0);
    await openMe(page);
    await expect(stepsKey(page)).toBeVisible();
  });

  test('E09-REQ-11, E09-REQ-16, E09-REQ-17 (R447, R451, R460): with an offer «Ver cómo» spends it and opens the dialog, which «Yo» knows to be open', async ({
    page,
  }) => {
    const offer = await atCardWithOffer(page);
    await scrollToCard(page);
    await seeHowKey(page).click();

    await expect.poll(offer.prompts).toBe(1);
    await expectSeen(page, '1');
    await expect(installCard(page)).toHaveCount(0);
    await expect(installSheet(page)).toHaveCount(0);
    await expect(meButton(page)).toBeFocused();
    await touchReady(page);
    await openMe(page);
    await expect(installKey(page)).toHaveAttribute('aria-disabled', 'true');
    await touch(installKey(page));
    await wait(page);
    expect(await offer.prompts()).toBe(1);
    await offer.answer('dismissed');
    await expectNoRow(page);

    // Another offer brings the row, and not the card.
    await offerInstall(page);
    await expect(installKey(page)).toBeVisible();
    // «Yo» holds its touches as the row goes (R452).
    await touchReady(page);
    await backButton(page).click();
    await expectBar(page, 'Casa');
    await wait(page);
    await expect(installCard(page)).toHaveCount(0);
  });

  test('E09-REQ-11 (R447, R460): with the dialog of «Yo» still open, «Ver cómo» does not open another one', async ({
    page,
  }) => {
    await openedOn(page);
    await atMe(page);
    const offer = await offerInstall(page);
    await installKey(page).click();
    await expect.poll(offer.prompts).toBe(1);
    await backButton(page).click();
    await expectBar(page, 'Casa');

    await seeHowKey(page).click();

    await expect(installCard(page)).toHaveCount(0);
    await wait(page);
    expect(await offer.prompts()).toBe(1);
  });

  test('E09-REQ-11 (R447, R449, R460): from Casa, a dialog that does not open says «No ha podido ser» there', async ({
    page,
  }) => {
    await openedOn(page);
    await enter(page);
    await offerInstall(page, { fails: true });
    await seeHowKey(page).click();

    await expect(said(page, LABELS.actionFailed)).toBeVisible();
    await expect(announced(page, LABELS.actionFailed)).toBeAttached();
    await expect(retry(page)).toHaveCount(0);
    await expect(installCard(page)).toHaveCount(0);
    await expectBar(page, 'Casa');
  });

  test('E09-REQ-14, E09-REQ-16 (R454): back closes the sheet of the card and stays in Casa, with the focus on «Yo»', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 480 });
    await atCard(page);
    await backpackTab(page).click();
    await expectBar(page, 'Mochila');
    await touchReady(page);
    await homeTab(page).click();
    await expectBar(page, 'Casa');
    await touchReady(page);
    await scrollToCard(page);
    await seeHowKey(page).click();
    await expect(installSheet(page)).toBeVisible();
    const top = await scrollTop(page);
    expect(top, 'control').toBeGreaterThan(0);

    await page.goBack();

    await expect(installSheet(page)).toHaveCount(0);
    expect(await scrollTop(page), '«Yo» takes the focus without scrolling').toBe(top);
    await expectBar(page, 'Casa');
    await expect(meButton(page)).toBeFocused();
  });

  test('E09-REQ-16, E09-REQ-17 (R460): «Ahora no» takes it away for good, without connection too, with the focus on «Yo» and no scroll of its own', async ({
    page,
  }) => {
    await atCard(page);
    await page.context().setOffline(true);
    await expectOfflineBand(page);
    await scrollToCard(page);
    const top = await scrollTop(page);
    await notNowKey(page).click();

    await expect(installCard(page)).toHaveCount(0);
    await expectSeen(page, '1');
    await expect(installSheet(page)).toHaveCount(0);
    await expect(meButton(page)).toBeFocused();
    const end = await page.evaluate(
      () => document.documentElement.scrollHeight - window.innerHeight,
    );
    expect(Math.abs((await scrollTop(page)) - Math.min(top, end))).toBeLessThanOrEqual(1);
    await page.context().setOffline(false);

    await page.reload();
    await expectBar(page, 'Casa');
    await wait(page);
    await expect(installCard(page)).toHaveCount(0);
  });

  test('E09-REQ-16 (R460): while a care is awaited «Ver cómo» does nothing and «Ahora no» works', async ({
    page,
  }) => {
    await atCard(page);
    const care = await holdOne(page, CARE);
    await careKey(page, 'clean').click();
    await care.reached;

    await touch(seeHowKey(page));
    await wait(page);
    await expect(installSheet(page)).toHaveCount(0);
    await expect(installCard(page)).toBeVisible();
    await expectSeen(page, null);

    await touch(notNowKey(page));
    await expect(installCard(page)).toHaveCount(0);
    await expectSeen(page, '1');
    care.release();
  });

  test('E09-REQ-16 (R460): with an egg about to be shown «Ver cómo» does nothing and «Ahora no» works', async ({
    page,
  }) => {
    await page.clock.install();
    giveStreak(NOA, 2);
    await atCard(page);
    await stopTheClock(page);
    await careKey(page, 'clean').click();
    // The answer is there, and the animation does not move with the clock.
    await untilThere(page, page.locator('[data-layer="bubbles"]'));

    await touch(seeHowKey(page));
    await page.clock.runFor(50);
    await expect(installSheet(page)).toHaveCount(0);
    await expect(installCard(page)).toBeVisible();
    await expectSeen(page, null);

    await touch(notNowKey(page));
    await untilGone(page, installCard(page));
    await expectSeen(page, '1');
    await expect(prize(page), 'control: it had yet to come').toHaveCount(0);
    await page.clock.runFor(3000);
    await untilThere(page, prize(page));
  });

  test('E09-REQ-16 (R460): as the card goes, the second touch of a double one neither cares nor changes the screen', async ({
    page,
  }) => {
    await page.clock.install();
    await atCard(page);
    const { posts } = requestsOf(page);
    await scrollToCard(page);
    await stopTheClock(page);
    const sent = posts().length;
    const finger = await fingerOn(notNowKey(page));

    await page.mouse.click(...finger);
    await untilGone(page, installCard(page));
    await page.mouse.click(...finger);
    await touchesInVain(page, [careKey(page, 'clean'), backpackTab(page)]);
    await page.clock.runFor(50);

    await expectBar(page, 'Casa');
    expect(posts()).toHaveLength(sent);
    for (const held of [careKey(page, 'clean'), backpackTab(page)]) {
      await expect(held).not.toHaveAttribute('aria-disabled', 'true');
    }
    await page.clock.runFor(HOLD_MS);
    await careKey(page, 'clean').click();
    await expect.poll(() => posts().length).toBe(sent + 1);
  });

  test('E09-REQ-14, E09-REQ-16 (R455): a double touch on «Ver cómo» does not close the sheet unseen, and one on «Entendido» does nothing in Casa', async ({
    page,
  }) => {
    await page.clock.install();
    await atCard(page);
    const { posts } = requestsOf(page);
    await scrollToCard(page);
    await stopTheClock(page);
    const sent = posts().length;
    await seeHowKey(page).click();
    await untilThere(page, installSheet(page));
    await touch(understoodKey(page));
    await page.clock.runFor(50);
    await expect(installSheet(page)).toBeVisible();

    await page.clock.runFor(HOLD_MS);
    await understoodKey(page).click();
    await untilGone(page, installSheet(page));
    await touchesInVain(page, [careKey(page, 'clean'), backpackTab(page)]);
    await page.clock.runFor(50);

    await expectBar(page, 'Casa');
    expect(posts()).toHaveLength(sent);
    await page.clock.runFor(HOLD_MS);
    await backpackTab(page).click();
    await untilThere(page, headingOne(page, LABELS.backpack));
  });
});

/* ---------- Seen, and leaving Casa ---------- */

test.describe('seen and leaving Casa (R461, R462)', () => {
  const WAYS = [
    ['Mochila', backpackTab],
    ['Clan', clanTab],
    ['Muro', wallTab],
    ['Carodex', carodexTab],
    ['«Yo»', meButton],
  ] as const;

  /** By that way out of Casa, once it takes a touch. */
  async function leaveBy(page: Page, way: (page: Page) => Locator) {
    await touchReady(page);
    await way(page).click();
    await expect(home(page)).toHaveCount(0);
  }

  async function comeHome(page: Page) {
    await touchReady(page);
    // «Yo» has no bar.
    await ((await tabBar(page).count()) ? homeTab(page) : backButton(page)).click();
    await expectBar(page, 'Casa');
  }

  /** Scrolls until that part of the card, from 0 to 1, is over the bar. */
  async function showPart(page: Page, part: number) {
    await installCard(page).evaluate((card, share) => {
      const { top, height } = card.getBoundingClientRect();
      const bar = document.querySelector('nav')?.getBoundingClientRect().top ?? window.innerHeight;
      window.scrollTo(0, window.scrollY + top + height * share - bar);
    }, part);
    await expect.poll(() => cardInView(page)).toBeGreaterThan(part - 0.03);
    expect(await cardInView(page), 'control').toBeLessThan(part + 0.03);
    await page.waitForTimeout(100);
  }

  /** The same device before anybody had seen the card. */
  async function forget(page: Page) {
    await page.evaluate((key) => localStorage.removeItem(key), CARD_SEEN);
    await page.reload();
    await expect(installCard(page)).toBeVisible();
  }

  test('E09-REQ-17 (R461, R462): under the bar it is not seen: whoever leaves, by any way, finds it on coming back', async ({
    page,
  }) => {
    await page.setViewportSize(PHONE);
    await atCard(page);
    for (const [name, way] of WAYS) {
      expect(await cardInView(page), 'control').toBeLessThan(0.5);
      await leaveBy(page, way);
      await wait(page);
      await expectSeen(page, null);
      await comeHome(page);
      await expect(installCard(page), `after ${name}`).toBeVisible();
    }
  });

  for (const [name, way] of WAYS) {
    test(`E09-REQ-17 (R461, R462): scrolled to, it is spent by going to ${name}, and not before`, async ({
      page,
    }) => {
      await page.setViewportSize(PHONE);
      await atCard(page);
      await scrollToCard(page);
      await wait(page);
      await expectSeen(page, null);
      await expect(installCard(page), 'being seen changes nothing').toBeVisible();

      await leaveBy(page, way);

      await expectSeen(page, '1');
      await comeHome(page);
      await wait(page);
      await expect(installCard(page)).toHaveCount(0);
    });
  }

  test('E09-REQ-17 (R461, D-E09-21): half of it over the bar is what counts, for an instant', async ({
    page,
  }) => {
    await page.setViewportSize(PHONE);
    await atCard(page);
    // With the bar over the rest, more than half would be in the window.
    await showPart(page, 0.4);
    await leaveBy(page, backpackTab);
    await wait(page);
    await expectSeen(page, null);
    await comeHome(page);
    await expect(installCard(page)).toBeVisible();

    // Casa is painted again with what it reads as it opens, and once it takes touches: that would look
    // at the card too, and only the scroll has to tell.
    await page.evaluate(() => window.scrollTo(0, 0));
    await touchReady(page);
    await wait(page);
    await showPart(page, 0.6);
    await page.evaluate(() => window.scrollTo(0, 0));
    await wait(page);
    await leaveBy(page, backpackTab);
    await expectSeen(page, '1');
  });

  test('E09-REQ-17 (R461): in a high window it is seen as it comes, and in one that grows, as it grows', async ({
    page,
  }) => {
    await page.setViewportSize(TALL);
    await atCard(page);
    expect(await cardInView(page), 'control').toBeGreaterThan(0.95);
    await leaveBy(page, backpackTab);
    await expectSeen(page, '1');

    await page.setViewportSize(PHONE);
    await homeTab(page).click();
    await forget(page);
    await page.evaluate(() => window.scrollTo(0, 0));
    expect(await cardInView(page), 'control').toBeLessThan(0.5);
    // As above: only the new size has to tell.
    await touchReady(page);
    await wait(page);
    await page.setViewportSize(TALL);
    await expect.poll(() => cardInView(page)).toBeGreaterThan(0.95);
    await wait(page);
    await page.setViewportSize(PHONE);
    await wait(page);
    await leaveBy(page, backpackTab);
    await expectSeen(page, '1');
  });

  for (const what of ['the band goes', 'an egg, which has fewer things, is chosen'] as const) {
    test(`E09-REQ-17 (R461, R475): moved into the view without a scroll, because ${what}, it is seen`, async ({
      page,
    }) => {
      const isBand = what === 'the band goes';
      if (!isBand) givePets(NOA, [well(BROTE), { warmth: 1 }]);
      await page.setViewportSize(PHONE);
      await atCard(page);
      const bringIn = async () => {
        if (!isBand) return thumbnail(page, LABELS.eggAlt(1)).click();
        // What is read again with the connection never answers: it would paint Casa once more.
        await page.route('**/api/**', () => {});
        await page.context().setOffline(false);
      };
      if (isBand) {
        await page.context().setOffline(true);
        await expectOfflineBand(page);
      }
      // As high as it takes for a little less than half of it to be over the bar.
      const { top, height } = await installCard(page).evaluate((card) =>
        card.getBoundingClientRect(),
      );
      const bar = (await boxOf(tabBar(page))).height;
      await page.setViewportSize({ width: 360, height: Math.round(top + height * 0.4 + bar) });
      await wait(page);
      const before = await cardInView(page);
      expect(before, 'control').toBeGreaterThan(0.2);
      expect(before, 'control').toBeLessThan(0.5);
      // Looking again as it is left would be too late.
      await page.evaluate(() => {
        Object.assign(window, { scrolled: 0 });
        window.addEventListener('scroll', () => {
          (window as unknown as { scrolled: number }).scrolled += 1;
        });
      });

      await bringIn();

      await expect.poll(() => cardInView(page), 'control').toBeGreaterThan(0.5);
      await wait(page);
      expect(
        await page.evaluate(() => (window as unknown as { scrolled: number }).scrolled),
        'control: nothing has scrolled',
      ).toBe(0);
      await page.setViewportSize({ width: 360, height: 480 });
      expect(await cardInView(page), 'control').toBeLessThan(0.5);
      await expectSeen(page, null);
      await leaveBy(page, backpackTab);
      await expectSeen(page, '1');
    });
  }

  test('E09-REQ-17 (R461, R462): whoever scrolls to it and leaves before the page hears of the scroll has seen it', async ({
    page,
  }) => {
    await page.setViewportSize(PHONE);
    await atCard(page);
    await touchReady(page);
    const tab = await backpackTab(page).elementHandle();
    await page.evaluate((one) => {
      window.scrollTo(0, document.documentElement.scrollHeight);
      (one as HTMLElement).click();
    }, tab);

    await expectBar(page, 'Mochila');
    await expectSeen(page, '1');
  });

  test('E09-REQ-17 (R461): what comes into view behind a sheet is not seen', async ({ page }) => {
    await page.setViewportSize(PHONE);
    await atCard(page);
    await openAllPets(page);
    await page.setViewportSize(TALL);
    await expect.poll(() => cardInView(page), 'control').toBeGreaterThan(0.95);
    await wait(page);
    await page.setViewportSize(PHONE);
    await wait(page);
    await closeAllPets(page).click();
    await expect(allPetsButton(page)).toBeVisible();
    expect(await cardInView(page), 'control').toBeLessThan(0.5);

    await leaveBy(page, backpackTab);

    await wait(page);
    await expectSeen(page, null);
  });

  test('E09-REQ-17 (R462): forward with the browser leaves too; a reload does not', async ({
    page,
  }) => {
    await page.setViewportSize(PHONE);
    await atCard(page);
    await leaveBy(page, backpackTab);
    await page.goBack();
    await expectBar(page, 'Casa');
    await scrollToCard(page);
    await wait(page);

    await page.goForward();
    await expectBar(page, 'Mochila');
    await expectSeen(page, '1');

    await homeTab(page).click();
    await expectBar(page, 'Casa');
    await forget(page);
    await scrollToCard(page);
    await wait(page);
    await page.reload();
    await expect(installCard(page)).toBeVisible();
    await expectSeen(page, null);
  });

  test('E09-REQ-17 (R462, D-E09-14): «Mientras no estabas» before Casa does not spend it', async ({
    page,
  }) => {
    await page.setViewportSize(TALL);
    visitedByNoa();
    await asIos(page);
    await openedOn(page);
    await comeIn(page);
    await goThrough(page);
    await expectSeen(page, null);
    await okayAway(page).click();

    await expectCasa(page);
    await expect(installCard(page)).toBeVisible();
    await expectSeen(page, null);
  });

  test('E09-REQ-17 (R462, D-E09-14): nor does it over Casa with the card seen, which then has to be seen again', async ({
    page,
  }) => {
    await page.clock.install();
    await page.setViewportSize(TALL);
    visitedByNoa({ told: false });
    await asIos(page);
    await openedOn(page);
    await comeIn(page);
    await expectCasa(page);
    await expect(installCard(page)).toBeVisible();
    await wait(page);
    tellOfNoa();
    await page.clock.fastForward(26 * 3_600_000);
    await comeBackToTheApp(page);
    await expect(summary(page)).toBeVisible();
    await expectSeen(page, null);

    await page.setViewportSize(PHONE);
    await touchReady(page);
    await backAway(page).click();

    await expectCasa(page);
    await expect(installCard(page)).toBeVisible();
    await expectSeen(page, null);
    expect(await cardInView(page), 'control').toBeLessThan(0.5);
    await leaveBy(page, backpackTab);
    await wait(page);
    await expectSeen(page, null);
  });

  test('E09-REQ-14 (R454, D-E09-14): nothing opens over Casa by itself while the sheet of the card is there', async ({
    page,
  }) => {
    await page.clock.install();
    visitedByNoa({ told: false });
    await asIos(page);
    await openedOn(page);
    await comeIn(page);
    await expectCasa(page);
    await seeHowKey(page).click();
    await expect(installSheet(page)).toBeVisible();
    tellOfNoa();
    await page.clock.fastForward(26 * 3_600_000);
    await comeBackToTheApp(page);
    await wait(page);

    await expect(installSheet(page)).toBeVisible();
    await expect(summary(page)).toHaveCount(0);
  });

  /** Iris has Brisa, whom Noa has visited while she was away. */
  function visitedByNoa({ told = true } = {}) {
    addFamily(OTHER_FAMILY.name, OTHER_FAMILY.code);
    addMembers(OTHER_FAMILY.name, [IRIS], PIN);
    givePet(IRIS, well(BRISA));
    if (told) tellOfNoa();
  }
  const tellOfNoa = () => giveFacts([{ type: 'visit.made', actor: NOA, owner: IRIS, pet: BRISA }]);

  test('E09-REQ-17 (R462): a prize over Casa does not spend it', async ({ page }) => {
    await page.setViewportSize(TALL);
    giveStreak(NOA, 2);
    await atCard(page);
    await wait(page);
    await careKey(page, 'clean').click();
    await prizeReady(page);
    await expectSeen(page, null);
    await later(page).click();

    await expectBar(page, 'Casa');
    await expect(installCard(page)).toBeVisible();
    await expectSeen(page, null);
  });

  test('E09-REQ-17 (R462): naming, hatching and «¡Nueva especie!» do not spend it', async ({
    page,
  }) => {
    await page.setViewportSize(TALL);
    givePet(NOA, { warmth: SPECIES.egg.warmthToHatch });
    await atCard(page);
    await wait(page);
    await openNaming(page);
    await expectSeen(page, null);
    await backButton(page).click();
    await expect(installCard(page)).toBeVisible();

    await hatchAs(page, BROTE);
    await closeNewSpecies(page);

    await expect(installCard(page)).toBeVisible();
    await expectSeen(page, null);
  });

  test('E09-REQ-17 (R462): growing does not spend it', async ({ page }) => {
    await page.setViewportSize(TALL);
    givePet(NOA, well(BROTE, { growthMinutes: MINUTES_TO_GROW }));
    await atCard(page);
    await wait(page);
    await growButton(page).click();
    await expect(grownHeading(page, BROTE)).toBeVisible();
    await expectSeen(page, null);
    await okayButton(page).click();

    await expectBar(page, 'Casa');
    await expect(installCard(page)).toBeVisible();
    await expectSeen(page, null);
  });

  test('E09-REQ-17 (R462): the end of the session does not spend it', async ({ page }) => {
    await page.setViewportSize(TALL);
    await atCard(page);
    await wait(page);
    closeSessionsOf(NOA);
    await comeBackToTheApp(page);
    await expect(button(page, LABELS.erase)).toBeVisible();
    await expectSeen(page, null);
    await typePin(page, PIN);

    await expectBar(page, 'Casa');
    await expect(installCard(page)).toBeVisible();
    await expectSeen(page, null);
  });
});

/* ---------- What is kept, and what never is ---------- */

test.describe('what is kept (R463, R464)', () => {
  test('E09-REQ-18 (R463, R464): nothing is sent, and the two keys are all that is kept, for whoever comes next too', async ({
    page,
    context,
  }) => {
    const logged: string[] = [];
    page.on('console', (entry) => logged.push(entry.text()));
    const requests: string[] = [];
    page.on('request', async (request) => {
      if (!new URL(request.url()).pathname.startsWith('/api/')) return;
      const headers = JSON.stringify(await request.allHeaders().catch(() => ({})));
      requests.push([request.url(), headers, request.postData()].join('\n'));
    });
    const { sent } = requestsOf(page);
    const offer = await atCardWithOffer(page);
    const keys = () => page.evaluate(() => Object.keys(localStorage).sort());
    const others = (await keys()).filter((key) => key !== OPEN_DAYS);
    await wait(page);
    const before = sent.length;

    await seeHowKey(page).click();
    await expect.poll(offer.prompts).toBe(1);
    await offer.answer('accepted');
    await tellInstalled(page);
    await expect(page.getByText(LABELS.installed).first()).toBeVisible();
    await wait(page);

    expect(sent.slice(before), 'nobody is told').toEqual([]);
    expect(await keys()).toEqual([...others, CARD_SEEN, OPEN_DAYS].sort());
    expect(await installKept(page)).toEqual({
      openDays: JSON.stringify([EARLIER_DAY, await todayOf(page)]),
      cardSeen: '1',
    });
    const TOLD = new RegExp(`instal|standalone|${EARLIER_DAY}`, 'i');
    const elsewhere = await page.evaluate(
      async ([days, seen]) => ({
        local: Object.entries(localStorage).filter(([key]) => key !== days && key !== seen),
        session: Object.entries(sessionStorage),
        databases: (await indexedDB.databases()).map(({ name }) => name),
        caches: await caches.keys(),
        history: JSON.stringify(history.state),
        cookie: document.cookie,
        address: location.href,
      }),
      [OPEN_DAYS, CARD_SEEN] as const,
    );
    expect(JSON.stringify(elsewhere)).not.toMatch(TOLD);
    expect([elsewhere.databases, elsewhere.caches]).toEqual([[], []]);
    expect(JSON.stringify(await context.cookies())).not.toMatch(TOLD);
    expect(logged.filter((text) => TOLD.test(text))).toEqual([]);

    await touchReady(page);
    await signOut(page);
    await profile(page, GIL).click();
    await typePin(page, PIN);
    await expect(home(page)).toBeVisible();
    await offerInstall(page);
    await wait(page);
    expect((await installKept(page)).cardSeen, 'they are of the device').toBe('1');
    await expect(installCard(page)).toHaveCount(0);
    expect(requests.length, 'control').toBeGreaterThan(0);
    expect(requests.filter((text) => TOLD.test(text))).toEqual([]);
  });

  test('E09-REQ-13, E09-REQ-18 (R464): the row and the sheet of an iPhone send nothing either', async ({
    page,
  }) => {
    await atCard(page);
    await openMe(page);
    await wait(page);
    const { sent } = requestsOf(page);
    await openSteps(page);
    expect(await page.evaluate(() => JSON.stringify([history.state, location.href]))).not.toMatch(
      /instal/i,
    );
    await touchReady(page);
    await understoodKey(page).click();
    await expect(installSheet(page)).toHaveCount(0);
    await wait(page);
    expect(sent).toEqual([]);
  });

  test('E09-REQ-18 (R463): a browser that refuses its storage has the row and no card, and nothing fails', async ({
    page,
  }) => {
    const watch = watchConsole(page);
    watch.expect401(...FIRST_VISIT);
    await asWithoutStorage(page);
    await asIos(page);
    await enter(page);
    await page.clock.setFixedTime(new Date(Date.now() + A_DAY));
    await comeBackToTheApp(page);
    await wait(page);
    await expect(installCard(page)).toHaveCount(0);

    await openMe(page);
    await openSteps(page);
    // By the keyboard: with the time of the page fixed, what is held might never take a touch.
    await page.keyboard.press('Enter');
    await expect(installSheet(page)).toHaveCount(0);
    await expect(stepsKey(page)).toBeFocused();
    expect(watch.errors).toEqual([]);
  });

  test('E09-REQ-18 (R463): if it refuses only to read, there is the row and no card, and what is kept stays as it was', async ({
    page,
  }) => {
    const watch = watchConsole(page);
    watch.expect401(...FIRST_VISIT);
    await openedOn(page);
    await page.addInitScript(() => {
      // After what `openedOn` writes.
      Storage.prototype.getItem = () => {
        throw new DOMException('refused', 'SecurityError');
      };
    });
    await asIos(page);
    await enter(page);
    await comeBackToTheApp(page);
    await wait(page);
    await expect(installCard(page)).toHaveCount(0);
    expect(
      await page.evaluate(([days, seen]) => [localStorage[days], localStorage[seen]], [
        OPEN_DAYS,
        CARD_SEEN,
      ] as const),
    ).toEqual([JSON.stringify([EARLIER_DAY]), undefined]);

    await openMe(page);
    await openSteps(page);
    expect(watch.errors).toEqual([]);
  });

  test('E09-REQ-16, E09-REQ-18 (R457, R463): a day that it refuses to write does not count, so there is no card', async ({
    page,
  }) => {
    await asIos(page);
    await openedOn(page);
    await page.addInitScript(() => {
      // After what `openedOn` writes.
      Storage.prototype.setItem = () => {
        throw new DOMException('refused', 'QuotaExceededError');
      };
    });
    await enter(page);
    await comeBackToTheApp(page);
    await wait(page);

    await expect(installCard(page)).toHaveCount(0);
    expect((await installKept(page)).openDays).toBe(JSON.stringify([EARLIER_DAY]));
    await openMe(page);
    await expect(stepsKey(page)).toBeVisible();
  });

  test('E09-REQ-18 (R463): if it refuses to write with the card there, this goes once it is answered', async ({
    page,
  }) => {
    const watch = watchConsole(page);
    watch.expect401(...FIRST_VISIT);
    await atCard(page);
    await page.evaluate(() => {
      Storage.prototype.setItem = () => {
        throw new DOMException('refused', 'QuotaExceededError');
      };
    });

    await notNowKey(page).click();

    await expect(installCard(page)).toHaveCount(0);
    await expect(meButton(page)).toBeFocused();
    await touchReady(page);
    await backpackTab(page).click();
    await expectBar(page, 'Mochila');
    await homeTab(page).click();
    await expectBar(page, 'Casa');
    await wait(page);
    await expect(installCard(page)).toHaveCount(0);
    expect(watch.errors).toEqual([]);
  });
});

/* ---------- Layout, colours and movement ---------- */

test.describe('layout (R456, R459, R465)', () => {
  for (const [width, height] of SIZES) {
    test(`E09-REQ-10, E09-REQ-13, E09-REQ-16 (R456, R459, R465): at ${width}×${height}, the card, the sheet and the row in its two forms`, {
      tag: '@desktop',
    }, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await openedOn(page);
      await enter(page);
      await wait(page);
      const before = await placesOfControls(page);
      const offer = await offerInstall(page);
      const card = installCard(page);
      await expect(card).toBeVisible();

      const now = await placesOfControls(page);
      expect(
        before.filter((place) => !now.includes(place)),
        'what has moved',
      ).toEqual([]);
      if (width === 360) expect(await cardInView(page), 'out of the view').toBe(0);
      await expectRoom(page);
      await scrollToCard(page);
      await expectInSight(card);
      await expectWholeWords(card.getByRole('heading'));
      await expectUncut(card.getByRole('heading'));
      await expectFitsInside(card);
      const [whole, one, other] = [
        await boxOf(card),
        await boxOf(seeHowKey(page)),
        await boxOf(notNowKey(page)),
      ];
      if (Math.abs(one.y - other.y) <= 1) {
        expect(one.x + one.width, 'side by side').toBeLessThanOrEqual(other.x);
      } else {
        expect(one.y + one.height, 'one under the other').toBeLessThanOrEqual(other.y);
        for (const key of [one, other]) expect(key.width).toBeGreaterThan(0.8 * whole.width);
      }

      await openMe(page);
      await expectRoom(page);
      await expectUncut(installWords(page));
      await expectWholeWords(installWords(page));
      const [words, key] = [await boxOf(installWords(page)), await boxOf(installKey(page))];
      const isBeside = words.x + words.width <= key.x;
      expect(isBeside || words.y + words.height <= key.y, 'beside the words or under them').toBe(
        true,
      );
      expect(await offer.prompts()).toBe(0);

      // The same window on an iPhone.
      await asIos(page);
      await page.reload();
      await openMe(page);
      await expect(stepsKey(page)).toBeVisible();
      await expectRoom(page);
      await expectUncut(stepsKey(page));
      await openSteps(page);
      const sheet = installSheet(page);
      await stopped(sheet);
      await expectRoom(page);
      await expectFitsInside(sheet);
      expect(await sidewaysScroll(page)).toBeLessThanOrEqual(0);
      for (const [at] of LABELS.installSteps.entries()) {
        const text = stepWords(stepRows(page).nth(at));
        await expectWholeWords(text);
        await text.scrollIntoViewIfNeeded();
        await expect(text).toBeInViewport({ ratio: 1 });
        const drawing = stepRows(page).nth(at).locator('svg');
        if (!(await drawing.count())) continue;
        const [art, line] = [await boxOf(drawing), await boxOf(text)];
        expect(art.x + art.width, 'beside, however many lines there are').toBeLessThanOrEqual(
          line.x,
        );
      }
      await understoodKey(page).scrollIntoViewIfNeeded();
      await expectInSight(understoodKey(page));
      const [frame, end] = [await boxOf(sheet), await boxOf(understoodKey(page))];
      expect(end.width, 'as wide as the sheet').toBeGreaterThan(0.85 * frame.width);
      expect(end.height).toBeGreaterThanOrEqual(48);
      expect(frame.y).toBeGreaterThanOrEqual(0);
      await touchReady(page);
      await understoodKey(page).click();
      await expect(sheet).toHaveCount(0);
    });
  }

  for (const reducedMotion of ['no-preference', 'reduce'] as const) {
    test(`E09-REQ-14 (R467): with \`prefers-reduced-motion: ${reducedMotion}\`, the card, the row and the toast come at once, and the sheet as every other one`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion });
      await atCard(page);
      const movement = (target: Locator) =>
        target.evaluate((element) => {
          const { animationName, animationDuration, transitionDuration } =
            getComputedStyle(element);
          const moves = animationName !== 'none';
          return [moves ? animationDuration : 'none', Number.parseFloat(transitionDuration)];
        });
      const isStill = async (target: Locator) => {
        expect(await movingIn(target)).toBe(0);
        expect(await movement(target)).toEqual(['none', 0]);
      };
      await isStill(installCard(page));
      await seeHowKey(page).click();
      await expect(installSheet(page)).toBeVisible();
      if (reducedMotion === 'reduce') await isStill(installSheet(page));
      else expect(await movement(installSheet(page)), 'it rises').toEqual(['0.2s', 0]);
      await stopped(installSheet(page));
      expect(await movingIn(installSheet(page))).toBe(0);
      await page.keyboard.press('Escape');
      await expect(installSheet(page)).toHaveCount(0);
      // Casa holds its touches since the card went (R460).
      await touchReady(page);
      await openMe(page);
      expect(await movingIn(stepsKey(page))).toBe(0);
      await tellInstalled(page);
      await expect(said(page, LABELS.installed)).toBeVisible();
      await isStill(said(page, LABELS.installed));
    });
  }
});

test.describe('forced colours and the keyboard (R466, R459, R450)', () => {
  /** It has a line of its own, of another colour than what is around it. */
  const hasEdge = (target: Locator) =>
    target.evaluate((element) => {
      const { borderTopStyle, borderTopWidth, borderTopColor } = getComputedStyle(element);
      let around = element.parentElement;
      const isClear = (one: Element) =>
        getComputedStyle(one).backgroundColor === 'rgba(0, 0, 0, 0)';
      while (around && isClear(around)) around = around.parentElement;
      const behind = around ? getComputedStyle(around).backgroundColor : '';
      return (
        borderTopStyle !== 'none' &&
        Number.parseFloat(borderTopWidth) > 0 &&
        borderTopColor !== behind &&
        borderTopColor !== 'rgba(0, 0, 0, 0)'
      );
    });

  /** The colour of the pixel of a drawing of 16×16 in that place. */
  const pixelOf = (drawing: Locator, x: number, y: number) =>
    drawing.evaluate(
      (svg, [column, row]) => {
        const at = (rect: Element, name: string, other: number) =>
          Number(rect.getAttribute(name) ?? other);
        const found = [...svg.querySelectorAll('rect')].findLast((rect) => {
          const [left, top] = [at(rect, 'x', 0), at(rect, 'y', 0)];
          return (
            left <= column &&
            column < left + at(rect, 'width', 1) &&
            top <= row &&
            row < top + at(rect, 'height', 1)
          );
        });
        return found ? getComputedStyle(found).fill : 'nothing';
      },
      [x, y] as const,
    );

  for (const colorScheme of ['light', 'dark'] as const) {
    test(`E09-REQ-14, E09-REQ-16 (R466): with forced colours on a ${colorScheme} system the edges and the drawings are seen`, {
      tag: '@desktop',
    }, async ({ page }) => {
      await page.emulateMedia({ forcedColors: 'active', colorScheme });
      await atCard(page);
      for (const [name, one] of [
        ['the card', installCard(page)],
        ['«Ver cómo»', seeHowKey(page)],
        ['«Ahora no»', notNowKey(page)],
      ] as const) {
        expect(await hasEdge(one), name).toBe(true);
      }

      await seeHowKey(page).click();
      await expect(installSheet(page)).toBeVisible();
      expect(await hasEdge(installSheet(page)), 'the sheet').toBe(true);
      expect(await hasEdge(understoodKey(page)), '«Entendido»').toBe(true);
      // As `friendship.spec.ts` has it: a colour that is asked of the page would be forced too.
      const ink = 'rgb(43, 34, 51)';
      const [share, add] = [stepRows(page).nth(0), stepRows(page).nth(1)];
      const colour = await stepWords(share).evaluate((element) => getComputedStyle(element).color);
      expect(colour, 'control').not.toBe(ink);
      // The first `K` of each map, in its second row: only on black would it not be seen (R254, R259).
      const outline = colorScheme === 'dark' ? colour : ink;
      expect(await pixelOf(share.locator('svg'), 7, 1), 'the arrow').toBe(outline);
      expect(await pixelOf(add.locator('svg'), 2, 1), 'the square').toBe(outline);
      expect(await pixelOf(add.locator('svg'), 7, 4), 'the «+», on `cream`').toBe(ink);
    });
  }

  test('E09-REQ-14, E09-REQ-16 (R450, R459): Tab goes from the keys to the card and then to the bar, and in «Yo» from what was before to the row and then to «Salir»', {
    tag: '@desktop',
  }, async ({ page }) => {
    await atCardWithOffer(page);
    await careKey(page, 'clean').focus();
    await tabTo(page, seeHowKey(page));
    await page.keyboard.press('Tab');
    await expect(notNowKey(page)).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(homeTab(page)).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Shift+Tab');
    await expect(seeHowKey(page)).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    const isBefore = await page.evaluate(
      () => !!document.activeElement?.closest('button') && !document.activeElement.closest('nav'),
    );
    expect(isBefore, 'what comes before is of Casa').toBe(true);

    await openMe(page);
    await lessMotion(page).focus();
    await page.keyboard.press('Tab');
    await expect(installKey(page)).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(signOutKey(page)).toBeFocused();

    await asIos(page);
    await page.reload();
    await openMe(page);
    await lessMotion(page).focus();
    for (const key of ['Enter', 'Space']) {
      await tabTo(page, stepsKey(page));
      await page.keyboard.press(key);
      await expect(installSheet(page)).toBeVisible();
      await page.keyboard.press(key);
      await expect(installSheet(page)).toHaveCount(0);
      await expect(stepsKey(page)).toBeFocused();
    }
    await page.keyboard.press('Tab');
    await expect(signOutKey(page)).toBeFocused();
  });
});

/* ---------- Safe areas ---------- */

test.describe('safe areas (R443)', () => {
  const [ABOVE, BELOW] = [47, 34];
  const band = (page: Page) => page.locator('.band');

  /** Where the first control of the screen starts, with the page at its top. */
  const firstControl = (page: Page) =>
    page.evaluate(() => {
      window.scrollTo(0, 0);
      const controls = [...document.querySelectorAll('button, input')].filter((one) =>
        one.checkVisibility(),
      );
      return Math.min(...controls.map((one) => one.getBoundingClientRect().top));
    });
  const bottomOf = async (target: Locator) => {
    const { y, height } = await boxOf(target);
    return y + height;
  };
  const heightOf = (page: Page) => page.evaluate(() => window.innerHeight);

  /** What is, in part, in the first or in the last `side` px of the window. */
  const atTheSides = (page: Page, side: number) =>
    page.evaluate((inset) => {
      const wrong: string[] = [];
      const right = document.documentElement.clientWidth - inset;
      const look = (name: string, box: DOMRect) => {
        if (box.width <= 1 || box.height <= 1) return;
        if (box.left < inset - 0.5 || box.right > right + 0.5) {
          wrong.push(`«${name}» from ${box.left} to ${box.right}`);
        }
      };
      for (const control of document.querySelectorAll('button, input')) {
        if (!control.checkVisibility() || control.closest('.visually-hidden')) continue;
        look(
          control.getAttribute('aria-label') ?? control.textContent ?? '',
          control.getBoundingClientRect(),
        );
      }
      const words = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      while (words.nextNode()) {
        const { nodeValue, parentElement } = words.currentNode;
        if (!nodeValue?.trim() || !parentElement?.checkVisibility()) continue;
        if (parentElement.closest('.visually-hidden, script')) continue;
        const range = document.createRange();
        range.selectNodeContents(words.currentNode);
        for (const box of range.getClientRects()) look(nodeValue, box);
      }
      return wrong;
    }, side);

  /** Ten Families: the Muro is longer than its window. */
  const serveTen = (page: Page) =>
    serveRanking(page, () => ({
      families: familiesWith(
        Array.from({ length: 10 }, (_, at) => [`Olivo ${at + 31}`, 100 - 5 * at] as const),
      ),
    }));

  test('E09-REQ-09 (R443): each screen starts under the notch, and the pad and the bar end over the edge', async ({
    page,
  }) => {
    await page.setViewportSize(PHONE);
    markAsSeen(NOA);
    await page.goto('/');
    await expect(codeField(page)).toBeVisible();
    await withNotch(page);
    await expect.poll(() => firstControl(page), 'the code').toBeGreaterThanOrEqual(ABOVE);
    await codeField(page).fill(FAMILY.code);
    await button(page, LABELS.enter).click();
    await expect(profile(page, NOA)).toBeVisible();
    expect(await firstControl(page), 'the profiles').toBeGreaterThanOrEqual(ABOVE);
    await profile(page, NOA).click();

    await expect(button(page, LABELS.erase)).toBeVisible();
    expect(await firstControl(page), 'the PIN').toBeGreaterThanOrEqual(ABOVE);
    for (const name of ['0', LABELS.erase]) {
      expect(await bottomOf(button(page, name)), name).toBeLessThanOrEqual(
        (await heightOf(page)) - BELOW,
      );
    }
    await typePin(page, PIN);

    await expectBar(page, 'Casa');
    expect(await firstControl(page), 'Casa').toBeGreaterThanOrEqual(ABOVE);
    expect(Math.round(await bottomOf(tabBar(page))), 'the bar reaches the edge').toBe(
      await heightOf(page),
    );
    for (const tab of await tabBar(page).getByRole('button').all()) {
      expect(await bottomOf(tab)).toBeLessThanOrEqual((await heightOf(page)) - BELOW);
    }
    await openMe(page);
    expect(await firstControl(page), '«Yo»').toBeGreaterThanOrEqual(ABOVE);
  });

  test('E09-REQ-09 (R443): the band covers the notch and is 47 px taller, and the screen starts 12 px under it, and not 47 more', async ({
    page,
  }) => {
    await page.setViewportSize(PHONE);
    await enter(page);
    await page.context().setOffline(true);
    await expectOfflineBand(page);
    const [plain, first] = [await boxOf(band(page)), await firstControl(page)];
    const gap = first - (plain.y + plain.height);

    await withNotch(page);

    await expect
      .poll(async () => (await boxOf(band(page))).height)
      .toBeCloseTo(plain.height + ABOVE, 0);
    const covering = await boxOf(band(page));
    expect(covering.y).toBe(0);
    await expect(band(page)).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    const isOver = await band(page).evaluate((element) =>
      element.contains(document.elementFromPoint(window.innerWidth / 2, 10)),
    );
    expect(isOver, 'its background is under the notch').toBe(true);
    expect((await boxOf(band(page).locator('svg'))).y).toBeGreaterThanOrEqual(ABOVE);
    // The words themselves: what holds them is the band, which starts at 0.
    await expect(band(page)).toHaveText(LABELS.offline);
    const words = await band(page).evaluate((element) => {
      const range = document.createRange();
      range.selectNodeContents(element.lastChild as Node);
      return range.getBoundingClientRect().top;
    });
    expect(words).toBeGreaterThanOrEqual(ABOVE);
    const under = (await firstControl(page)) - (covering.y + covering.height);
    expect(Math.abs(under - gap), 'as far from it as without a notch').toBeLessThanOrEqual(1);
    expect(under).toBeGreaterThanOrEqual(12);
    expect(under).toBeLessThan(12 + ABOVE);
    await page.context().setOffline(false);
  });

  test('E09-REQ-09 (R443): with the page down, the segments are right under the notch, or under the band', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 600 });
    await serveTen(page);
    await enter(page);
    await openRanking(page);
    await scrollDown(page);
    expect(await scrollTop(page), 'control').toBeGreaterThan(100);
    const plain = (await boxOf(segments(page))).y;

    await withNotch(page);
    await scrollDown(page);
    await expect.poll(async () => Math.round((await boxOf(segments(page))).y - plain)).toBe(ABOVE);

    await page.context().setOffline(true);
    await expectOfflineBand(page);
    await scrollDown(page);
    const end = await bottomOf(band(page));
    await expect
      .poll(async () => Math.abs((await boxOf(segments(page))).y - end - plain))
      .toBeLessThanOrEqual(1);
    // Still without connection: with it the ranking is read again, and the test would end meanwhile.
  });

  test('E09-REQ-09 (R443): «Entendido» ends over the edge', async ({ page }) => {
    await page.setViewportSize(PHONE);
    await asIos(page);
    await atMe(page);
    await withNotch(page);
    await openSteps(page);
    await stopped(installSheet(page));

    await understoodKey(page).scrollIntoViewIfNeeded();
    expect(await bottomOf(understoodKey(page))).toBeLessThanOrEqual((await heightOf(page)) - BELOW);
    await expectInSight(understoodKey(page));
  });

  test('E09-REQ-14 (R456, R481): with the phone on its side, the third step shows that there is more to scroll to', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 568, height: 320 });
    await asIos(page);
    await atMe(page);
    await withNotch(page, { top: 0, right: 59, bottom: 21, left: 59 });
    await openSteps(page);
    await stopped(installSheet(page));

    const words = await boxOf(stepWords(stepRows(page).nth(2)));
    const end = (await boxOf(understoodKey(page))).y;
    expect(end - words.y, 'half a line of it, at least').toBeGreaterThanOrEqual(12);
    await stepRows(page).nth(2).scrollIntoViewIfNeeded();
    await expectInSight(stepWords(stepRows(page).nth(2)));
  });

  test('E09-REQ-09 (R443, R449): what «Yo» says ends over the edge, and what Shift+Tab reaches is under the notch', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 480 });
    await atMe(page);
    await withNotch(page);
    await offerInstall(page);
    await expect(installKey(page)).toBeVisible();
    await tellInstalled(page);
    const words = said(page, LABELS.installed);
    await expect(words).toBeVisible();
    expect(await bottomOf(words)).toBeLessThanOrEqual((await heightOf(page)) - BELOW);

    await signOutKey(page).focus();
    for (let count = 0; count < 20; count += 1) {
      await page.keyboard.press('Shift+Tab');
      const top = await page.evaluate(() => document.activeElement?.getBoundingClientRect().top);
      expect(top).toBeGreaterThanOrEqual(ABOVE);
      if (await backButton(page).evaluate((one) => one === document.activeElement)) return;
    }
    throw new Error('Shift+Tab does not reach «Atrás»');
  });

  test('E09-REQ-09 (R443): with the phone on its side, no control and no word is under either edge', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 844, height: 480 });
    await serveTen(page);
    await asIos(page);
    await openedOn(page);
    markAsSeen(NOA);
    await page.goto('/');
    await expect(codeField(page)).toBeVisible();
    await withNotch(page, { top: 0, right: 47, bottom: 21, left: 47 });
    const expectClear = async (screen: string) => {
      await expect.poll(() => atTheSides(page, 47), screen).toEqual([]);
    };
    await expectClear('the code');
    await codeField(page).fill(FAMILY.code);
    await button(page, LABELS.enter).click();
    await profile(page, NOA).click();
    await expect(button(page, LABELS.erase)).toBeVisible();
    await expectClear('the PIN');
    await typePin(page, PIN);

    await expect(installCard(page)).toBeVisible();
    await expectClear('Casa, its card and the bar');
    await openRanking(page);
    await expectClear('the segments');
    await page.context().setOffline(true);
    await expectOfflineBand(page);
    await expectClear('the band');
    await page.context().setOffline(false);
    await homeTab(page).click();
    await expectBar(page, 'Casa');
    await openMe(page);
    await expectClear('«Yo»');
    await openSteps(page);
    await stopped(installSheet(page));
    await expectClear('the sheet');
  });
});

/* ---------- The installed game (story 9.2) ---------- */

test.describe('the line under the code (R520)', () => {
  const askLine = (page: Page) => page.getByText(LABELS.askForCode, { exact: true });
  const atCode = async (page: Page) => {
    await page.goto('/');
    await expect(codeField(page)).toBeVisible();
  };
  const OPENED = [
    ['on Android or a computer', (page: Page) => asInstalled(page)],
    ['on an iPhone', (page: Page) => asIos(page, { installed: true })],
  ] as const;

  /** Right under the field, over its notice and «Entrar», and heard with the field. */
  async function expectLine(page: Page, notice?: Locator) {
    await expect(askLine(page)).toHaveCount(1);
    await expect(askLine(page)).toBeVisible();
    await expect(codeField(page)).toHaveAccessibleDescription(
      new RegExp(escaped(LABELS.askForCode)),
    );
    const [field, line, enterKey] = [
      await boxOf(codeField(page)),
      await boxOf(askLine(page)),
      await boxOf(button(page, LABELS.enter)),
    ];
    expect(field.y + field.height, 'under the field').toBeLessThanOrEqual(line.y);
    expect(line.y + line.height, 'over «Entrar»').toBeLessThanOrEqual(enterKey.y);
    expect(await comesAfter(codeField(page), askLine(page))).toBe(true);
    if (!notice) return;
    await expect(notice).toBeVisible();
    expect(line.y + line.height, 'over the notice').toBeLessThanOrEqual((await boxOf(notice)).y);
  }
  const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  for (const [where, open] of OPENED) {
    test(`E09-REQ-34 (R520, R526): opened from its icon ${where}, it is a text of the field, and stays with an error, with a limit and without connection`, async ({
      page,
    }) => {
      await open(page);
      await atCode(page);
      await expectLine(page);
      expect(await isInLiveRegion(askLine(page))).toBe(false);
      expect(
        await askLine(page).evaluate(
          (line) => !!line.closest('button, a, [role="button"], [tabindex="0"]'),
        ),
        'it is no control',
      ).toBe(false);

      await codeField(page).fill('ZZZZZ-ZZZZZ');
      await button(page, LABELS.enter).click();
      await expectLine(page, page.getByText(LABELS.invalidCode).first());

      await page.route('**/api/device-pass/redeem', (route) => route.fulfill(RATE_LIMITED), {
        times: 1,
      });
      await codeField(page).fill('YYYYY-YYYYY');
      await button(page, LABELS.enter).click();
      await expectLine(page, page.getByText(LABELS.rateLimited).first());

      await page.context().setOffline(true);
      await expectOfflineBand(page);
      await expectLine(page);
      await page.context().setOffline(false);
    });
  }

  test('E09-REQ-34 (R520): with a pass it is nowhere: neither in the profiles, nor in the PIN, nor in Casa, nor after «Salir»', async ({
    page,
  }) => {
    await asInstalled(page);
    markAsSeen(NOA);
    await atCode(page);
    await expectLine(page);
    await codeField(page).fill(FAMILY.code);
    await button(page, LABELS.enter).click();

    await expect(profile(page, NOA)).toBeVisible();
    await expect(askLine(page)).toHaveCount(0);
    await profile(page, NOA).click();
    await expect(button(page, LABELS.erase)).toBeVisible();
    await expect(askLine(page)).toHaveCount(0);
    await typePin(page, PIN);
    await expect(home(page)).toBeVisible();
    await expect(askLine(page)).toHaveCount(0);
    await signOut(page);
    await expect(profile(page, NOA)).toBeVisible();
    await expect(askLine(page)).toHaveCount(0);
    await page.reload();
    await expect(profile(page, NOA)).toBeVisible();
    await expect(askLine(page)).toHaveCount(0);
  });

  test('E09-REQ-34 (R520): not in a tab, also if the game has just been installed from it', async ({
    page,
  }) => {
    await atCode(page);
    await wait(page);
    await expect(askLine(page)).toHaveCount(0);

    await offerInstall(page);
    await tellInstalled(page);
    await wait(page);
    await expect(askLine(page)).toHaveCount(0);
  });

  test('E09-REQ-34 (R520): not in Safari on an iPhone', async ({ page }) => {
    await asIos(page);
    await atCode(page);
    await wait(page);
    await expect(askLine(page)).toHaveCount(0);
  });

  for (const [width, height] of SIZES) {
    test(`E09-REQ-35 (R520): at ${width}×${height}, with and without less motion, nothing is cut nor scrolls sideways`, {
      tag: '@desktop',
    }, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await asInstalled(page);
      for (const reducedMotion of ['no-preference', 'reduce'] as const) {
        await page.emulateMedia({ reducedMotion });
        await atCode(page);
        await expectLine(page);
        await expectUncut(askLine(page));
        const widths = (await linesOfText(page.locator('form'), LABELS.askForCode)).map(
          ({ width: wide }) => wide,
        );
        expect(Math.min(...widths), 'no line is left with its last words').toBeGreaterThan(
          Math.max(...widths) / 2,
        );
        await expectWholeWords(askLine(page));
        await expectRoom(page);
        expect(await sidewaysScroll(page)).toBeLessThanOrEqual(0);
        expect(await movingIn(askLine(page))).toBe(0);
        await askLine(page).scrollIntoViewIfNeeded();
        await expectInSight(askLine(page));
        await button(page, LABELS.enter).scrollIntoViewIfNeeded();
        await expectInSight(button(page, LABELS.enter));
      }
    });
  }
});

test.describe('the session of the installed game (R521)', () => {
  test('E09-REQ-35, E09-REQ-36 (R521): it opens in Casa without a code or a PIN, and nothing that is sent says that it is installed', async ({
    page,
  }) => {
    await asInstalled(page);
    const requests: string[] = [];
    page.on('request', async (request) => {
      if (!new URL(request.url()).pathname.startsWith('/api/')) return;
      const headers = JSON.stringify(await request.allHeaders().catch(() => ({})));
      requests.push([request.url(), headers, request.postData()].join('\n'));
    });
    await enter(page);
    const { posts } = requestsOf(page);

    await page.goto('/');

    await expectBar(page, 'Casa');
    await expect(codeField(page)).toHaveCount(0);
    await expect(button(page, LABELS.erase)).toHaveCount(0);
    await wait(page);
    expect(posts()).toEqual([]);
    expect(requests.length, 'control').toBeGreaterThan(0);
    expect(requests.filter((text) => /instal|standalone/i.test(text))).toEqual([]);
  });

  test('E09-REQ-36 (R521): with news, first «Mientras no estabas»', async ({ page }) => {
    await asInstalled(page);
    await enter(page);
    giveFacts([{ type: 'visit.made', actor: GIL, owner: NOA, pet: BROTE }]);

    await page.goto('/');

    await expect(summary(page)).toBeVisible();
    await touchReady(page);
    await okayAway(page).click();
    await expectCasa(page);
  });
});

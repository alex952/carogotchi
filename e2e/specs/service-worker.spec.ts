/**
 * Story 9.2: the installed game opens by itself, updates and says that there is no connection. Rules R482
 * to R526 and the list of tests are in `apps/api/test/CONTRACTS-9.2.md`; the steps, in
 * `support/service-worker.ts`. Only the built output has a service worker:
 *
 *   E2E_TARGET=preview pnpm --filter @caromagotchi/e2e exec playwright test specs/service-worker.spec.ts
 *
 * What the worker does with each request is in `apps/api/test/node/install/worker.test.ts`.
 */
import { cacheNameOf, readWorker } from '../../apps/web/scripts/sw/build-line.ts';
import { ADOPT, adoptButton, CARE, LIST, retry, said } from '../support/adoption';
import {
  alterNext,
  backpackTab,
  carodexTab,
  clanTab,
  expectBar,
  expectNoBar,
  FIRST,
  homeTab,
  itemSheet,
  newsTab,
  openSheet,
  type Tab,
  tabsReady,
  wallTab,
  winNext,
  wonText,
} from '../support/backpack';
import { careKey } from '../support/care';
import { freshClanAdmin } from '../support/clan';
import { useOwnAddress } from '../support/client';
import {
  adult,
  allPetsButton,
  alt,
  askToRest,
  choose,
  closeAllPets,
  expectPressed,
  openAllPets,
  question,
  refuseRest,
} from '../support/collection';
import {
  addFamily,
  addMembers,
  forgetFacts,
  giveFacts,
  giveItems,
  givePets,
  giveStreak,
  markAsSeen,
  removeFamily,
  SPECIES,
  takePetAway,
} from '../support/database';
import { CATALOGUE, later, prizeReady } from '../support/eggs';
import {
  codeField,
  FIRST_VISIT,
  home,
  profile,
  redeemCode,
  signOut,
  typePin,
  watchConsole,
} from '../support/entry';
import { expectDisabledStyle, expectOfflineBand, offlineBand } from '../support/entry-notices';
import { nameField, openMe, scrollDown, scrollTop } from '../support/families';
import {
  closeButton as closeName,
  headerName,
  sheetName as petNameField,
  saveButton as saveName,
} from '../support/growth-names';
import {
  asIos,
  installCard,
  installKey,
  offerInstall,
  openedOn,
  tellInstalled,
  touchReady,
} from '../support/install';
import { LABELS } from '../support/labels';
import { builtOutput } from '../support/local-server.ts';
import { loseAnswers } from '../support/pin-session';
import { holdOne } from '../support/scene-states';
import {
  cacheOf,
  cachesOf,
  comeBack,
  countLoads,
  type Deployments,
  deployShown,
  deployTest,
  reloadUntilGone,
  waitForDeploy,
  waitForWorker,
  watchApi,
  withRegister,
  workerState,
} from '../support/service-worker.ts';
import {
  altering,
  back,
  card,
  clanReady,
  enter,
  FAMILY,
  GIL,
  NOA,
  openClan,
  PIN,
  requestsOf,
  sick,
  VISIT,
  visitMain,
  well,
} from '../support/social';
import { expect, type Page, test } from '../support/test';
import { closeCareSheet, FOOD, openCareSheet, useButton } from '../support/use-items';
import { entries, seeMore } from '../support/wall';
import { atPin, okayAway, summary } from '../support/while-away';

// The only file in which a service worker is allowed.
test.use({ serviceWorkers: 'allow' });
deployTest.use({ serviceWorkers: 'allow' });

test.skip(!!process.env.E2E_BASE_URL, 'needs the local operator secret and a local database');

const [BROTE, MUSGO, BRISA] = ['Brote', 'Musgo', 'Brisa'];
const LOGIN = '/api/session/login';

test.beforeEach(async ({ context, request, baseURL }) => {
  await useOwnAddress(context, baseURL as string);
  // Starts the Clan on an empty database.
  await freshClanAdmin(request, baseURL as string);
  addFamily(FAMILY.name, FAMILY.code);
  addMembers(FAMILY.name, [NOA, GIL], PIN);
  forgetFacts();
  givePets(NOA, [well(BROTE), well(MUSGO)]);
  givePets(GIL, [sick(BRISA)]);
});
test.afterEach(() => removeFamily(FAMILY.name));

/* ---------- Steps ---------- */

/** Long enough for what must not come to have come. */
const wait = (page: Page) => page.waitForTimeout(500);

/** The first visit, with the worker in charge. */
async function atCode(page: Page) {
  await page.goto('/');
  await expect(codeField(page)).toBeVisible();
  await waitForWorker(page);
}

/** Casa of Noa, with the worker in charge. */
async function atCasa(page: Page) {
  await enter(page);
  await waitForWorker(page);
}

const setOffline = (page: Page, isOffline: boolean) => page.context().setOffline(isOffline);

/** The loading screen without connection: of the game, and with nothing of anybody (R512). */
async function expectShell(page: Page) {
  await expectOfflineBand(page);
  await expect(page.getByText(LABELS.actionFailed).first()).toBeVisible();
  await expect(retry(page)).toBeVisible();
  await expectNoBar(page);
  await expect(codeField(page)).toHaveCount(0);
  await expect(home(page)).toHaveCount(0);
  await expect(page).toHaveTitle('Caromagotchi');
  const text = await page.locator('body').innerText();
  for (const name of [FAMILY.name, NOA, GIL, BROTE, MUSGO, BRISA]) expect(text).not.toContain(name);
}

/** What has reached the server with that method, by its path without its query. */
const arrived = ({ arrivals }: Deployments, method: string, path: RegExp) =>
  arrivals.filter((one) => one.method === method && path.test(one.path.split('?')[0] as string));
/** What the page asks before it reloads (R535). */
const HEALTH = '**/api/health';
const delayHealth = (page: Page, ms: number) =>
  page.route(HEALTH, async (route) => {
    await new Promise((done) => setTimeout(done, ms));
    await route.continue();
  });
/**
 * The page as it is every 50 ms, told through the console: while a navigation waits for its answer,
 * Playwright asks the page for nothing.
 */
async function watchOldPage(page: Page) {
  const seen: { inert: boolean; title: string | null; focused: string; loading: boolean }[] = [];
  page.on('console', async (message) => {
    const [, told] = /^seen (.*)$/.exec(message.text()) ?? [];
    if (told) seen.push(JSON.parse(told));
  });
  await page.evaluate((loading) => {
    setInterval(() => {
      const { inert } = document.documentElement;
      const title = document.querySelector('h1')?.textContent ?? null;
      const focused = document.activeElement?.tagName ?? '';
      const words = document.body.textContent ?? '';
      const now = { inert, title, focused, loading: words.includes(loading) };
      console.debug(`seen ${JSON.stringify(now)}`);
    }, 50);
  }, LABELS.loading);
  return seen;
}
/**
 * The loading screen of a network that never answers, painted some 4 s after the navigation began. The
 * words can be in the document with nothing on the screen: a style sheet that does not come holds all of
 * it up (R514).
 */
async function expectPaintedAtFour(page: Page) {
  await expect(page.getByText(LABELS.loading)).toBeVisible();
  await expect(page.getByRole('main').locator('svg').first(), 'the egg').toBeVisible();
  const painted = () =>
    page.evaluate(() => performance.getEntriesByName('first-contentful-paint')[0]?.startTime);
  await expect.poll(painted, { message: 'something is painted' }).toBeGreaterThanOrEqual(3900);
  expect(await painted()).toBeLessThan(4800);
  await expect(offlineBand(page), 'there is connection').toHaveCount(0);
}
const workerAsked = (deployments: Deployments) => arrived(deployments, 'GET', /^\/sw\.js$/).length;

/**
 * A new version takes over as the person comes back, and the page is still of the one before. From then
 * on `comeBack` reloads, if it may.
 */
async function publish(page: Page, deployments: Deployments, letter: string) {
  const loads = countLoads(page);
  deployments.deploy({ letter });
  await comeBack(page);
  await waitForDeploy(page, letter);
  await loads.expect(0);
}

/** One care with «Baño», from the touch to its answer. */
async function care(page: Page) {
  const answer = page.waitForResponse((one) => /\/care$/.test(new URL(one.url()).pathname));
  await careKey(page, 'clean').click();
  expect((await answer).status()).toBe(200);
  await wait(page);
}

/* ---------- In the built output ---------- */

test.describe('in the built output', () => {
  test.skip(!builtOutput, 'only the built output has a service worker');

  // E09-REQ-25, E09-REQ-33, E09-REQ-38 (R495, R500).
  test('el service worker no guarda ni sirve respuestas de `/api`', { tag: '@ci' }, async ({
    page,
  }) => {
    await atCasa(page);
    const answers = watchApi(page);
    // Casa reads again, now with the worker in charge from the start.
    await page.reload();
    await expect(home(page)).toBeVisible();

    const statuses = await page.evaluate(async () => {
      const ask = async (path: string) =>
        (await fetch(path, { headers: { 'x-refresh': 'auto' } })).status;
      return [await ask('/api/me'), await ask('/api/health')];
    });

    expect(statuses).toEqual([200, 200]);
    await expect
      .poll(() => answers.map(({ path }) => path))
      .toEqual(expect.arrayContaining(['/api/me', '/api/health', LIST]));
    expect(answers.filter(({ fromWorker }) => fromWorker)).toEqual([]);
    const kept = Object.values(await cachesOf(page)).flat();
    expect(kept.length, 'control').toBeGreaterThan(0);
    expect(kept.filter((path) => /^\/api(\/|$|\?)/.test(path))).toEqual([]);
  });

  // E09-REQ-32, E09-REQ-39 (R512).
  test('la aplicación abre sin red y muestra la banda', { tag: '@ci' }, async ({ page }) => {
    await atCode(page);

    await setOffline(page, true);
    await page.reload();
    await expectShell(page);

    await setOffline(page, false);
    await expect(codeField(page), 'it goes on by itself').toBeVisible();
    await expect(offlineBand(page)).toHaveCount(0);
  });

  test('E09-REQ-21, E09-REQ-30 (R482, R483, R485): `/sw.js` comes with its headers, is registered for the whole site and leaves no error in the console', async ({
    page,
    request,
  }) => {
    const watch = watchConsole(page);
    watch.expect401(...FIRST_VISIT);
    const opened = await page.goto('/');
    const policy = opened?.headers()['content-security-policy'];
    expect(policy, 'control').toContain("default-src 'self'");
    expect(policy).not.toContain('worker-src');

    const answer = await request.get('/sw.js');
    expect(answer.status()).toBe(200);
    expect(answer.headers()).toMatchObject({
      'cache-control': 'no-cache',
      'service-worker-allowed': '/',
      'content-security-policy': policy,
      'referrer-policy': 'same-origin',
      'x-content-type-options': 'nosniff',
    });
    expect(answer.headers()['content-type']).toMatch(/^text\/javascript\b/);
    const { build } = readWorker(await answer.text());
    expect(build.version).toMatch(/^[0-9a-f]{12}$/);
    expect(build.disabled).toBe(false);

    await waitForWorker(page);
    const registered = await page.evaluate(async () =>
      (await navigator.serviceWorker.getRegistrations()).map(({ scope, active }) => [
        new URL(scope).pathname,
        new URL(active?.scriptURL ?? '').pathname,
      ]),
    );
    expect(registered).toEqual([['/', '/sw.js']]);
    await page.reload();
    await expect(codeField(page)).toBeVisible();
    await wait(page);
    expect(watch.errors).toEqual([]);

    await setOffline(page, true);
    await page.reload();
    await expectShell(page);
    // What the browser says of each read that has no connection is not of the policy nor of the game.
    expect(watch.errors.filter((text) => !text.includes('net::ERR_'))).toEqual([]);
  });

  test('E09-REQ-23, E09-REQ-24, E09-REQ-37, E09-REQ-40 (R484, R487, R488, R493, R503): the first load is controlled without reloading, and its one cache has the whole game', async ({
    page,
    request,
  }) => {
    const loads = countLoads(page);
    await atCode(page);
    await loads.expect(1);
    const { build } = readWorker(await (await request.get('/sw.js')).text());

    expect(await cachesOf(page)).toEqual({ [cacheNameOf(build.version)]: [...build.precache] });

    const list = build.precache;
    expect(list).toEqual(
      expect.arrayContaining([
        '/',
        '/manifest.webmanifest',
        '/icons/icon-192.png',
        '/icons/icon-512.png',
        '/icons/icon-maskable-512.png',
        '/icons/apple-touch-icon-180.png',
        '/sprites/sprites.css',
      ]),
    );
    expect(list.filter((path) => /\.woff2?$/.test(path))).toHaveLength(3);
    for (const path of ['/index.html', '/_headers', '/sw.js']) expect(list).not.toContain(path);
    const loaded = await page.evaluate(() =>
      performance
        .getEntriesByType('resource')
        .map(({ name }) => new URL(name))
        .filter(({ origin }) => origin === location.origin)
        .map(({ pathname }) => pathname),
    );
    const ofTheGame = loaded.filter((path) => path !== '/sw.js' && !path.startsWith('/api/'));
    expect(ofTheGame.length, 'control').toBeGreaterThan(0);
    expect(ofTheGame.filter((path) => !list.includes(path))).toEqual([]);

    // The first worker of a page is not a change.
    // Before the command: the two would write in the database at once.
    markAsSeen(NOA);
    await redeemCode(page, FAMILY.code);
    await profile(page, NOA).click();
    await typePin(page, PIN);
    await expect(home(page)).toBeVisible();
    await wait(page);
    await comeBack(page);
    await wait(page);
    await comeBack(page);
    await loads.expect(1);
  });

  for (const how of ['absent', 'undefined', 'rejects', 'update rejects'] as const) {
    test(`E09-REQ-22 (R486, R523): with \`serviceWorker\` «${how}» the game is the same, and nobody is told`, async ({
      page,
    }) => {
      const watch = watchConsole(page);
      watch.expect401(...FIRST_VISIT);
      const logged: string[] = [];
      page.on('console', (entry) => logged.push(entry.text()));
      if (how === 'update rejects') {
        await page.addInitScript(() => {
          ServiceWorkerRegistration.prototype.update = () =>
            Promise.reject(new TypeError('invented'));
        });
      } else {
        await withRegister(page, how);
      }
      await enter(page);
      if (how === 'update rejects') await waitForWorker(page);
      else if (how !== 'absent') expect((await workerState(page)).registrations).toBe(0);
      const loads = countLoads(page);
      const { posts } = requestsOf(page);

      await care(page);
      await comeBack(page);
      await wait(page);
      await comeBack(page);

      await loads.expect(0);
      await expect(home(page)).toBeVisible();
      expect(posts().map(({ path }) => path.split('/').at(-1))).toEqual(['care']);
      expect(watch.errors).toEqual([]);
      expect(logged.filter((text) => /worker|sw\.js|invented|refused/i.test(text))).toEqual([]);
    });
  }

  test('E09-REQ-28 (R497, R499): an asset that does not exist is not kept', async ({ page }) => {
    await atCode(page);
    const before = await cachesOf(page);

    const answer = await page.evaluate(async () => {
      const { status, headers } = await fetch('/assets/none-1a2b3c4d.js');
      return { status, type: headers.get('content-type') };
    });

    expect(answer.status, 'control: it gives the page').toBe(200);
    expect(answer.type).toMatch(/^text\/html/);
    await wait(page);
    expect(await cachesOf(page)).toEqual(before);
  });

  test('E09-REQ-25 (R495): `/api/none` in the address bar is of the Worker and, without connection, of the browser', async ({
    page,
  }) => {
    await atCode(page);

    const answer = await page.goto('/api/none');
    expect(answer?.status()).toBe(404);
    expect(answer?.fromServiceWorker()).toBe(false);

    await setOffline(page, true);
    await expect(page.goto('/api/none')).rejects.toThrow(/ERR_INTERNET_DISCONNECTED/);
  });

  test('E09-REQ-32, E09-REQ-33, E09-REQ-36 (R512, R521): with a session, without connection nothing of anybody is seen; with it back, Casa', async ({
    page,
  }) => {
    await atCasa(page);
    await setOffline(page, true);
    await page.reload();
    await expectShell(page);

    await setOffline(page, false);

    await expectBar(page, 'Casa');
    await expect(home(page)).toBeVisible();
    await expect(offlineBand(page)).toHaveCount(0);
  });

  test('E09-REQ-32 (R512): any address of the game opens without connection', async ({ page }) => {
    await atCode(page);
    await setOffline(page, true);

    for (const path of ['/anything', '/?from=icon']) {
      await page.goto(path);
      await expectShell(page);
    }
  });

  const TABS = [
    ['Casa', homeTab],
    ['Mochila', backpackTab],
    ['Clan', clanTab],
    ['Muro', wallTab],
    ['Carodex', carodexTab],
  ] as const satisfies readonly (readonly [Tab, (page: Page) => unknown])[];

  test('E09-REQ-32 (R513): with the game open, each tab has the band, and what it writes is off', async ({
    page,
  }) => {
    await atCasa(page);
    // Each one has been read once.
    for (const [name, tab] of [...TABS.slice(1), TABS[0]]) {
      await tab(page).click();
      await expectBar(page, name);
      await page.waitForLoadState('networkidle');
      await tabsReady(page);
    }
    const { posts } = requestsOf(page);

    await setOffline(page, true);
    await expectOfflineBand(page);
    await expectDisabledStyle(careKey(page, 'clean'));
    await careKey(page, 'clean').click({ force: true });
    for (const [name, tab] of TABS.slice(1)) {
      await tab(page).click();
      await expectBar(page, name);
      await expectOfflineBand(page);
      await tabsReady(page);
    }
    await homeTab(page).click();
    await expect(home(page)).toBeVisible();
    await setOffline(page, false);

    await expect(offlineBand(page)).toHaveCount(0);
    await expect(careKey(page, 'clean')).not.toHaveAttribute('aria-disabled', 'true');
    await wait(page);
    expect(posts(), 'nothing has waited for the connection').toEqual([]);
  });

  test('E09-REQ-32 (R512): the loading screen without connection is whole: the egg, the styles and the letters', async ({
    page,
  }) => {
    await atCode(page);
    await setOffline(page, true);
    await page.reload();
    await expectShell(page);

    const egg = page.getByRole('main').locator('svg').first();
    await expect(egg).toBeVisible();
    const box = await egg.boundingBox();
    expect(Math.min(box?.width ?? 0, box?.height ?? 0)).toBeGreaterThan(40);
    expect(await egg.locator('rect, path').count(), 'it is drawn').toBeGreaterThan(10);
    const painted = await page.evaluate(async () => {
      await document.fonts.ready;
      return {
        letters: [...document.fonts].filter(({ status }) => status === 'loaded').length,
        failed: [...document.fonts].filter(({ status }) => status === 'error').length,
        sheets: [...document.styleSheets].map(({ cssRules }) => cssRules.length > 0),
      };
    });
    expect(painted.letters).toBeGreaterThan(0);
    expect(painted.failed).toBe(0);
    expect(painted.sheets).toEqual([true, true]);
  });

  test('E09-REQ-32 (R513): without connection each tab keeps what it had, with what it writes off, and nothing fails', async ({
    page,
  }) => {
    giveItems(NOA, { [FIRST.id]: 2 });
    giveFacts(
      Array.from({ length: 25 }, () => ({
        type: 'visit.made' as const,
        actor: GIL,
        owner: NOA,
        pet: BROTE,
      })),
    );
    await atCasa(page);
    for (const [name, tab] of [...TABS.slice(1), TABS[0]]) {
      await tab(page).click();
      await expectBar(page, name);
      await page.waitForLoadState('networkidle');
      await tabsReady(page);
    }
    await setOffline(page, true);
    await expectOfflineBand(page);
    const nothingFailed = () => expect(page.getByText(LABELS.actionFailed)).toHaveCount(0);

    for (const key of ['feed', 'clean', 'play'] as const) {
      await expectDisabledStyle(careKey(page, key));
    }
    await expectPressed(page, alt(BROTE, 'está bien', 'cría'));
    await nothingFailed();

    await backpackTab(page).click();
    await openSheet(page, FIRST, 2);
    await expectDisabledStyle(useButton(page, FIRST));
    await nothingFailed();
    await page.keyboard.press('Escape');
    await expect(itemSheet(page, FIRST)).toHaveCount(0);
    await tabsReady(page);

    await clanTab(page).click();
    await expect(card(page, BRISA, GIL)).toBeVisible();
    await nothingFailed();

    await wallTab(page).click();
    await expect(entries(page)).toHaveCount(20);
    await expect(seeMore(page)).toBeDisabled();
    await nothingFailed();

    await carodexTab(page).click();
    const nameOfSpecies = CATALOGUE.find(({ id }) => id === SPECIES.id)?.name ?? 'none';
    await expect(
      page.getByRole('button', { name: new RegExp(nameOfSpecies) }).first(),
    ).toBeVisible();
    await nothingFailed();
    await setOffline(page, false);
  });

  test('E09-REQ-32 (R512): opened again without connection from each tab, it is the same screen', async ({
    page,
  }) => {
    test.slow();
    await atCasa(page);
    for (const [name, tab] of TABS) {
      await tab(page).click();
      await expectBar(page, name);
      await setOffline(page, true);
      await page.reload();
      await expectShell(page);
      await setOffline(page, false);
      await expectBar(page, 'Casa');
      await tabsReady(page);
    }
  });

  test('E09-REQ-33, E09-REQ-40 (R522; INV-6): the cache has nothing of anybody, and «Salir» and another profile change nothing in it', async ({
    page,
  }) => {
    await atCasa(page);
    const before = await cachesOf(page);
    const holding = () =>
      page.evaluate(
        async (names) => {
          const found: string[] = [];
          for (const name of await caches.keys()) {
            const cache = await caches.open(name);
            for (const request of await cache.keys()) {
              const text = await (await cache.match(request))?.text();
              if (names.some((one) => text?.includes(one))) found.push(request.url);
            }
          }
          const databases = (await indexedDB.databases()).map((one) => one.name);
          const keys = [...Object.keys(localStorage), ...Object.keys(sessionStorage)];
          const ofTheWorker = keys.filter((key) => /worker|version|reload|deploy|^sw/i.test(key));
          return { found, databases, ofTheWorker };
        },
        [FAMILY.name, FAMILY.code, NOA, GIL],
      );
    const nothing = { found: [], databases: [], ofTheWorker: [] };
    expect(await holding()).toEqual(nothing);

    await signOut(page);
    await expect(profile(page, GIL)).toBeVisible();
    expect(await cachesOf(page)).toEqual(before);

    markAsSeen(GIL);
    await profile(page, GIL).click();
    await typePin(page, PIN);
    await expect(home(page)).toBeVisible();
    await wait(page);
    expect(await cachesOf(page)).toEqual(before);
    expect(await holding()).toEqual(nothing);
  });
});

/* ---------- With deploys ---------- */

deployTest.describe('with deploys', () => {
  deployTest.skip(!builtOutput, 'only the built output has a service worker');

  deployTest(
    'E09-REQ-27 (R496, R497): with connection an opening asks the network for the page, and not for what has a hash',
    async ({ page, deployments }) => {
      await atCode(page);
      // The browser looks for a new worker a little after each navigation.
      await page.waitForTimeout(1500);
      const before = deployments.arrivals.length;

      await page.reload();
      await expect(codeField(page)).toBeVisible();

      const asked = deployments.arrivals.slice(before);
      expect(asked.filter(({ navigation }) => navigation)).toHaveLength(1);
      expect(asked.filter(({ path }) => path.startsWith('/assets/'))).toEqual([]);
    },
  );

  deployTest(
    'E09-REQ-25 (R500, R513): a command and a login reach the server once each, also refused or with its answer lost',
    async ({ page, deployments }) => {
      const logins = () => arrived(deployments, 'POST', /\/session\/login$/).length;
      /** Every occasion on which something could be sent again. */
      const settle = async () => {
        await setOffline(page, true);
        await expectOfflineBand(page);
        await setOffline(page, false);
        await expect(offlineBand(page)).toHaveCount(0);
        await comeBack(page);
        await page.waitForTimeout(1500);
      };
      markAsSeen(NOA);
      await atPin(page, NOA, FAMILY.code);
      await waitForWorker(page);

      await typePin(page, '9182');
      await expect(page.getByText(LABELS.wrongPin).first()).toBeVisible();
      await settle();
      expect(logins(), 'refused').toBe(1);

      // The server deals with it and the page never learns the answer.
      await loseAnswers(page, LOGIN);
      await typePin(page, '9182');
      await expect(page.getByText(LABELS.actionFailed).first()).toBeVisible();
      await settle();
      expect(logins(), 'with its answer lost').toBe(2);
      await page.unroute(`**${LOGIN}`);

      // Cut before it leaves.
      const held = await holdOne(page, LOGIN);
      await typePin(page, '9182');
      await held.reached;
      await setOffline(page, true);
      held.release();
      await expect(page.getByText(LABELS.actionFailed).first()).toBeVisible();
      await settle();
      expect(logins(), 'cut').toBe(2);

      await typePin(page, PIN);
      await expect(home(page)).toBeVisible();
      await wait(page);
      await care(page);
      await settle();
      expect(logins()).toBe(3);
      expect(arrived(deployments, 'POST', /\/care$/)).toHaveLength(1);
    },
  );

  deployTest(
    'E09-REQ-26 (R496, R514): a navigation without an answer opens at 4 s, and says that it is waiting',
    async ({ page, deployments }) => {
      await atCode(page);
      // Nor do the reads of the game get one.
      await page.route('**/api/**', () => {});
      const loads = countLoads(page);
      // The style sheet without a hash in its name holds up what is painted as much as the page.
      deployments.hold(({ navigation, path }) => navigation || path === '/sprites/sprites.css');
      const from = Date.now();
      const opening = page.goto('/', { waitUntil: 'domcontentloaded' });
      opening.catch(() => {});

      await page.waitForTimeout(3500);
      expect(loads.now(), 'it still waits').toBe(0);
      await opening;

      expect(Date.now() - from).toBeGreaterThanOrEqual(3900);
      expect(Date.now() - from).toBeLessThan(8000);
      await expectPaintedAtFour(page);
    },
  );

  deployTest(
    'E09-REQ-26, E09-REQ-27, E09-REQ-32 (R514, R545): on a network that never answers anything the egg and «Un momento…» are painted at 4 s, and the page keeps the files of its version when the network comes back with another one',
    async ({ page, deployments }) => {
      await atCasa(page);
      // The browser looks for a new worker a little after each navigation.
      await page.waitForTimeout(1500);
      const before = deployments.arrivals.length;
      deployments.hold(() => true);
      const files = () =>
        deployments.arrivals
          .slice(before)
          .map(({ path }) => path)
          .filter((path) => /^\/(assets|sprites|icons|manifest)/.test(path));
      await page.goto('/', { waitUntil: 'domcontentloaded' });

      await expectPaintedAtFour(page);
      expect(files()).toEqual([]);

      deployments.deploy({ letter: 'a' });
      deployments.hold(undefined);
      // The browser may send the reads that have been cut again by itself.
      await expect(home(page).or(retry(page))).toBeVisible();
      if (await retry(page).isVisible()) await retry(page).click();
      await expectBar(page, 'Casa');
      await expectPressed(page, alt(BROTE, 'está bien', 'cría'));
      await wait(page);
      expect(await deployShown(page), 'control: the page is of the cache').toBeNull();
      expect(files()).toEqual([]);
    },
  );

  deployTest(
    'E09-REQ-24, E09-REQ-29, E09-REQ-40, E09-REQ-42 (R493, R494, R502 to R504, R509, R510): the first return changes the cache, and the second one reloads, once, without a word, on the first Carogotchi',
    async ({ page, deployments }) => {
      await atCasa(page);
      await choose(page, alt(MUSGO, 'está bien', 'cría'));
      const loads = countLoads(page);

      for (const [at, letter] of ['a', 'b'].entries()) {
        await publish(page, deployments, letter);
        await loads.expect(at);
        expect(await deployShown(page)).toBe(at ? 'a' : null);
        await expect(page.getByRole('dialog')).toHaveCount(0);

        await comeBack(page);

        await loads.expect(at + 1);
        await expectBar(page, 'Casa');
        await expectPressed(page, alt(BROTE, 'está bien', 'cría'));
        expect(await deployShown(page)).toBe(letter);
        expect(Object.keys(await cachesOf(page))).toEqual([cacheOf(letter)]);
        await expect(page.getByRole('dialog')).toHaveCount(0);

        // And no more until there is another one.
        for (let times = 0; times < 2; times += 1) {
          await comeBack(page);
          await wait(page);
        }
        await loads.expect(at + 1);
      }
    },
  );

  deployTest(
    'E09-REQ-42 (R503, R510): if the page came already new from the network, there is one reload and no more',
    async ({ page, deployments }) => {
      await atCasa(page);
      deployments.deploy({ letter: 'a' });
      await page.goto('/');
      await expectBar(page, 'Casa');
      expect(await deployShown(page), 'an opening is always of the network').toBe('a');
      await waitForDeploy(page, 'a');
      const loads = countLoads(page);
      await loads.expect(0);

      await comeBack(page);
      await loads.expect(1);
      await expectBar(page, 'Casa');
      await comeBack(page);
      await wait(page);
      await comeBack(page);
      await loads.expect(1);
    },
  );

  deployTest(
    'E09-REQ-29, E09-REQ-42 (R508, D-E09-13): `focus` and `online` neither look for a version nor reload',
    async ({ page, deployments }) => {
      await atCasa(page);
      const loads = countLoads(page);
      const focusAndOnline = async () => {
        await page.evaluate(() => window.dispatchEvent(new Event('focus')));
        await setOffline(page, true);
        await expectOfflineBand(page);
        await setOffline(page, false);
        await expect(offlineBand(page)).toHaveCount(0);
        await page.waitForTimeout(1000);
      };
      // The browser looks for a new worker a little after each navigation.
      await page.waitForTimeout(1500);
      const asked = workerAsked(deployments);
      await focusAndOnline();
      expect(workerAsked(deployments)).toBe(asked);

      await publish(page, deployments, 'a');
      expect(workerAsked(deployments), 'control').toBeGreaterThan(asked);
      await focusAndOnline();
      await loads.expect(0);

      await comeBack(page);
      await loads.expect(1);
    },
  );

  deployTest(
    'E09-REQ-29 (R502): each return looks for a version once, and the one that reloads does not',
    async ({ page, deployments }) => {
      let looks = 0;
      await page.exposeFunction('looked', () => {
        looks += 1;
      });
      await page.addInitScript(() => {
        const update = ServiceWorkerRegistration.prototype.update;
        ServiceWorkerRegistration.prototype.update = function (this: ServiceWorkerRegistration) {
          (window as unknown as { looked: () => void }).looked();
          return update.call(this);
        };
      });
      await atCasa(page);
      expect(looks, 'opening is not coming back').toBe(0);
      await comeBack(page);
      await expect.poll(() => looks).toBe(1);

      await publish(page, deployments, 'a');
      expect(looks).toBe(2);
      const loads = countLoads(page);
      await comeBack(page);
      await loads.expect(1);
      expect(looks).toBe(2);
      await expectBar(page, 'Casa');
      await comeBack(page);
      await expect.poll(() => looks).toBe(3);
    },
  );

  deployTest(
    'E09-REQ-42 (R509): what the reload loses is what any opening does: the mark of Mochila, what Casa had said and the scroll',
    async ({ page, deployments }) => {
      await page.setViewportSize({ width: 360, height: 480 });
      await atCasa(page);
      await publish(page, deployments, 'a');
      await winNext(page, CARE, FIRST);
      await careKey(page, 'clean').click();
      await expect(said(page, wonText(FIRST))).toBeVisible();
      await expect(said(page, wonText(FIRST))).toHaveCount(0, { timeout: 8000 });
      await expect(newsTab(page)).toBeVisible();
      await headerName(page, BROTE).click();
      await petNameField(page).fill('Brote Dos');
      await saveName(page).click();
      const saved = said(page, LABELS.saved);
      await expect(saved).toBeVisible();
      await scrollDown(page);
      expect(await scrollTop(page), 'control').toBeGreaterThan(0);
      const loads = countLoads(page);
      await expect(saved, 'control').toBeVisible();

      await comeBack(page);

      await loads.expect(1);
      await expectBar(page, 'Casa');
      await expect(backpackTab(page), 'without the mark').toBeVisible();
      await expect(newsTab(page)).toHaveCount(0);
      await expect(saved).toHaveCount(0);
      await expect.poll(() => scrollTop(page)).toBe(0);
    },
  );

  deployTest(
    'E09-REQ-29 (R511; AD-19): a shell of before works with an API that says more, and then changes',
    async ({ page, deployments }) => {
      await atCasa(page);
      await publish(page, deployments, 'a');
      const more = (body: object) => ({ ...body, later: { of: 'another version' } });
      // `Me` too (R537), which a page reads again each time that the person comes back.
      await altering(page, '/api/**', more);
      await alterNext(page, CARE, more);

      await care(page);
      await expect(page.getByText(LABELS.actionFailed)).toHaveCount(0);
      await openClan(page);
      await comeBack(page);
      await clanReady(page);
      await homeTab(page).click();
      await expect(home(page)).toBeVisible();
      await wait(page);
      expect(await deployShown(page), 'control').toBeNull();

      const loads = countLoads(page);
      await comeBack(page);
      await loads.expect(1);
      await expectBar(page, 'Casa');
      expect(await deployShown(page)).toBe('a');
    },
  );

  deployTest(
    'E09-REQ-29 (R511, AD-44): a shell that is newer than the API says «No ha podido ser» with «Reintentar», without reloading again',
    async ({ page, deployments }) => {
      await atCasa(page);
      await publish(page, deployments, 'a');
      // What an API of before would lack.
      await altering(page, `${LIST}*`, () => ({}));
      const loads = countLoads(page);
      await comeBack(page);
      await loads.expect(1);

      await expect(page.getByText(LABELS.actionFailed).first()).toBeVisible();
      await expect(retry(page)).toBeVisible();
      await comeBack(page);
      await loads.expect(1);

      await page.unroute(`**${LIST}*`);
      await retry(page).click();
      await expectBar(page, 'Casa');
      await expect(home(page)).toBeVisible();
      await loads.expect(1);
    },
  );

  deployTest(
    'E09-REQ-42, E09-REQ-43 (R507, R529): a `POST` that the web gives up as its screen closes does not hold it',
    async ({ page, deployments }) => {
      takePetAway(NOA);
      await atCasa(page);
      await publish(page, deployments, 'a');
      const held = await holdOne(page, ADOPT);
      const loads = countLoads(page);
      await adoptButton(page).click();
      await held.reached;
      await comeBack(page);
      await loads.expect(0);

      await backpackTab(page).click();
      await expectBar(page, 'Mochila');
      await homeTab(page).click();
      await expect(adoptButton(page)).toBeVisible();
      await comeBack(page);

      await loads.expect(1);
      held.release();
    },
  );

  deployTest(
    'E09-REQ-29, E09-REQ-42, E09-REQ-43 (R502, R504, R509): without a session it changes too, and never reloads: what has been written stays',
    async ({ page, deployments }) => {
      await atCode(page);
      await codeField(page).fill('2525');
      const loads = countLoads(page);

      await publish(page, deployments, 'a');
      await comeBack(page);

      await loads.expect(0);
      await expect(codeField(page)).toHaveValue('2525');
    },
  );

  deployTest(
    'E09-REQ-42, E09-REQ-43 (R502, R504, R509): on any other screen the version changes and nothing is lost; the reload waits for Casa',
    async ({ page, deployments }) => {
      deployTest.slow();
      await atCasa(page);
      await openMe(page);
      await nameField(page).fill('Noa 25 B');
      const loads = countLoads(page);
      await publish(page, deployments, 'a');
      await comeBack(page);
      await loads.expect(0);
      await expect(nameField(page)).toHaveValue('Noa 25 B');
      await back(page).click();
      await expect(home(page)).toBeVisible();
      await touchReady(page);

      for (const [name, tab] of [
        ['Mochila', backpackTab],
        ['Clan', clanTab],
        ['Muro', wallTab],
        ['Carodex', carodexTab],
      ] as const) {
        await tab(page).click();
        await expectBar(page, name);
        await comeBack(page);
        await loads.expect(0);
        await expectBar(page, name);
        await tabsReady(page);
      }
      await homeTab(page).click();
      await expect(home(page)).toBeVisible();
      await loads.expect(0);
      await comeBack(page);
      await loads.expect(1);
      await expectBar(page, 'Casa');
    },
  );

  deployTest(
    'E09-REQ-29 (R537; AD-44): at the PIN too, where nothing reloads: a login whose answer says more opens the game',
    async ({ page, deployments }) => {
      markAsSeen(NOA);
      const more = (body: object) => ({ ...body, later: { of: 'another version' } });
      await altering(page, '/api/**', more);
      await atPin(page, NOA, FAMILY.code);
      await waitForWorker(page);
      await publish(page, deployments, 'a');
      await alterNext(page, LOGIN, (body) => ({
        ...more(body),
        family: more(body.family as object),
      }));

      await typePin(page, PIN);

      await expectBar(page, 'Casa');
      await expect(page.getByText(LABELS.actionFailed)).toHaveCount(0);
    },
  );

  deployTest(
    'E09-REQ-29, E09-REQ-42 (R536): a page that cannot read who is there gets out of it by coming back, once there is a new version',
    async ({ page, deployments }) => {
      await atCasa(page);
      // What only another version would understand.
      await altering(page, '/api/me', () => ({ of: 'another version' }));
      await page.reload();
      await expect(page.getByText(LABELS.actionFailed).first()).toBeVisible();
      await expect(retry(page)).toBeVisible();
      const loads = countLoads(page);
      await comeBack(page);
      await loads.expect(0);
      await publish(page, deployments, 'a');
      await page.unroute('**/api/me');

      await comeBack(page);

      await loads.expect(1);
      await expectBar(page, 'Casa');
      expect(await deployShown(page)).toBe('a');
    },
  );

  deployTest(
    'E09-REQ-42, E09-REQ-43 (R536): not while a login without an answer may have left a session open',
    async ({ page, deployments }) => {
      markAsSeen(NOA);
      await atPin(page, NOA, FAMILY.code);
      await waitForWorker(page);
      await loseAnswers(page, LOGIN);
      await typePin(page, PIN);
      await expect(page.getByText(LABELS.actionFailed).first()).toBeVisible();
      await page.route('**/api/session/logout', (route) => route.abort());
      await back(page).click();
      await expect(page.getByText(LABELS.actionFailed).first()).toBeVisible();
      await expect(codeField(page)).toHaveCount(0);
      const loads = countLoads(page);
      await publish(page, deployments, 'a');

      await comeBack(page);

      await loads.expect(0);
      await expect(retry(page)).toBeVisible();
    },
  );

  deployTest(
    'E09-REQ-42, E09-REQ-43 (R534): from the decision until the new page comes, the old one takes neither touches nor keys and sends nothing, and nothing of it is seen',
    async ({ page, deployments }) => {
      await atCasa(page);
      await publish(page, deployments, 'a');
      const { posts } = requestsOf(page);
      const loads = countLoads(page);
      const me = page.locator('button', { has: page.locator('svg') }).first();
      const box = await me.boundingBox();
      const clean = await careKey(page, 'clean').boundingBox();
      if (!box || !clean) throw new Error('Casa has no buttons');
      // The worker gives its copy at 4 s: until then the old page is on the screen.
      deployments.holdNavigations(true);
      const pages = () => arrived(deployments, 'GET', /^\/$/).length;
      const before = pages();
      const seen = await watchOldPage(page);

      await comeBack(page);
      await expect.poll(pages, { message: 'the new page has been asked for' }).toBe(before + 1);

      await page.mouse.click(clean.x + clean.width / 2, clean.y + clean.height / 2);
      await page.touchscreen.tap(clean.x + clean.width / 2, clean.y + clean.height / 2);
      await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
      for (const key of ['Tab', 'Enter', 'Tab', 'Space', 'a']) await page.keyboard.press(key);
      await wait(page);

      expect(loads.now(), 'control: it is still the old one').toBe(0);
      const after = seen.slice(seen.findIndex(({ inert }) => inert));
      expect(after.length, 'control').toBeGreaterThan(5);
      for (const now of after) {
        expect(now).toEqual({ inert: true, title: 'Casa', focused: 'BODY', loading: false });
      }
      expect(posts()).toEqual([]);
      await loads.expect(1);
      await expectBar(page, 'Casa');
      await wait(page);
      expect(posts()).toEqual([]);
    },
  );

  deployTest(
    'E09-REQ-42, E09-REQ-43 (R534): if the new page does not come, the old one works again and nothing takes its place later',
    async ({ page, deployments }) => {
      await atCasa(page);
      await publish(page, deployments, 'a');
      const loads = countLoads(page);
      // Without a copy the worker waits for as long as it takes (R496, R532).
      await page.evaluate(async () => {
        for (const name of await caches.keys()) await caches.delete(name);
      });
      deployments.holdNavigations(true);
      const seen = await watchOldPage(page);
      const isInert = () => seen.at(-1)?.inert;
      await comeBack(page);
      await expect.poll(isInert).toBe(true);

      await expect.poll(isInert, { timeout: 12_000 }).toBe(false);
      await care(page);
      await loads.expect(0);

      deployments.holdNavigations(false);
      await comeBack(page);
      await loads.expect(1);
      await expectBar(page, 'Casa');
    },
  );

  for (const how of ['cut', '503'] as const) {
    deployTest(
      `E09-REQ-42 (R535): with the network up and the server out of reach (${how}), Casa stays, and the next return tries again`,
      async ({ page, deployments }) => {
        await atCasa(page);
        await publish(page, deployments, 'a');
        const loads = countLoads(page);
        deployments.breakDown(how);

        await comeBack(page);

        await page.waitForTimeout(1500);
        await loads.expect(0);
        await expect(home(page)).toBeVisible();
        await expect(page.getByText(LABELS.actionFailed)).toHaveCount(0);

        deployments.breakDown(undefined);
        await comeBack(page);
        await loads.expect(1);
        await expectBar(page, 'Casa');
      },
    );
  }

  deployTest(
    'E09-REQ-42, E09-REQ-43 (R535): a touch while the server is asked is heard, and the reload waits for the next return',
    async ({ page, deployments }) => {
      await atCasa(page);
      await publish(page, deployments, 'a');
      const loads = countLoads(page);
      await delayHealth(page, 1500);

      await comeBack(page);
      await care(page);

      await page.waitForTimeout(1500);
      await loads.expect(0);
      await page.unroute(HEALTH);
      await comeBack(page);
      await loads.expect(1);
    },
  );

  deployTest(
    'E09-REQ-42 (R535, R349): on another day with news, «Mientras no estabas» waits for the new page and comes with it',
    async ({ page, deployments }) => {
      await atCasa(page);
      await publish(page, deployments, 'a');
      giveFacts([{ type: 'visit.made', actor: GIL, owner: NOA, pet: BROTE }]);
      await page.evaluate(() => {
        const now = Date.now.bind(Date);
        Date.now = () => now() + 86_400_000;
      });
      const loads = countLoads(page);
      // The news come first.
      await delayHealth(page, 1000);
      const news = page.waitForResponse(/\/api\/while-away$/);
      await comeBack(page);
      await news;
      await wait(page);
      await expect(summary(page)).toHaveCount(0);

      await loads.expect(1);
      await expect(summary(page)).toBeVisible();
      expect(await deployShown(page)).toBe('a');
    },
  );

  /** Something that holds the reload of Casa: how it begins, and how it ends. */
  type Hold = (page: Page) => Promise<() => Promise<unknown>>;
  const dialogOpen = async (page: Page) => {
    await openMe(page);
    const offer = await offerInstall(page);
    await installKey(page).click();
    await expect.poll(offer.prompts).toBe(1);
    await back(page).click();
    await expect(home(page)).toBeVisible();
    await touchReady(page);
    return offer;
  };
  const HOLDS: Readonly<Record<string, Hold>> = {
    'a care without its answer (R505, R507)': async (page) => {
      const held = await holdOne(page, CARE);
      await careKey(page, 'clean').click();
      await held.reached;
      return async () => {
        const answer = page.waitForResponse(/\/care$/);
        held.release();
        await (await answer).finished();
      };
    },
    'a visit without its answer, whose screen has closed (R507)': async (page) => {
      const held = await holdOne(page, VISIT);
      await openClan(page);
      await card(page, BRISA, GIL).click();
      await expect(visitMain(page, BRISA)).toBeVisible();
      await held.reached;
      await back(page).click();
      await clanReady(page);
      await homeTab(page).click();
      await expect(home(page)).toBeVisible();
      return async () => {
        const answer = page.waitForResponse(/\/visit$/);
        held.release();
        await (await answer).finished();
      };
    },
    '«Reintentar» on offer (R504, D-E09-24)': async (page) => {
      await page.route(`**${CARE}`, (route) => route.abort(), { times: 1 });
      await careKey(page, 'clean').click();
      await expect(retry(page)).toBeVisible();
      return async () => {
        const answer = page.waitForResponse(/\/care$/);
        await retry(page).click();
        await (await answer).finished();
        await expect(retry(page)).toHaveCount(0);
      };
    },
    'the sheet «Todos» open (R505)': async (page) => {
      await openAllPets(page);
      await touchReady(page);
      return async () => {
        await closeAllPets(page).click();
        await expect(allPetsButton(page)).toBeVisible();
      };
    },
    'the question before resting (R505)': async (page) => {
      await openAllPets(page);
      await touchReady(page);
      await askToRest(page, BROTE);
      return async () => {
        await expect(question(page, BROTE)).toBeVisible();
        await refuseRest(page, BROTE).click();
        await touchReady(page);
        await closeAllPets(page).click();
        await expect(allPetsButton(page)).toBeVisible();
      };
    },
    'a name half written (R505)': async (page) => {
      await headerName(page, BROTE).click();
      await petNameField(page).fill('Brote Dos');
      return async () => {
        await expect(petNameField(page)).toHaveValue('Brote Dos');
        await closeName(page).click();
        await expect(petNameField(page)).toHaveCount(0);
      };
    },
    'the sheet of a care (R505)': async (page) => {
      await openCareSheet(page, 'feed');
      await touchReady(page);
      return () => closeCareSheet(page, 'feed').click();
    },
    'the prize of an egg, as it comes and on the screen (R505)': async (page) => {
      const loads = countLoads(page);
      const answer = page.waitForResponse(/\/care$/);
      await careKey(page, 'clean').click();
      await (await answer).finished();
      // What the care plays is still on the screen.
      await comeBack(page);
      await prizeReady(page);
      await loads.expect(0);
      return async () => {
        await later(page).click();
        await expect(home(page)).toBeVisible();
      };
    },
    'something won that is still being told (R504)': async (page) => {
      await winNext(page, CARE, FIRST);
      await careKey(page, 'clean').click();
      await expect(said(page, wonText(FIRST))).toBeVisible();
      return () => expect(said(page, wonText(FIRST))).toHaveCount(0, { timeout: 8000 });
    },
    'no connection (R504, D-E09-24)': async (page) => {
      await setOffline(page, true);
      await expectOfflineBand(page);
      return async () => {
        await setOffline(page, false);
        await expect(offlineBand(page)).toHaveCount(0);
      };
    },
    'the dialog of the browser open (R506)': async (page) => {
      const offer = await dialogOpen(page);
      return () => offer.answer('dismissed');
    },
    'an install just accepted, until «¡Listo!» has been seen whole (R504, R506)': async (page) => {
      const offer = await dialogOpen(page);
      await offer.answer('accepted');
      return async () => {
        await wait(page);
        await tellInstalled(page);
        await expect(said(page, LABELS.installed)).toBeVisible();
        const loads = countLoads(page);
        await comeBack(page);
        await loads.expect(0);
        await expect(said(page, LABELS.installed)).toHaveCount(0, { timeout: 8000 });
      };
    },
    'an install that the browser confirms before its dialog has answered (R506)': async (page) => {
      const offer = await dialogOpen(page);
      await tellInstalled(page);
      return async () => {
        await expect(said(page, LABELS.installed)).toBeVisible();
        await expect(said(page, LABELS.installed)).toHaveCount(0, { timeout: 8000 });
        await offer.answer('accepted');
      };
    },
  };
  /** What some of them need to find in the database. */
  const SEEDS: Readonly<Record<string, () => void>> = {
    'the question before resting (R505)': () => givePets(NOA, [adult(BROTE), adult(MUSGO)]),
    'the sheet of a care (R505)': () => giveItems(NOA, { [FOOD.id]: 2 }),
    'the prize of an egg, as it comes and on the screen (R505)': () => giveStreak(NOA, 2),
  };
  for (const [what, begin] of Object.entries(HOLDS)) {
    deployTest(
      `E09-REQ-42, E09-REQ-43: it does not reload with ${what}; once that is over, it does, once`,
      async ({ page, deployments }) => {
        SEEDS[what]?.();
        await atCasa(page);
        await publish(page, deployments, 'a');
        const loads = countLoads(page);
        const end = await begin(page);

        await comeBack(page);
        await loads.expect(0);

        await end();
        await wait(page);
        await loads.expect(0);
        await comeBack(page);
        await loads.expect(1);
        await expectBar(page, 'Casa');
        expect(await deployShown(page)).toBe('a');
      },
    );
  }

  deployTest(
    'E09-REQ-42, E09-REQ-43 (R506): an install whose end never comes stops holding it after 60 s',
    async ({ page, deployments }) => {
      await page.clock.install();
      await atCasa(page);
      await publish(page, deployments, 'a');
      const offer = await dialogOpen(page);
      await offer.answer('accepted');
      const loads = countLoads(page);
      await wait(page);

      // With room for what the test itself takes.
      await page.clock.fastForward(40_000);
      await comeBack(page);
      await loads.expect(0);

      await page.clock.fastForward(21_000);
      await comeBack(page);
      await loads.expect(1);
    },
  );

  deployTest(
    'E09-REQ-42 (R505): the card that offers to install does not hold it, and is still there after it',
    async ({ page, deployments }) => {
      await asIos(page);
      await openedOn(page);
      await atCasa(page);
      await expect(installCard(page)).toBeVisible();
      await publish(page, deployments, 'a');
      const loads = countLoads(page);

      await comeBack(page);

      await loads.expect(1);
      await expect(installCard(page)).toBeVisible();
    },
  );

  deployTest(
    'E09-REQ-42 (R509): it opens as always: first «Mientras no estabas», if there is news, and it does not reload there',
    async ({ page, deployments }) => {
      await atCasa(page);
      await publish(page, deployments, 'a');
      const loads = countLoads(page);
      giveFacts([{ type: 'visit.made', actor: GIL, owner: NOA, pet: BROTE }]);

      await comeBack(page);

      await loads.expect(1);
      await expect(summary(page)).toBeVisible();
      await publish(page, deployments, 'b');
      await comeBack(page);
      await loads.expect(1);
      await touchReady(page);
      await okayAway(page).click();
      await expectBar(page, 'Casa');
    },
  );

  deployTest(
    'E09-REQ-42 (R511): of two windows, each one reloads when it is its turn',
    async ({ page, context, deployments }) => {
      await atCasa(page);
      const other = await context.newPage();
      await other.goto('/');
      await expect(home(other)).toBeVisible();
      await waitForWorker(other);
      await publish(page, deployments, 'a');
      const [here, there] = [countLoads(page), countLoads(other)];

      await comeBack(page);
      await here.expect(1);
      await there.expect(0);

      await comeBack(other);
      await there.expect(1);
      await here.expect(1);
    },
  );

  for (const [what, broken] of [
    ['a file of the list is missing', { missing: '/manifest.webmanifest' }],
    ['the page is of a deploy half way through', { halfWay: true }],
  ] as const) {
    deployTest(
      `E09-REQ-23, E09-REQ-28 (R492, R510): when ${what}, the version of before stays, opens without connection and is not reloaded`,
      async ({ page, deployments }) => {
        await atCasa(page);
        await publish(page, deployments, 'a');
        const reloaded = countLoads(page);
        await comeBack(page);
        await reloaded.expect(1);
        await expectBar(page, 'Casa');
        await waitForWorker(page);
        const before = await cachesOf(page);
        const loads = countLoads(page);
        const from = deployments.arrivals.length;

        deployments.deploy({ letter: 'b', ...broken });
        for (let times = 0; times < 3; times += 1) {
          await comeBack(page);
          await page.waitForTimeout(1000);
        }

        const installing = deployments.arrivals
          .slice(from)
          .filter(({ path, navigation }) => path === '/' && !navigation);
        expect(installing.length, 'control: it has been tried').toBeGreaterThan(0);
        await waitForWorker(page);
        expect(await cachesOf(page)).toEqual(before);
        await loads.expect(0);

        await setOffline(page, true);
        await page.reload();
        await expectShell(page);
        expect(await deployShown(page), 'the page that it had').toBe('a');
        await setOffline(page, false);
        await expectBar(page, 'Casa');

        // The next one that is whole takes over.
        deployments.deploy({ letter: 'c' });
        await comeBack(page);
        await waitForDeploy(page, 'c');
      },
    );
  }

  /* ---------- The switch-off ---------- */

  deployTest(
    'E09-REQ-31, E09-REQ-40 (R517 to R519): switched off, in three navigations at most nothing is left; a later deploy brings it back',
    async ({ page, deployments }) => {
      deployTest.slow();
      await atCode(page);
      deployments.deploy({ letter: 'a', disabled: true });

      const reloads = await reloadUntilGone(page);

      expect(reloads).toBeGreaterThanOrEqual(1);
      expect(reloads).toBeLessThanOrEqual(3);
      await expect(codeField(page)).toBeVisible();
      // The page goes on registering it, and it goes away each time.
      await page.reload();
      await reloadUntilGone(page);
      await setOffline(page, true);
      await expect(page.reload()).rejects.toThrow(/ERR_INTERNET_DISCONNECTED/);
      await setOffline(page, false);

      deployments.deploy({ letter: 'b' });
      await page.goto('/');
      await waitForDeploy(page, 'b');
      await setOffline(page, true);
      await page.reload();
      await expectShell(page);
    },
  );

  deployTest(
    'E09-REQ-31, E09-REQ-40, E09-REQ-42 (R510, R518, R523): switched off with Casa open, coming back is enough, with one reload at most and nothing to see',
    async ({ page, deployments }) => {
      deployTest.slow();
      const watch = watchConsole(page);
      watch.expect401(...FIRST_VISIT);
      await atCasa(page);
      const loads = countLoads(page);
      deployments.deploy({ letter: 'a', disabled: true });

      await comeBack(page);
      await page.waitForTimeout(1500);
      for (let times = 0; times < 4; times += 1) {
        await comeBack(page);
        await page.waitForTimeout(1500);
        await expectBar(page, 'Casa');
      }

      await expect.poll(() => cachesOf(page)).toEqual({});
      await expect.poll(async () => (await workerState(page)).registrations).toBe(0);
      expect(loads.now()).toBeLessThanOrEqual(1);
      await care(page);
      expect(arrived(deployments, 'POST', /\/care$/)).toHaveLength(1);
      expect(watch.errors).toEqual([]);
    },
  );
});

/* ---------- In the dev server ---------- */

test.describe('in the dev server', () => {
  test.skip(builtOutput, 'the built output has one');

  test('E09-REQ-22 (R485): nothing is registered', async ({ page }) => {
    // There `/sw.js` gives the page, which the browser refuses: what counts is that nobody asks.
    await page.addInitScript(() => {
      const register = ServiceWorkerContainer.prototype.register;
      ServiceWorkerContainer.prototype.register = function (
        this: ServiceWorkerContainer,
        ...given
      ) {
        Object.assign(window, { hasRegistered: true });
        return register.apply(this, given);
      };
    });
    await enter(page);
    await page.waitForTimeout(1000);
    await comeBack(page);
    await wait(page);

    expect(await page.evaluate(() => 'hasRegistered' in window)).toBe(false);
    expect(await workerState(page)).toEqual({
      controller: null,
      registrations: 0,
      changing: false,
    });
    expect(await cachesOf(page)).toEqual({});
  });
});

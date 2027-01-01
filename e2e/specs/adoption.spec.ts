/**
 * Story 2.2: a Member adopts an egg, warms it, it hatches with a name and Casa shows it. Screens in
 * `apps/api/test/CONTRACTS-2.2.md`; texts in `support/labels.ts`.
 */

import {
  ADOPT,
  adoptButton,
  announced,
  answerNotNew,
  baby,
  back,
  birthTimes,
  CARE,
  closeNewSpecies,
  commands,
  egg,
  enterAs,
  expectBorn,
  expectEgg,
  FAMILY,
  failure,
  HATCH,
  hatchAs,
  hatchButton,
  hold,
  home,
  inkPixels,
  isForScreenReadersOnly,
  LEO,
  LIST,
  loseAnswer,
  meter,
  nameScreen,
  nest,
  newSpeciesScreen,
  openNaming,
  PIN,
  petName,
  post,
  readyButton,
  retry,
  SARA,
  said,
  storedPet,
  storedPets,
  WIDE_NAME,
  warm,
  warmKey,
  watchBirth,
  writePinOf,
} from '../support/adoption';
import { backpackTab, carodexTab, clanTab, expectBar, homeTab, wallTab } from '../support/backpack';
import { freshClanAdmin } from '../support/clan';
import { useOwnAddress } from '../support/client';
import {
  addFamily,
  addMembers,
  givePet,
  localSql,
  reachDailyLimit,
  removeFamily,
  SPECIES,
  takePetAway,
} from '../support/database';
import {
  button,
  doubleTextSize,
  heading,
  profile,
  signOut,
  tabTo,
  typePin,
} from '../support/entry';
import {
  expectDisabledStyle,
  expectNothingDimmed,
  expectOfflineBand,
} from '../support/entry-notices';
import {
  expectFocusSomewhere,
  expectStill,
  expectUncut,
  headingOne,
  meButton,
  shapeOf,
  sidewaysScroll,
} from '../support/families';
import { LABELS } from '../support/labels';
import { comeBackToTheApp } from '../support/pin-session';
import { expect, type Page, test } from '../support/test';

test.skip(!!process.env.E2E_BASE_URL, 'needs the local operator secret and a local database');
test.beforeEach(({ context, baseURL }) => useOwnAddress(context, baseURL as string));

test.beforeEach(async ({ request, baseURL }) => {
  // Starts the Clan on an empty database.
  await freshClanAdmin(request, baseURL as string);
  addFamily(FAMILY.name, FAMILY.code);
  addMembers(FAMILY.name, [LEO, SARA], PIN);
});
test.afterEach(() => removeFamily(FAMILY.name));

const noKeys = async (page: Page) => {
  await expect(page.getByRole('meter')).toHaveCount(0);
  await expect(warmKey(page)).toHaveCount(0);
};

test.describe('the journey', () => {
  test('E02-REQ-53, E02-REQ-54, E02-REQ-55, E02-REQ-60: adopts, warms five times, hatches with a name and finds it again, at 360 px', {
    tag: ['@ci', '@desktop'],
  }, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await enterAs(page, LEO);
    const sent = commands(page);

    await expect(nest(page)).toBeVisible();
    await expect(page.getByText(LEO, { exact: true })).toBeVisible();
    await expect(meButton(page)).toBeVisible();
    await noKeys(page);

    await adoptButton(page).click();
    await expectEgg(page, 0);
    await expect(page.getByText(LABELS.egg, { exact: true })).toBeVisible();
    await expect(button(page, LABELS.egg)).toHaveCount(0);
    await expect(adoptButton(page)).toHaveCount(0);
    await expect(hatchButton(page)).toHaveCount(0);

    for (let warmth = 1; warmth <= 5; warmth += 1) {
      await warm(page, warmth);
      await expect(announced(page, `Calor, ${warmth} de 5`)).toBeAttached();
    }
    await expect(hatchButton(page)).toBeVisible();
    await expect(warmKey(page)).toHaveAttribute('aria-disabled', 'true');

    await openNaming(page);
    await expect(egg(page, 5)).toBeVisible();
    await expect(back(page)).toBeVisible();
    await petName(page).fill('Brote');
    await readyButton(page).click();

    // E05-REQ-71 (story 5.3): it is the first one of its Species.
    await closeNewSpecies(page);
    await expect(said(page, LABELS.hello('Brote'))).toBeVisible();
    await expectBorn(page, 'Brote');
    // E02-REQ-107 (story 2.4): the name opens «Cambiar nombre».
    await expect(button(page, 'Brote')).toBeVisible();
    // E02-REQ-82, E02-REQ-83 (story 2.3): the newborn has its four meters and its five keys.
    await expect(page.getByRole('meter')).toHaveCount(4);
    for (const [name, segments] of [
      [LABELS.meters.food, 3],
      [LABELS.meters.hygiene, 4],
      [LABELS.meters.happiness, 4],
      [LABELS.meters.energy, 5],
    ] as const) {
      const found = page.getByRole('meter', { name, exact: true });
      await expect(found).toHaveAttribute('aria-valuenow', String(segments));
    }
    const { feed, clean, play, sleep, heal } = LABELS.keys;
    for (const name of [feed, clean, play]) {
      await expect(button(page, name)).not.toHaveAttribute('aria-disabled', 'true');
    }
    for (const name of [sleep, heal]) {
      await expect(button(page, name)).toHaveAttribute('aria-disabled', 'true');
    }
    await expect(warmKey(page)).toHaveCount(0);
    await expect(hatchButton(page)).toHaveCount(0);

    await page.reload();
    await expectBorn(page, 'Brote');
    expect(storedPet(LEO)).toMatchObject({ stage: 'baby', name: 'Brote', warmth: 5 });
    expect(sent.map(({ path }) => path.split('/').pop())).toEqual([
      'adopt',
      ...Array.from({ length: 5 }, () => 'care'),
      'hatch',
    ]);
    expect(new Set(sent.map(({ commandId }) => commandId)).size).toBe(7);
  });

  test('E02-REQ-46, E02-REQ-48: the Carogotchi of another is forbidden, and an unknown one is not_found', async ({
    page,
  }) => {
    givePet(SARA, { warmth: 5 });
    const hers = storedPet(SARA);
    await enterAs(page, LEO);
    await expect(nest(page)).toBeVisible();
    const command = () => ({ commandId: crypto.randomUUID() });

    for (const [id, expected] of [
      [hers?.id, { status: 403, code: 'forbidden' }],
      ['3f0c2c52-6f0e-4b53-9d0b-0a8f5a3f1c11', { status: 404, code: 'not_found' }],
    ] as const) {
      const care = { ...command(), action: 'warm' };
      expect(await post(page, `${LIST}/${id}/care`, care)).toEqual(expected);
      const birth = { ...command(), name: 'Ajeno' };
      expect(await post(page, `${LIST}/${id}/hatch`, birth)).toEqual(expected);
    }

    expect(storedPet(SARA)).toEqual(hers);
  });
});

test.describe('Casa', () => {
  test('E02-REQ-59, E04-REQ-21: has the bar with its two tabs, the 16 colour variables and a heading for screen readers', async ({
    page,
  }) => {
    await enterAs(page, LEO);
    await expect(nest(page)).toBeVisible();

    // Until E04 there was no bar: Casa was the only tab.
    await expectBar(page, 'Casa');
    await expect(page.getByRole('tablist')).toHaveCount(0);
    await expect(page.getByRole('tab')).toHaveCount(0);
    const missing = await page.evaluate((names) => {
      const root = getComputedStyle(document.documentElement);
      return names.filter((name) => !root.getPropertyValue(`--${name}`).trim());
    }, 'ink night stone mist cream paper coral brick tangerine sun leaf forest sky sea blush grape'.split(
      ' ',
    ));
    expect(missing).toEqual([]);
    expect(await isForScreenReadersOnly(home(page)), 'the heading is not seen').toBe(true);
    await expect(button(page, LEO)).toHaveCount(0);
  });

  test('E02-REQ-54: shows the egg that the server holds, with a single key', {
    tag: '@desktop',
  }, async ({ page }) => {
    givePet(LEO, { warmth: 3 });
    await enterAs(page, LEO);

    await expectEgg(page, 3);
    await expect(warmKey(page)).toHaveCount(1);
    for (const name of ['Comer', 'Baño', 'Jugar', 'Dormir', 'Curar']) {
      await expect(button(page, name)).toHaveCount(0);
    }
    const key = await warmKey(page).boundingBox();
    expect(key?.height).toBeGreaterThanOrEqual(64);
  });

  test('E03-REQ-28, E03-REQ-78: the egg is the sheet of its Species, and the nest has the layer `nest`', async ({
    page,
  }) => {
    // The colours of the egg are checked in Node, on the sources: `apps/api/test/node/art/`.
    await enterAs(page, LEO);
    await expect(nest(page)).toBeVisible();
    const drawing = page.locator('.pet-screen').getByTestId('pet-sprite');
    const layer = page.locator('.pet-screen [data-layer="nest"]');
    await expect(drawing).toContainClass(`sheet-${SPECIES.id}-egg`);
    await expect(layer).toBeVisible();

    const answered = page.waitForResponse((response) => response.url().endsWith(ADOPT));
    await adoptButton(page).click();
    await expectEgg(page, 0);
    // The server draws one of several (E05-REQ-30).
    const { carogotchi } = (await (await answered).json()) as { carogotchi: { speciesId: string } };
    await expect(drawing).toContainClass(`sheet-${carogotchi.speciesId}-egg`);
    await expect(layer).toHaveCount(0);
  });

  test('E02-REQ-55: «Atrás» and the browser leave the naming screen without doing anything', async ({
    page,
  }) => {
    givePet(LEO, { warmth: 5 });
    await enterAs(page, LEO);
    const sent = commands(page);

    await openNaming(page);
    await back(page).click();
    await expectEgg(page, 5);
    await openNaming(page);
    await page.goBack();
    await expectEgg(page, 5);

    expect(sent).toEqual([]);
  });

  test('E02-REQ-43: a name that is not valid says so and sends nothing', async ({ page }) => {
    givePet(LEO, { warmth: 5 });
    await enterAs(page, LEO);
    await openNaming(page);
    const sent = commands(page);

    for (const name of ['', '   ', 'Brote!']) {
      await petName(page).fill(name);
      await readyButton(page).click();
      await expect(said(page, LABELS.invalidName)).toBeVisible();
      await expect(nameScreen(page)).toBeVisible();
    }
    expect(sent).toEqual([]);

    await petName(page).fill('  Brote  ');
    await readyButton(page).click();
    await closeNewSpecies(page);
    await expectBorn(page, 'Brote');
  });

  test('loading: no nest before the answer, and «Reintentar» when it fails', async ({ page }) => {
    let fail = true;
    let release: (() => void) | undefined;
    await page.route(`**${LIST}`, async (route) => {
      if (!fail) return route.continue();
      await new Promise<void>((resolve) => {
        release = resolve;
      });
      await route.abort();
    });
    await writePinOf(page, LEO);

    // The PIN screen also says «Un momento…» while it enters.
    await expect.poll(() => !!release).toBe(true);
    await expect(said(page, LABELS.loading)).toBeVisible();
    await expect(nest(page)).toHaveCount(0);
    await expect(adoptButton(page)).toHaveCount(0);
    release?.();
    await expect(retry(page)).toBeVisible();
    await expect(nest(page)).toHaveCount(0);

    fail = false;
    await retry(page).click();
    await expect(nest(page)).toBeVisible();
  });

  test('loading: «Reintentar» after 10 s without an answer', async ({ page }) => {
    let asked = false;
    await page.route(`**${LIST}`, () => {
      asked = true;
    });
    await writePinOf(page, LEO);

    await expect.poll(() => asked).toBe(true);
    await expect(said(page, LABELS.loading)).toBeVisible();
    await expect(retry(page)).toBeVisible({ timeout: 15_000 });
  });
});

/** Each command, from the screen that sends it to what Casa shows once it is done. */
const COMMANDS = [
  {
    name: 'adopting',
    path: ADOPT,
    async ready(_page: Page) {},
    send: (page: Page) => adoptButton(page).click(),
    async untouched(page: Page) {
      await expect(nest(page)).toBeVisible();
    },
    done: (page: Page) => expectEgg(page, 0),
    stored: { stage: 'egg', warmth: 0 },
  },
  {
    name: 'warming',
    path: CARE,
    async ready(_page: Page) {
      givePet(LEO, { warmth: 2 });
    },
    send: (page: Page) => warmKey(page).click(),
    async untouched(page: Page) {
      await expectEgg(page, 2);
    },
    done: (page: Page) => expectEgg(page, 3),
    stored: { stage: 'egg', warmth: 3 },
  },
  {
    name: 'hatching',
    path: HATCH,
    async ready(_page: Page) {
      givePet(LEO, { warmth: 5 });
    },
    send: (page: Page) => hatchAs(page, 'Brote'),
    async untouched(page: Page) {
      await expect(nameScreen(page)).toBeVisible();
      await expect(petName(page)).toHaveValue('Brote');
    },
    async done(page: Page) {
      await closeNewSpecies(page);
      await expectBorn(page, 'Brote');
    },
    stored: { stage: 'baby', name: 'Brote' },
  },
];

for (const command of COMMANDS) {
  test.describe(`${command.name} that fails`, () => {
    test.beforeEach(async ({ page }) => {
      await command.ready(page);
      await enterAs(page, LEO);
    });

    for (const [how, answer] of [
      ['the network fails', null],
      ['the server answers conflict', failure(409, 'conflict')],
      ['the server answers internal', failure(500, 'internal')],
    ] as const) {
      test(`E02-REQ-56: when ${how}, «Reintentar» sends the same commandId`, async ({ page }) => {
        const sent = commands(page);
        await page.route(
          `**${command.path}`,
          (route) => (answer ? route.fulfill(answer) : route.abort()),
          { times: 1 },
        );

        await command.send(page);

        await expect(said(page, LABELS.actionFailed)).toBeVisible();
        await command.untouched(page);
        await retry(page).click();
        await command.done(page);
        expect(sent).toHaveLength(2);
        expect(sent[1]).toEqual(sent[0]);
        expect(storedPet(LEO)).toMatchObject(command.stored);
      });
    }

    test('E02-REQ-52, E02-REQ-56: a lost answer and «Reintentar» have one effect', async ({
      page,
    }) => {
      const sent = commands(page);
      await loseAnswer(page, command.path);

      await command.send(page);
      await expect(said(page, LABELS.actionFailed)).toBeVisible();
      await command.untouched(page);
      await retry(page).click();

      await command.done(page);
      expect(sent[1]).toEqual(sent[0]);
      expect(storedPet(LEO)).toMatchObject(command.stored);
      expect(storedPets(LEO)).toBe(1);
    });

    test('E02-REQ-56: nothing is taken for done, or sent twice, before the answer', async ({
      page,
    }) => {
      const sent = commands(page);
      const release = await hold(page, command.path);

      await command.send(page);
      await expect.poll(() => sent.length).toBe(1);
      if (command.path === HATCH) {
        await expect(said(page, LABELS.loading)).toBeVisible();
        await expect(readyButton(page)).toBeDisabled();
        await expect(back(page)).toBeDisabled();
        await expect(baby(page, 'Brote')).toHaveCount(0);
      } else {
        if (command.path === ADOPT) await expect(said(page, LABELS.loading)).toBeVisible();
        // A second touch, if the control is still there to be touched.
        const control = command.path === ADOPT ? adoptButton(page) : warmKey(page);
        if (await control.count()) await control.click({ force: true });
        await command.untouched(page);
      }
      release();

      await command.done(page);
      expect(sent).toHaveLength(1);
    });
  });
}

test('E02-REQ-56: a command without an answer for 10 s offers «Reintentar»', async ({ page }) => {
  givePet(LEO);
  await enterAs(page, LEO);
  await expectEgg(page, 0);
  const sent = commands(page);
  await page.route(`**${CARE}`, () => {}, { times: 1 });

  await warmKey(page).click();

  await expect(said(page, LABELS.actionFailed)).toBeVisible({ timeout: 15_000 });
  await retry(page).click();
  await expectEgg(page, 1);
  expect(sent[1]).toEqual(sent[0]);
});

test('«Yo» still works while a command has no answer', async ({ page }) => {
  givePet(LEO);
  await enterAs(page, LEO);
  await expectEgg(page, 0);
  const sent = commands(page);
  const release = await hold(page, CARE);

  await warmKey(page).click();
  await expect.poll(() => sent.length).toBe(1);
  await expect(meButton(page)).not.toHaveAttribute('aria-disabled', 'true');
  await meButton(page).click();

  await expect(headingOne(page, LABELS.me)).toBeVisible();
  release();
});

test('a message of Casa stays until the next thing that the person does', async ({ page }) => {
  givePet(LEO, { warmth: 2 });
  reachDailyLimit(LEO);
  await page.clock.install();
  await enterAs(page, LEO);
  await expectEgg(page, 2);
  await warmKey(page).click();
  await expect(said(page, LABELS.dailyLimit)).toBeVisible();

  const refreshed = page.waitForResponse((response) => response.url().endsWith(LIST));
  await page.clock.fastForward(5 * 60_000);
  await refreshed;
  await expect(said(page, LABELS.dailyLimit)).toBeVisible();

  localSql('DELETE FROM daily_usage');
  await warm(page, 3);
  await expect(said(page, LABELS.dailyLimit)).toHaveCount(0);
});

test('a session closed elsewhere leads to the PIN, and nothing is warmed', async ({ page }) => {
  givePet(LEO);
  await enterAs(page, LEO);
  await expectEgg(page, 0);
  localSql(
    `DELETE FROM sessions WHERE member_id IN (SELECT id FROM members WHERE display_name = '${LEO}')`,
  );

  await warmKey(page).click();

  await expect(heading(page, LABELS.writePin)).toBeVisible();
  expect(storedPet(LEO)?.warmth).toBe(0);
});

test.describe('a second device', () => {
  let other: Page;

  test.beforeEach(async ({ browser, baseURL }) => {
    const context = await browser.newContext();
    await useOwnAddress(context, baseURL as string);
    other = await context.newPage();
  });
  test.afterEach(() => other.context().close());

  async function both(page: Page) {
    await enterAs(page, LEO);
    await enterAs(other, LEO);
  }

  test('E02-REQ-38, E02-REQ-52: adopting on both gives one egg, and the second says so', async ({
    page,
  }) => {
    await both(page);
    await adoptButton(page).click();
    await expectEgg(page, 0);

    await adoptButton(other).click();

    await expect(said(other, LABELS.alreadyAdopted)).toBeVisible();
    await expectEgg(other, 0);
    expect(storedPets(LEO)).toBe(1);
  });

  test('sees the same egg when it comes back, and every 60 s, without renewing the session', async ({
    page,
  }) => {
    givePet(LEO, { warmth: 1 });
    await other.clock.install();
    await both(page);
    await expectEgg(other, 1);
    const refreshes: (string | undefined)[] = [];
    other.on('request', (request) => {
      if (new URL(request.url()).pathname === LIST) refreshes.push(request.headers()['x-refresh']);
    });

    await warm(page, 2);
    await comeBackToTheApp(other);
    await expectEgg(other, 2);
    await warm(page, 3);
    await other.clock.fastForward(61_000);
    await expectEgg(other, 3);

    expect(refreshes.length).toBeGreaterThanOrEqual(2);
    expect(new Set(refreshes)).toEqual(new Set(['auto']));
  });

  test('a refresh does not move the focus', async ({ page }) => {
    givePet(LEO, { warmth: 1 });
    await both(page);
    await expectEgg(other, 1);
    await tabTo(other, warmKey(other));
    await warm(page, 2);

    await comeBackToTheApp(other);

    await expectEgg(other, 2);
    await expect(warmKey(other)).toBeFocused();
  });

  test('an older answer never takes the screen back', async ({ page }) => {
    givePet(LEO, { warmth: 1 });
    await enterAs(page, LEO);
    await expectEgg(page, 1);
    const old = await page.evaluate(async (path) => {
      const response = await fetch(path, { headers: { 'x-refresh': 'auto' } });
      return response.text();
    }, LIST);
    await warm(page, 2);
    let served = 0;
    await page.route(`**${LIST}`, (route) => {
      served += 1;
      return route.fulfill({ contentType: 'application/json', body: old });
    });

    await comeBackToTheApp(page);
    await expect.poll(() => served).toBeGreaterThan(0);
    // Time for the page to paint what it has just read, if it wrongly did.
    await page.waitForTimeout(500);

    await expectEgg(page, 2);
  });

  test('a warm that finds the meter full says «Ya está calentito»', async ({ page }) => {
    givePet(LEO, { warmth: 4 });
    await both(page);
    await expectEgg(other, 4);
    await warm(page, 5);

    await warmKey(other).click();

    await expect(said(other, LABELS.alreadyWarm)).toBeVisible();
    await expectEgg(other, 5);
  });

  test('a warm of an egg that has been born says «¡Ya ha nacido!»', async ({ page }) => {
    givePet(LEO, { warmth: 4 });
    await both(page);
    await expectEgg(other, 4);
    await warm(page, 5);
    await hatchAs(page, 'Brote');
    await closeNewSpecies(page);
    await expectBorn(page, 'Brote');

    await warmKey(other).click();

    await expect(said(other, LABELS.alreadyBorn)).toBeVisible();
    await expectBorn(other, 'Brote');
  });

  test('a second birth goes back to Casa with the first name', async ({ page }) => {
    givePet(LEO, { warmth: 5 });
    await both(page);
    await openNaming(other);
    await petName(other).fill('Otro');
    await hatchAs(page, 'Brote');
    await closeNewSpecies(page);
    await expectBorn(page, 'Brote');

    await readyButton(other).click();

    await expect(said(other, LABELS.alreadyBorn)).toBeVisible();
    await expectBorn(other, 'Brote');
  });

  test('a birth refused as `not_ready` goes back to Casa and says that it has changed', async ({
    page,
  }) => {
    givePet(LEO, { warmth: 5 });
    await enterAs(page, LEO);
    await openNaming(page);
    await petName(page).fill('Brote');
    // No route takes warmth from an egg, so only an invented answer can say so.
    await page.route(
      `**${HATCH}`,
      (route) => route.fulfill(failure(409, 'state_changed', { reason: 'not_ready' })),
      { times: 1 },
    );

    await readyButton(page).click();

    await expect(said(page, LABELS.hasChanged)).toBeVisible();
    await expect(home(page)).toBeVisible();
    await expectEgg(page, 5);
  });
});

test.describe('the daily limit', () => {
  test('E02-REQ-137: warming says «Por hoy ya está» without «Reintentar», and changes nothing', async ({
    page,
  }) => {
    givePet(LEO, { warmth: 2 });
    reachDailyLimit(LEO);
    await enterAs(page, LEO);
    await expectEgg(page, 2);
    const sent = commands(page);

    await warmKey(page).click();
    await expect(said(page, LABELS.dailyLimit)).toBeVisible();
    await expect(retry(page)).toHaveCount(0);
    await expectEgg(page, 2);

    await warmKey(page).click();
    await expect.poll(() => sent.length).toBe(2);
    expect(sent[1]?.commandId).not.toBe(sent[0]?.commandId);
    expect(storedPet(LEO)?.warmth).toBe(2);
  });

  test('E02-REQ-137: adopting at the limit leaves the egg in the nest', async ({ page }) => {
    takePetAway(LEO);
    reachDailyLimit(LEO);
    await enterAs(page, LEO);

    await adoptButton(page).click();

    await expect(said(page, LABELS.dailyLimit)).toBeVisible();
    await expect(retry(page)).toHaveCount(0);
    await expect(nest(page)).toBeVisible();
    expect(storedPets(LEO)).toBe(0);
  });

  test('E02-REQ-137: hatching at the limit says so and nothing is born', async ({ page }) => {
    givePet(LEO, { warmth: 5 });
    reachDailyLimit(LEO);
    await enterAs(page, LEO);

    await hatchAs(page, 'Brote');

    await expect(said(page, LABELS.dailyLimit)).toBeVisible();
    await expect(retry(page)).toHaveCount(0);
    expect(storedPet(LEO)?.stage).toBe('egg');
  });
});

test.describe('less motion', () => {
  async function theWholeStory(page: Page) {
    await enterAs(page, LEO);
    await expect(nest(page)).toBeVisible();
    await expectStill(page);
    await adoptButton(page).click();
    await expectEgg(page, 0);
    await expectStill(page);
    for (let warmth = 1; warmth <= 5; warmth += 1) await warm(page, warmth);
    await expectStill(page);
    await openNaming(page);
    await expectStill(page);
    await petName(page).fill('Brote');
    await readyButton(page).click();
    await expect(baby(page, 'Brote')).toBeVisible();
    await expectStill(page);
    await expect(newSpeciesScreen(page)).toBeVisible();
    await expectStill(page);
    await closeNewSpecies(page);
    await expectStill(page);
  }

  /** DESIGN.md, «Movimiento»: three images of the egg and the baby, 300 ms each, or two still ones. */
  for (const { name, reducedMotion, eggMs, babyMs } of [
    // E03: with motion the baby comes at the end of `hatch`, already in Casa.
    { name: 'with motion', reducedMotion: 'no-preference', eggMs: 1200, babyMs: 0 },
    { name: 'with less motion', reducedMotion: 'reduce', eggMs: 1000, babyMs: 1000 },
  ] as const) {
    test(`E02-REQ-58: ${name}, the egg is seen for ${eggMs} ms after the answer and the baby for ${babyMs} ms`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion });
      givePet(LEO, { warmth: 5 });
      await enterAs(page, LEO);
      await openNaming(page);
      await answerNotNew(page);
      await watchBirth(page, LABELS.babyAlt('Brote'), LABELS.home);

      await petName(page).fill('Brote');
      await readyButton(page).click();
      await expectBorn(page, 'Brote');

      const { answered, born, atHome } = await birthTimes(page);
      // Timers are never early; how late they are depends on the machine.
      const late = 500;
      expect(born - answered).toBeGreaterThanOrEqual(eggMs - 20);
      expect(born - answered).toBeLessThan(eggMs + late);
      expect(atHome - born).toBeGreaterThanOrEqual(babyMs - 20);
      expect(atHome - born).toBeLessThan(babyMs + late);
    });
  }

  test('E02-REQ-58: with prefers-reduced-motion nothing moves, the birth included', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await theWholeStory(page);
  });

  test('E02-REQ-58: with «Menos movimiento» nothing moves, the birth included', async ({
    page,
  }) => {
    await page.addInitScript(() => localStorage.setItem('less-motion', 'true'));
    await theWholeStory(page);
  });
});

test.describe('offline', () => {
  async function expectOffAndSilent(page: Page, name: 'adopt' | 'warm' | 'ready') {
    const control = { adopt: adoptButton, warm: warmKey, ready: readyButton }[name](page);
    const sent = commands(page);
    await page.context().setOffline(true);

    await expectOfflineBand(page);
    await expectDisabledStyle(control);
    await expectNothingDimmed(page);
    await control.click({ force: true });
    expect(sent).toEqual([]);

    await page.context().setOffline(false);
    await expect(control).not.toHaveAttribute('aria-disabled', 'true');
  }

  test('E02-REQ-56: without a connection «Adoptar mi huevo» is disabled and the egg stays in the nest', async ({
    page,
  }) => {
    await enterAs(page, LEO);
    await expect(nest(page)).toBeVisible();
    await expectOffAndSilent(page, 'adopt');
    await expect(nest(page)).toBeVisible();
  });

  test('E02-REQ-54: without a connection «Calor» is disabled', async ({ page }) => {
    givePet(LEO, { warmth: 2 });
    await enterAs(page, LEO);
    await expectEgg(page, 2);
    await expectOffAndSilent(page, 'warm');
  });

  test('E02-REQ-55: without a connection «Listo» is disabled and the name stays', async ({
    page,
  }) => {
    givePet(LEO, { warmth: 5 });
    await enterAs(page, LEO);
    await openNaming(page);
    await petName(page).fill('Brote');
    await expectOffAndSilent(page, 'ready');
    await expect(petName(page)).toHaveValue('Brote');
  });
});

test.describe('keyboard and screen reader', () => {
  test('E02-REQ-57: all of it with the keyboard, and each change is announced', {
    tag: '@desktop',
  }, async ({ page }) => {
    await enterAs(page, LEO);
    await tabTo(page, adoptButton(page));
    await page.keyboard.press('Enter');
    await expectEgg(page, 0);
    await expectFocusSomewhere(page);

    await tabTo(page, warmKey(page));
    for (let warmth = 1; warmth <= 5; warmth += 1) {
      await page.keyboard.press(warmth % 2 ? 'Enter' : 'Space');
      await expectEgg(page, warmth);
      await expect(announced(page, `Calor, ${warmth} de 5`)).toBeAttached();
    }
    await tabTo(page, hatchButton(page));
    await page.keyboard.press('Enter');
    await expect(nameScreen(page)).toBeVisible();
    await expectFocusSomewhere(page);
    await tabTo(page, petName(page));
    await page.keyboard.type('Brote');
    await tabTo(page, readyButton(page));
    await page.keyboard.press('Enter');
    await expect(newSpeciesScreen(page)).toBeVisible();
    await tabTo(page, button(page, LABELS.okay));
    await page.waitForTimeout(500);
    await page.keyboard.press('Enter');

    await expect(announced(page, LABELS.hello('Brote'))).toBeAttached();
    await expectBorn(page, 'Brote');
  });

  test('Tab goes through «Yo», the main button, the key and the tabs in the order in which they are seen', {
    tag: '@desktop',
  }, async ({ page }) => {
    givePet(LEO, { warmth: 5 });
    await enterAs(page, LEO);
    await expect(hatchButton(page)).toBeVisible();
    // The five tabs come last (E04-REQ-26, E06-REQ-18, E08-REQ-16).
    const controls = [
      meButton(page),
      hatchButton(page),
      warmKey(page),
      homeTab(page),
      backpackTab(page),
      clanTab(page),
      wallTab(page),
      carodexTab(page),
    ];

    await tabTo(page, controls[0] as ReturnType<typeof meButton>);
    for (const next of controls.slice(1)) {
      await page.keyboard.press('Tab');
      await expect(next).toBeFocused();
    }
    const tops = await Promise.all(controls.map(async (c) => (await c.boundingBox())?.y ?? 0));
    expect(tops).toEqual([...tops].sort((a, b) => a - b));
  });

  test('E02-REQ-57: a full «Calor» stays in the focus order, says why and sends nothing', {
    tag: '@desktop',
  }, async ({ page }) => {
    givePet(LEO, { warmth: 5 });
    await enterAs(page, LEO);
    const sent = commands(page);
    await tabTo(page, warmKey(page));
    await expect(warmKey(page)).not.toHaveAttribute('disabled');

    await page.keyboard.press('Enter');

    await expect(announced(page, LABELS.alreadyWarm)).toBeAttached();
    await expect(said(page, LABELS.alreadyWarm)).toBeVisible();
    expect(sent).toEqual([]);
  });

  test('the state is told by more than colour', async ({ page }) => {
    givePet(LEO, { warmth: 1 });
    await enterAs(page, LEO);
    await expectEgg(page, 1);
    const enabled = await shapeOf(warmKey(page));
    const oneSegment = await inkPixels(page, meter(page));

    for (let warmth = 2; warmth <= 4; warmth += 1) await warm(page, warmth);
    // DESIGN.md, `heat-meter`: each lit segment has a 4×4 `ink` square in its middle.
    await expect
      .poll(async () => (await inkPixels(page, meter(page))) - oneSegment)
      .toBeGreaterThanOrEqual(3 * 12);
    await warm(page, 5);

    await expectDisabledStyle(warmKey(page));
    expect(await shapeOf(warmKey(page))).not.toBe(enabled);
  });
});

test.describe('at 320 px with a default font size of 32 px', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await doubleTextSize(page);
  });

  async function expectFits(page: Page) {
    expect(await sidewaysScroll(page), 'horizontal scroll').toBeLessThanOrEqual(0);
  }

  test('E02-REQ-53, E02-REQ-54, E02-REQ-55: every screen fits, with its keys within reach', {
    tag: '@desktop',
  }, async ({ page }) => {
    await enterAs(page, LEO);
    await expect(nest(page)).toBeVisible();
    await expectUncut(adoptButton(page));
    await expectFits(page);

    await adoptButton(page).click();
    await expectEgg(page, 0);
    await expectUncut(warmKey(page));
    await expectFits(page);
    for (let warmth = 1; warmth <= 5; warmth += 1) await warm(page, warmth);
    await expectUncut(hatchButton(page));
    await expectUncut(warmKey(page));
    await expectFits(page);
    const key = await warmKey(page).boundingBox();
    expect(key?.height).toBeGreaterThanOrEqual(64);

    await openNaming(page);
    await expectUncut(nameScreen(page));
    await expectFits(page);
    await petName(page).fill(WIDE_NAME);
    await answerNotNew(page);
    await readyButton(page).click();

    await expect(baby(page, WIDE_NAME)).toBeVisible();
    await expectUncut(said(page, LABELS.hello(WIDE_NAME)));
    await expectUncut(page.getByText(WIDE_NAME, { exact: true }).first());
    await expectFits(page);
  });
});

/** Two tabs of a shared tablet have one session: that of whoever entered last. */
test.describe('a tab left open on another profile', () => {
  let other: Page;

  /** Leo's Casa stays in `page` while he leaves and Sara enters in another tab. */
  async function saraEnters(page: Page) {
    await enterAs(page, LEO);
    // Without this answer the tab cannot learn from «Yo» that the session is now of Sara.
    await page.route('**/api/me', (route) => route.abort());
    other = await page.context().newPage();
    await other.goto('/');
    await expect(home(other)).toBeVisible();
    await signOut(other);
    await profile(other, SARA).click();
    await typePin(other, PIN);
    await expect(nest(other)).toBeVisible();
  }

  async function expectSaraAfterAll(page: Page) {
    await expect(retry(page)).toBeVisible();
    await expect(home(page)).toHaveCount(0);
    await expect(adoptButton(page)).toHaveCount(0);
    await page.unroute('**/api/me');
    await retry(page).click();
    await expect(page.getByText(SARA, { exact: true })).toBeVisible();
    await expect(nest(page)).toBeVisible();
    expect([storedPets(LEO), storedPets(SARA)]).toEqual([1, 0]);
  }

  test('INV-10: does not take the empty list of the other as its own', async ({ page }) => {
    givePet(LEO, { warmth: 2 });
    await saraEnters(page);
    await expectEgg(page, 2);

    await comeBackToTheApp(page);

    await expectSaraAfterAll(page);
  });

  test('INV-10: does not adopt for the other', async ({ page }) => {
    await saraEnters(page);
    // Nor from a refresh: only the answer to the adoption can tell.
    await page.route(`**${LIST}`, (route) => route.abort());
    await expect(nest(page)).toBeVisible();
    const answered = page.waitForResponse(`**${ADOPT}`);

    await adoptButton(page).click();

    expect((await answered).status()).toBe(403);
    expect([storedPets(LEO), storedPets(SARA)]).toEqual([0, 0]);
    await page.unroute(`**${LIST}`);
    givePet(LEO, { warmth: 2 });
    await expectSaraAfterAll(page);
  });
});

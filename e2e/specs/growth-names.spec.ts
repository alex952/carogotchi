/**
 * Story 2.4: a baby grows into an adult, its owner and the administrators change its name and the
 * card of a Member lists their Carogotchis. Screens in `apps/api/test/CONTRACTS-2.4.md`; texts in
 * `support/labels.ts`.
 */

import {
  announced,
  closeNewSpecies,
  commands,
  expectBorn,
  failure,
  hold,
  home,
  loseAnswer,
  openNaming,
  petName,
  post,
  readyButton,
  retry,
  said,
} from '../support/adoption';
import { careKey, changePet, petImage } from '../support/care';
import { type Credentials, freshClanAdmin } from '../support/clan';
import { openClan, unfoldMembers } from '../support/clan-admin';
import { useOwnAddress } from '../support/client';
import {
  addFamily,
  addMembers,
  givePet,
  localRow,
  localSql,
  MINUTES_TO_GROW,
  makeFamilyAdmin,
  makePinStale,
  type PetSeed,
  reachDailyLimit,
  removeFamily,
  retireProfile,
} from '../support/database';
import {
  backButton,
  button,
  chooseTwice,
  doubleTextSize,
  profile,
  reachPinPad,
  signOut,
  tabTo,
  typePin,
} from '../support/entry';
import { expectDisabledStyle, expectOfflineBand } from '../support/entry-notices';
import {
  expectFocusOn,
  expectStill,
  expectUncut,
  headingOne,
  meButton,
  sidewaysScroll,
} from '../support/families';
import {
  addPet,
  closeButton,
  EVOLVE,
  enterFamily,
  FAMILY,
  growButton,
  grownHeading,
  growthDelay,
  headerName,
  KID,
  memberId,
  NEIGHBOUR_KID,
  NEWCOMER,
  NEXT_DOOR,
  okayButton,
  PET,
  PETS,
  PIN,
  petRow,
  petsHeading,
  RENAME,
  renameButtons,
  SECOND_TUTOR,
  saveButton,
  sheet,
  sheetName,
  storedPet,
  TUTOR,
  watchGrowth,
} from '../support/growth-names';
import { LABELS } from '../support/labels';
import { memberItem, openCard, openMyFamily } from '../support/members';
import { expectInSight } from '../support/pin-session';
import { expect, type Locator, type Page, test } from '../support/test';

test.skip(!!process.env.E2E_BASE_URL, 'needs the local operator secret and a local database');
test.beforeEach(({ context, baseURL }) => useOwnAddress(context, baseURL as string));

const cleanUp = () => {
  removeFamily(FAMILY.name);
  removeFamily(NEXT_DOOR.name);
};

let credentials: Credentials;
test.beforeEach(async ({ request, baseURL }) => {
  cleanUp();
  credentials = await freshClanAdmin(request, baseURL as string);
  addFamily(FAMILY.name, FAMILY.code);
  addMembers(FAMILY.name, [TUTOR, SECOND_TUTOR, KID, NEWCOMER], PIN);
  makeFamilyAdmin(TUTOR);
  makeFamilyAdmin(SECOND_TUTOR);
});
test.afterEach(cleanUp);

const ready = (seed: PetSeed = {}, member = KID) =>
  givePet(member, { name: PET, growthMinutes: MINUTES_TO_GROW, ...seed });

const atHomeWith = async (page: Page, seed: PetSeed = {}) => {
  ready(seed);
  await enterFamily(page, KID);
  await expect(headerName(page)).toBeVisible();
};

test.describe('growing', () => {
  test('E02-REQ-111, E02-REQ-106, E02-REQ-95: a seeded baby grows into an adult in Casa', {
    tag: '@ci',
  }, async ({ page }) => {
    await atHomeWith(page);
    await expect(petImage(page, 'está bien')).toBeVisible();

    await growButton(page).click();

    await expect(grownHeading(page)).toBeVisible();
    await expect(petImage(page, 'está bien', 'adulto')).toBeVisible();
    await okayButton(page).click();
    await expect(home(page)).toBeVisible();
    await expect(petImage(page, 'está bien', 'adulto')).toBeVisible();
    await expect(growButton(page)).toHaveCount(0);
    expect(storedPet(KID)).toMatchObject({ stage: 'adult', name: PET, version: 2 });
    expect(storedPet(KID)?.evolved_at).not.toBeNull();
    await page.reload();
    await expect(petImage(page, 'está bien', 'adulto')).toBeVisible();
  });

  test('E02-REQ-106: «¡Está creciendo!» is under the meters and above the keys', {
    tag: '@desktop',
  }, async ({ page }) => {
    await atHomeWith(page);

    const main = await growButton(page).boundingBox();
    for (const meter of await page.getByRole('meter').all()) {
      const box = await meter.boundingBox();
      expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(main?.y ?? 0);
    }
    const key = await careKey(page, 'feed').boundingBox();
    expect((main?.y ?? 0) + (main?.height ?? 0)).toBeLessThanOrEqual(key?.y ?? 0);
  });

  for (const [how, seed] of [
    ['sad', { stats: { food: 1000 }, wellbeing: 'sad' }],
    ['sick', { stats: { food: 0 }, wellbeing: 'sick' }],
    ['asleep', { asleep: true }],
  ] as const) {
    test(`E02-REQ-106, E02-REQ-95: offered and accepted while ${how}`, async ({ page }) => {
      await atHomeWith(page, seed);

      await growButton(page).click();

      await expect(grownHeading(page)).toBeVisible();
      expect(storedPet(KID)?.stage).toBe('adult');
    });
  }

  test('E02-REQ-94: a baby that is not ready has no button', async ({ page }) => {
    await atHomeWith(page, { growthMinutes: MINUTES_TO_GROW - 10 });

    await expect(page.getByRole('meter')).toHaveCount(4);
    await expect(growButton(page)).toHaveCount(0);
  });

  test('E02-REQ-106: it stays sunken until the answer, and no key sends meanwhile', async ({
    page,
  }) => {
    await atHomeWith(page, { stats: { food: 2000 } });
    const sent = commands(page);
    const release = await hold(page, EVOLVE);

    await growButton(page).click();

    await expect.poll(() => sent.length).toBe(1);
    await expect(growButton(page)).toHaveCSS('box-shadow', 'none');
    await expect(grownHeading(page), 'only after the server confirms').toHaveCount(0);
    await growButton(page).click({ force: true });
    await careKey(page, 'feed').click({ force: true });
    expect(sent).toHaveLength(1);
    release();
    await expect(grownHeading(page)).toBeVisible();
  });

  for (const [how, answer] of [
    ['the network fails', null],
    ['the server answers internal', failure(500, 'internal')],
  ] as const) {
    test(`E02-REQ-106: when ${how}, «Reintentar» in Casa sends the same commandId`, async ({
      page,
    }) => {
      await atHomeWith(page);
      const sent = commands(page);
      await page.route(`**${EVOLVE}`, (route) => (answer ? route.fulfill(answer) : route.abort()), {
        times: 1,
      });

      await growButton(page).click();

      await expect(said(page, LABELS.actionFailed)).toBeVisible();
      await expect(home(page)).toBeVisible();
      await expect(grownHeading(page)).toHaveCount(0);
      await retry(page).click();
      await expect(grownHeading(page)).toBeVisible();
      expect(sent).toHaveLength(2);
      expect(sent[1]).toEqual(sent[0]);
    });
  }

  test('E02-REQ-106, E02-REQ-95: a lost answer and «Reintentar» grow it once', async ({ page }) => {
    await atHomeWith(page);
    await loseAnswer(page, EVOLVE);

    await growButton(page).click();
    await expect(said(page, LABELS.actionFailed)).toBeVisible();
    await retry(page).click();

    await expect(grownHeading(page)).toBeVisible();
    expect(storedPet(KID)?.version).toBe(2);
  });

  test('E02-REQ-140: at the limit of the day it says so and stays a baby', async ({ page }) => {
    await atHomeWith(page);
    reachDailyLimit(KID);

    await growButton(page).click();

    await expect(said(page, LABELS.dailyLimit)).toBeVisible();
    await expect(retry(page)).toHaveCount(0);
    await expect(grownHeading(page)).toHaveCount(0);
    expect(storedPet(KID)?.stage).toBe('baby');
  });

  test('E02-REQ-106: without connection the button is off and sends nothing', async ({ page }) => {
    await atHomeWith(page);
    const sent = commands(page);
    await page.context().setOffline(true);

    await expectOfflineBand(page);
    await expectDisabledStyle(growButton(page));
    await growButton(page).click({ force: true });
    expect(sent).toEqual([]);
  });

  test('E02-REQ-96: grown on another device, Casa reads again and says «¡Ya ha crecido!»', async ({
    page,
  }) => {
    await atHomeWith(page);
    changePet(KID, `stage = 'adult', evolved_at = ${Date.now()}`);

    await growButton(page).click();

    await expect(announced(page, LABELS.alreadyGrown)).toBeAttached();
    await expect(petImage(page, 'está bien', 'adulto')).toBeVisible();
    await expect(growButton(page)).toHaveCount(0);
    await expect(grownHeading(page)).toHaveCount(0);
  });

  test('E02-REQ-96: no longer ready, Casa reads again and says «Ha cambiado. Mira otra vez»', async ({
    page,
  }) => {
    await atHomeWith(page);
    changePet(KID, 'growth_minutes = 0');

    await growButton(page).click();

    await expect(announced(page, LABELS.hasChanged)).toBeAttached();
    await expect(growButton(page)).toHaveCount(0);
  });

  test('E02-REQ-106: «¡Vale!» works at once, the only button; forward does not open it again', async ({
    page,
  }) => {
    await atHomeWith(page);

    await growButton(page).click();
    await expect(grownHeading(page)).toBeVisible();
    await expect(page.getByRole('button')).toHaveCount(1);
    await expect(backButton(page)).toHaveCount(0);
    await okayButton(page).click();

    await expect(petImage(page, 'está bien', 'adulto')).toBeVisible();
    await page.goForward();
    await expect(home(page)).toBeVisible();
    await expect(grownHeading(page)).toHaveCount(0);
  });

  test('E02-REQ-106: the back of the browser goes to Casa with the adult, and forward stays', async ({
    page,
  }) => {
    await atHomeWith(page);
    await growButton(page).click();
    await expect(grownHeading(page)).toBeVisible();

    await page.goBack();

    await expect(home(page)).toBeVisible();
    await expect(grownHeading(page)).toHaveCount(0);
    await expect(petImage(page, 'está bien', 'adulto')).toBeVisible();
    await page.goForward();
    await expect(home(page)).toBeVisible();
    await expect(grownHeading(page)).toHaveCount(0);
  });

  /** E03: the still baby and the sparkle before the adult, or only the baby with less motion. */
  for (const { how, reducedMotion, stored, after } of [
    { how: 'with motion', reducedMotion: 'no-preference', stored: false, after: 1400 },
    { how: 'with prefers-reduced-motion', reducedMotion: 'reduce', stored: false, after: 1000 },
    { how: 'with «Menos movimiento»', reducedMotion: 'no-preference', stored: true, after: 1000 },
  ] as const) {
    test(`E02-REQ-106: ${how}, the adult comes ${after} ms after the answer`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion });
      if (stored) await page.addInitScript(() => localStorage.setItem('less-motion', 'true'));
      await atHomeWith(page);
      await watchGrowth(page, LABELS.petAlt(PET, 'adulto', 'está bien'));

      await growButton(page).click();
      await expect(petImage(page, 'está bien', 'adulto')).toBeVisible();

      const delay = await growthDelay(page);
      // Timers are never early; how late they are depends on the machine.
      expect(delay).toBeGreaterThanOrEqual(after - 20);
      expect(delay).toBeLessThan(after + 500);
      if (after === 1000) await expectStill(page);
    });
  }
});

test.describe('within reach of the thumb', () => {
  /** What is left under it in the window. */
  const under = async (page: Page, target: Locator) => {
    const box = await target.boundingBox();
    if (!box) throw new Error('not on screen');
    return (page.viewportSize()?.height ?? 0) - box.y - box.height;
  };

  for (const [width, height] of [
    [360, 740],
    [412, 915],
    [1280, 800],
  ] as const) {
    test(`E02-REQ-106: at ${width} × ${height}, «¡Vale!» and «Listo» are at the bottom`, {
      tag: '@desktop',
    }, async ({ page }) => {
      await page.setViewportSize({ width, height });
      givePet(KID, { warmth: 5 });
      await enterFamily(page, KID);
      await openNaming(page);
      const naming = await under(page, readyButton(page));
      await petName(page).fill(PET);
      await readyButton(page).click();
      await closeNewSpecies(page);
      await expectBorn(page, PET);
      changePet(KID, `growth_minutes = ${MINUTES_TO_GROW}`);
      await page.reload();
      await growButton(page).click();
      await expect(grownHeading(page)).toBeVisible();

      expect(await under(page, okayButton(page))).toBe(naming);
      expect(naming).toBeGreaterThanOrEqual(0);
      expect(naming).toBeLessThanOrEqual(24);
    });
  }
});

test.describe('«Cambiar nombre» in Casa', () => {
  const open = async (page: Page, seed: PetSeed = {}) => {
    await atHomeWith(page, { growthMinutes: 0, ...seed });
    await headerName(page).click();
    await expect(sheet(page)).toBeVisible();
  };

  test('E02-REQ-107: the name is a button after «Yo», and opens the sheet with it written', {
    tag: '@desktop',
  }, async ({ page }) => {
    await atHomeWith(page, { growthMinutes: 0 });
    await tabTo(page, meButton(page));
    await page.keyboard.press('Tab');
    await expect(headerName(page)).toBeFocused();

    await page.keyboard.press('Enter');

    await expect(sheet(page)).toBeVisible();
    await expect(sheetName(page)).toHaveValue(PET);
    await expect(saveButton(page)).toBeVisible();
    await expect(closeButton(page)).toBeVisible();
  });

  test('E02-REQ-107, E02-REQ-97: confirmed, it closes, says «Guardado» and shows the new name', async ({
    page,
  }) => {
    await open(page);

    await sheetName(page).fill('  Musgo  ');
    await saveButton(page).click();

    await expect(sheet(page)).toHaveCount(0);
    await expect(said(page, LABELS.saved)).toBeVisible();
    await expect(headerName(page, 'Musgo')).toBeVisible();
    await expect(petImage(page, 'está bien')).toHaveCount(0);
    expect(storedPet(KID)).toMatchObject({ name: 'Musgo', version: 2 });
    await page.reload();
    await expect(headerName(page, 'Musgo')).toBeVisible();
  });

  for (const [how, leave] of [
    ['«Cerrar»', (page: Page) => closeButton(page).click()],
    ['Esc', (page: Page) => page.keyboard.press('Escape')],
    ['the back of the browser', (page: Page) => page.goBack()],
  ] as const) {
    test(`E02-REQ-107: ${how} closes without sending and the focus goes back`, async ({ page }) => {
      await open(page);
      const sent = commands(page);
      await sheetName(page).fill('Musgo');

      await leave(page);

      await expect(sheet(page)).toHaveCount(0);
      await expect(home(page)).toBeVisible();
      await expect(headerName(page)).toBeFocused();
      expect(sent).toEqual([]);
      expect(storedPet(KID)?.name).toBe(PET);
    });
  }

  test('E02-REQ-107: while it is sent, nothing closes it', async ({ page }) => {
    await open(page);
    const sent: string[] = [];
    page.on('request', (r) => {
      if (r.method() === 'POST') sent.push(new URL(r.url()).pathname);
    });
    const release = await hold(page, RENAME);
    await sheetName(page).fill('Musgo');
    await saveButton(page).click();
    await expect.poll(() => sent.length).toBe(1);

    await closeButton(page).click({ force: true });
    await page.keyboard.press('Escape');
    await page.goBack();
    await saveButton(page).click({ force: true });
    await page.waitForTimeout(300);

    await expect(sheet(page)).toBeVisible();
    expect(sent).toHaveLength(1);
    release();
    await expect(sheet(page)).toHaveCount(0);
    await expect(headerName(page, 'Musgo')).toBeVisible();
    await expect(home(page)).toBeVisible();
  });

  test('E02-REQ-107, E02-REQ-99: a name that is not valid says so and sends nothing', async ({
    page,
  }) => {
    await open(page);
    const sent: string[] = [];
    page.on('request', (r) => {
      if (r.method() === 'POST') sent.push(r.url());
    });

    for (const name of ['', '   ', 'Brote!']) {
      await sheetName(page).fill(name);
      await saveButton(page).click();
      await expect(said(page, LABELS.invalidName), `«${name}»`).toBeVisible();
      await expect(sheet(page)).toBeVisible();
    }
    expect(sent).toEqual([]);
  });

  for (const [how, answer] of [
    ['the network fails', null],
    ['the server answers internal', failure(500, 'internal')],
  ] as const) {
    test(`E02-REQ-107: when ${how}, «Reintentar» in the sheet with what was written`, async ({
      page,
    }) => {
      await open(page);
      await page.route(`**${RENAME}`, (route) => (answer ? route.fulfill(answer) : route.abort()), {
        times: 1,
      });
      await sheetName(page).fill('Musgo');

      await saveButton(page).click();

      await expect(said(page, LABELS.actionFailed)).toBeVisible();
      await expect(sheetName(page)).toHaveValue('Musgo');
      await retry(page).click();
      await expect(sheet(page)).toHaveCount(0);
      await expect(headerName(page, 'Musgo')).toBeVisible();
    });
  }

  test('E02-REQ-107: after 10 s without an answer it offers «Reintentar»', async ({ page }) => {
    await open(page);
    await page.route(`**${RENAME}`, () => {}, { times: 1 });
    await sheetName(page).fill('Musgo');

    await saveButton(page).click();

    await expect(retry(page)).toBeVisible({ timeout: 15_000 });
    await expect(said(page, LABELS.actionFailed)).toBeVisible();
    await expect(sheetName(page)).toHaveValue('Musgo');
    await retry(page).click();
    await expect(headerName(page, 'Musgo')).toBeVisible();
  });

  test('E02-REQ-140, E02-REQ-107: at the limit of the day it says so, without «Reintentar»', async ({
    page,
  }) => {
    await open(page);
    reachDailyLimit(KID);
    await sheetName(page).fill('Musgo');

    await saveButton(page).click();

    await expect(said(page, LABELS.dailyLimit)).toBeVisible();
    await expect(sheet(page)).toBeVisible();
    await expect(retry(page)).toHaveCount(0);
    expect(storedPet(KID)?.name).toBe(PET);
  });
});

test.describe('the sheet of «Cambiar nombre»', () => {
  /** Twelve characters of the usual widths. */
  const TWELVE = 'Brote Grande';

  for (const [how, width, height, doubled] of [
    ['at 360 × 740', 360, 740, false],
    ['at 320 px with text at 200 %', 320, 640, true],
    ['on a wide window', 1280, 800, false],
  ] as const) {
    test(`E02-REQ-107: ${how}, it is at the bottom, 80 % high at most, with «Guardar» in sight`, {
      tag: '@desktop',
    }, async ({ page }) => {
      await page.setViewportSize({ width, height });
      if (doubled) await doubleTextSize(page);
      ready({ name: TWELVE, growthMinutes: 0 });
      await enterFamily(page, KID);

      await headerName(page, TWELVE).click();

      const place = () =>
        sheet(page).evaluate((element) => {
          const { left, right, top, bottom } = element.getBoundingClientRect();
          const { borderTopLeftRadius, borderBottomLeftRadius } = getComputedStyle(element);
          return {
            left,
            right: window.innerWidth - right,
            bottom: Math.round(window.innerHeight - bottom),
            low: (bottom - top) / window.innerHeight <= 0.801,
            corners: [borderTopLeftRadius, borderBottomLeftRadius],
          };
        });
      const side = Math.max(0, (width - 420) / 2);
      await expect
        .poll(place)
        .toEqual({ left: side, right: side, bottom: 0, low: true, corners: ['8px', '0px'] });
      await expectInSight(saveButton(page));
      await expectInSight(closeButton(page));
      const field = await sheetName(page).evaluate((element: HTMLInputElement) => ({
        spare: element.clientWidth - element.scrollWidth,
        share: element.offsetWidth / (element.closest('dialog')?.clientWidth ?? 0),
        height: element.offsetHeight,
      }));
      expect(field.spare, 'the twelve characters fit').toBeGreaterThanOrEqual(0);
      expect(field.share).toBeGreaterThan(0.9);
      expect(field.height).toBeGreaterThanOrEqual(48);

      await sheetName(page).fill('Brote!');
      await saveButton(page).click();
      await expectInSight(said(page, LABELS.invalidName));
      await expectInSight(saveButton(page));
      await page.route(`**${RENAME}`, (route) => route.abort());
      await sheetName(page).fill('Musgo');
      await saveButton(page).click();
      await expectInSight(said(page, LABELS.actionFailed));
      await retry(page).scrollIntoViewIfNeeded();
      await expectInSight(retry(page));
      await expectInSight(saveButton(page));
      await expect.poll(place).toMatchObject({ bottom: 0, low: true });
    });
  }

  for (const [how, reducedMotion, moves] of [
    ['with motion it comes up', 'no-preference', true],
    ['with less motion it is there at once', 'reduce', false],
  ] as const) {
    test(`E02-REQ-107: ${how}`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion });
      await atHomeWith(page, { growthMinutes: 0 });

      await headerName(page).click();

      await expect(sheet(page)).toBeVisible();
      const animation = await sheet(page).evaluate(
        (element) => getComputedStyle(element).animationName,
      );
      expect(animation !== 'none').toBe(moves);
      if (!moves) await expectStill(page);
    });
  }

  test('E02-REQ-107: «Reintentar» leaves the focus on what the sheet says', {
    tag: '@desktop',
  }, async ({ page }) => {
    await atHomeWith(page, { growthMinutes: 0 });
    await headerName(page).click();
    await page.route(`**${RENAME}`, (route) => route.abort());
    await sheetName(page).fill('Musgo');
    await saveButton(page).click();
    await expect(retry(page)).toBeVisible();

    await retry(page).focus();
    await page.keyboard.press('Enter');

    await expect(retry(page)).toBeVisible();
    await expectFocusOn(page, LABELS.actionFailed);
  });
});

/** «Sus Carogotchis» of the kid: a baby `Brote` and an egg that is newer. */
const kidsPets = () => {
  ready({ growthMinutes: 0 });
  addPet(KID);
};

async function atMyFamily(page: Page) {
  await enterFamily(page, TUTOR);
  await openMyFamily(page);
  // The list has been read: what a test changes next in the database must not reach it.
  await expect(memberItem(page, KID)).toBeVisible();
}

async function atClanMembers(page: Page) {
  const clanName = String(localRow('SELECT name FROM clans')?.name);
  await reachPinPad(page, credentials);
  await typePin(page, credentials.temporaryPin);
  await chooseTwice(page, PIN);
  await expect(home(page)).toBeVisible();
  await openClan(page, clanName);
  await unfoldMembers(page, FAMILY.name);
}

/** Opens the sheet of one row of the open card and writes another name. */
async function writeName(page: Page, member: string, from: string, to: string) {
  const card = await openCard(page, member);
  await renameButtons(petRow(card, from)).click();
  await expect(sheetName(page)).toHaveValue(from);
  await sheetName(page).fill(to);
  await saveButton(page).click();
  return card;
}

test.describe('«Sus Carogotchis»', () => {
  for (const [where, go] of [
    ['«Mi Familia»', atMyFamily],
    ['Clan (administración)', atClanMembers],
  ] as const) {
    test(`E02-REQ-108, E02-REQ-104: in ${where}, one row for each, the egg without «Cambiar nombre»`, {
      tag: '@desktop',
    }, async ({ page }) => {
      kidsPets();
      await go(page);

      const card = await openCard(page, KID);

      await expect(petsHeading(card)).toBeVisible();
      const [baby, egg] = [petRow(card, PET), petRow(card, LABELS.egg)];
      await expect(baby).toHaveCount(1);
      await expect(egg).toHaveCount(1);
      expect((await baby.boundingBox())?.y).toBeLessThan((await egg.boundingBox())?.y ?? 0);
      await expect(baby.getByRole('img')).toBeVisible();
      await expect(egg.getByRole('img')).toBeVisible();
      await expect(renameButtons(baby)).toHaveAccessibleDescription(PET);
      await expect(renameButtons(egg)).toHaveCount(0);
      await expect(renameButtons(card)).toHaveCount(1);
    });

    test(`E02-REQ-108: in ${where}, a Member without any reads «Aún sin Carogotchi»`, async ({
      page,
    }) => {
      await go(page);

      const card = await openCard(page, NEWCOMER);

      await expect(petsHeading(card)).toBeVisible();
      await expect(card.getByText(LABELS.noPetYet, { exact: true })).toBeVisible();
      await expect(renameButtons(card)).toHaveCount(0);
    });

    test(`E02-REQ-108, E02-REQ-103: in ${where}, renames it, says «Guardado» and records it`, async ({
      page,
    }) => {
      kidsPets();
      await go(page);
      localSql('DELETE FROM security_events');

      const card = await writeName(page, KID, PET, 'Musgo');

      await expect(sheet(page)).toHaveCount(0);
      await expect(said(page, LABELS.saved)).toBeVisible();
      await expect(said(page, LABELS.done)).toHaveCount(0);
      await expect(petRow(card, 'Musgo')).toHaveCount(1);
      expect(storedPet(KID)).toMatchObject({ name: 'Musgo', version: 2 });
      expect(
        localRow("SELECT COUNT(*) AS n FROM security_events WHERE type = 'carogotchi_renamed'")?.n,
      ).toBe(1);
    });
  }

  test('E02-REQ-100, E02-REQ-108: another administrator of the Family: only their Carogotchis', async ({
    page,
  }) => {
    ready({ growthMinutes: 0 }, SECOND_TUTOR);
    await atMyFamily(page);

    const card = await openCard(page, SECOND_TUTOR);

    await expect(card.getByText(LABELS.resetByClanAdmin)).toBeVisible();
    await expect(petsHeading(card)).toBeVisible();
    for (const name of [LABELS.renameMember, LABELS.resetPin, LABELS.retire]) {
      await expect(button(card, name)).toHaveCount(0);
    }
    await renameButtons(petRow(card, PET)).click();
    await sheetName(page).fill('Musgo');
    await saveButton(page).click();
    await expect(said(page, LABELS.saved)).toBeVisible();
    await expect(petRow(card, 'Musgo')).toHaveCount(1);
    expect(storedPet(SECOND_TUTOR)?.name).toBe('Musgo');
  });

  test('E02-REQ-108: one’s own row does not open, so it has no list', async ({ page }) => {
    ready({ growthMinutes: 0 }, TUTOR);
    await atMyFamily(page);

    await expect(memberItem(page, TUTOR)).toBeVisible();
    await expect(button(memberItem(page, TUTOR), TUTOR)).toHaveCount(0);
    await expect(page.getByRole('heading', { name: LABELS.theirPets })).toHaveCount(0);
  });

  for (const [how, leave] of [
    ['«Cerrar»', (page: Page) => closeButton(page).click()],
    ['Esc', (page: Page) => page.keyboard.press('Escape')],
    ['the back of the browser', (page: Page) => page.goBack()],
  ] as const) {
    test(`E02-REQ-108: ${how} closes the sheet and the focus goes back to its row`, async ({
      page,
    }) => {
      kidsPets();
      await atMyFamily(page);
      const card = await openCard(page, KID);
      const opener = renameButtons(petRow(card, PET));
      await opener.click();
      await expect(sheet(page)).toBeVisible();

      await leave(page);

      await expect(sheet(page)).toHaveCount(0);
      await expect(headingOne(page, LABELS.myFamily)).toBeVisible();
      await expect(opener).toBeFocused();
    });
  }

  test('E02-REQ-100: with a PIN that is not recent it asks for it and then saves by itself', async ({
    page,
  }) => {
    kidsPets();
    await atMyFamily(page);
    makePinStale(TUTOR);

    await writeName(page, KID, PET, 'Musgo');

    await expect(headingOne(page, LABELS.writePinToGoOn)).toBeVisible();
    expect(storedPet(KID)?.name).toBe(PET);
    await typePin(page, PIN);
    await expect(said(page, LABELS.saved)).toBeVisible();
    await expect(sheet(page)).toHaveCount(0);
    expect(storedPet(KID)).toMatchObject({ name: 'Musgo', version: 2 });
  });

  for (const [how, leave] of [
    ['«Atrás»', (page: Page) => backButton(page).click()],
    ['the back of the browser', (page: Page) => page.goBack()],
  ] as const) {
    test(`E02-REQ-100: ${how} from the PIN returns to the sheet and saves nothing`, async ({
      page,
    }) => {
      kidsPets();
      await atMyFamily(page);
      makePinStale(TUTOR);
      await writeName(page, KID, PET, 'Musgo');
      await expect(headingOne(page, LABELS.writePinToGoOn)).toBeVisible();

      await leave(page);

      await expect(headingOne(page, LABELS.writePinToGoOn)).toHaveCount(0);
      await expect(sheetName(page)).toHaveValue('Musgo');
      expect(storedPet(KID)).toMatchObject({ name: PET, version: 1 });
    });
  }

  test('E02-REQ-108, E02-REQ-100: closed after coming back from the PIN, the focus goes back to its row', async ({
    page,
  }) => {
    kidsPets();
    await atMyFamily(page);
    makePinStale(TUTOR);
    const card = await writeName(page, KID, PET, 'Musgo');
    await expect(headingOne(page, LABELS.writePinToGoOn)).toBeVisible();
    await backButton(page).click();
    await expect(sheetName(page)).toHaveValue('Musgo');

    await closeButton(page).click();

    await expect(sheet(page)).toHaveCount(0);
    await expect(renameButtons(petRow(card, PET))).toBeFocused();
  });

  for (const [status, code] of [
    [403, 'forbidden'],
    [404, 'not_found'],
  ] as const) {
    test(`E02-REQ-108: a rename answered ${code} says it failed, without «Reintentar», and reads again`, async ({
      page,
    }) => {
      kidsPets();
      await atMyFamily(page);
      let reads = 0;
      page.on('request', (r) => {
        if (/\/api\/members\/[^/]+\/carogotchis$/.test(new URL(r.url()).pathname)) reads += 1;
      });
      await page.route(`**${RENAME}`, (route) => route.fulfill(failure(status, code)));
      const card = await openCard(page, KID);
      await renameButtons(petRow(card, PET)).click();
      await expect.poll(() => reads).toBeGreaterThan(0);
      const before = reads;
      await sheetName(page).fill('Musgo');

      await saveButton(page).click();

      await expect(said(page, LABELS.actionFailed)).toBeVisible();
      await expect(retry(page)).toHaveCount(0);
      await expect.poll(() => reads).toBeGreaterThan(before);
    });
  }

  test('E02-REQ-108: «Un momento…» while it is read, «Reintentar» when it fails', async ({
    page,
  }) => {
    kidsPets();
    await atMyFamily(page);
    let release = () => {};
    const released = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route(
      `**${PETS}`,
      async (route) => {
        await released;
        await route.abort();
      },
      { times: 1 },
    );

    const card = await openCard(page, KID);

    await expect(said(page, LABELS.loading)).toBeVisible();
    release();
    await expect(said(page, LABELS.actionFailed)).toBeVisible();
    await button(card, LABELS.retry).click();
    await expect(petRow(card, PET)).toHaveCount(1);
  });

  for (const [how, member] of [
    ['with a list', KID],
    ['without any', NEWCOMER],
  ] as const) {
    test(`E02-REQ-108: ${how}, after «Reintentar» the focus is on «Sus Carogotchis»`, {
      tag: '@desktop',
    }, async ({ page }) => {
      kidsPets();
      await atMyFamily(page);
      await page.route(`**${PETS}`, (route) => route.abort(), { times: 1 });
      const card = await openCard(page, member);
      const again = button(card, LABELS.retry);
      await expect(again).toBeVisible();

      await again.focus();
      await page.keyboard.press('Enter');

      await expect(card.getByText(member === KID ? PET : LABELS.noPetYet)).toBeVisible();
      await expectFocusOn(page, LABELS.theirPets);
    });
  }

  test('E02-REQ-104, E02-REQ-108: retired meanwhile, the list of Members is read again', async ({
    page,
  }) => {
    await atMyFamily(page);
    retireProfile(KID);

    await button(memberItem(page, KID), KID).click();

    await expect(page.getByText(KID, { exact: true })).toHaveCount(0);
  });
});

test.describe('who may, from a browser', () => {
  test('E02-REQ-110, E02-REQ-101: a family admin cannot rename the Carogotchi of another Family', {
    tag: '@ci',
  }, async ({ page }) => {
    addFamily(NEXT_DOOR.name, NEXT_DOOR.code);
    addMembers(NEXT_DOOR.name, [NEIGHBOUR_KID], PIN);
    givePet(NEIGHBOUR_KID, { name: PET });
    await enterFamily(page, TUTOR);
    const theirs = storedPet(NEIGHBOUR_KID);

    const answer = await post(page, `/api/carogotchis/${theirs?.id}/rename`, {
      memberId: memberId(TUTOR),
      name: 'Ajeno',
    });

    expect(answer).toEqual({ status: 403, code: 'forbidden' });
    expect(storedPet(NEIGHBOUR_KID)).toEqual(theirs);
  });
});

/** Two tabs of a shared tablet have one session: that of whoever entered last. */
test.describe('a tab left open on another profile', () => {
  /** In another tab, whoever is in `page` leaves and `name` enters. */
  async function entersInAnotherTab(page: Page, name: string) {
    // Without this answer the tab cannot learn from «Yo» that the session is now of another.
    await page.route('**/api/me', (route) => route.abort());
    const other = await page.context().newPage();
    await other.goto('/');
    await expect(home(other)).toBeVisible();
    await signOut(other);
    await profile(other, name).click();
    await typePin(other, PIN);
    await expect(home(other)).toBeVisible();
  }

  test('INV-10: the Casa of the owner does not rename as an administrator', async ({ page }) => {
    await atHomeWith(page, { growthMinutes: 0 });
    // Only the answer to the rename can tell that the session is of another.
    await page.route('**/api/carogotchis', (route) => route.abort());
    await entersInAnotherTab(page, TUTOR);
    await headerName(page).click();
    await sheetName(page).fill('Musgo');
    const answered = page.waitForResponse(`**${RENAME}`);

    await saveButton(page).click();

    expect((await answered).status()).toBe(403);
    await expect(headerName(page)).toHaveCount(0);
    await expect(sheet(page)).toHaveCount(0);
    expect(storedPet(KID)).toMatchObject({ name: PET, version: 1 });
  });

  test('INV-10: «Mi Familia» of an administrator does not rename as another one', async ({
    page,
  }) => {
    kidsPets();
    await atMyFamily(page);
    const card = await openCard(page, KID);
    await expect(petRow(card, PET)).toHaveCount(1);
    await entersInAnotherTab(page, SECOND_TUTOR);
    const answered = page.waitForResponse(`**${RENAME}`);

    await renameButtons(petRow(card, PET)).click();
    await sheetName(page).fill('Musgo');
    await saveButton(page).click();

    expect((await answered).status()).toBe(403);
    await expect(said(page, LABELS.actionFailed)).toBeVisible();
    expect(storedPet(KID)).toMatchObject({ name: PET, version: 1 });
  });
});

test.describe('320 px and text at 200 %', () => {
  /** Twelve characters: the widest letters, and figures. */
  const WIDE = 'WWWWWWWW 007';

  const fits = async (page: Page) => expect(await sidewaysScroll(page)).toBeLessThanOrEqual(0);

  for (const [how, doubled] of [
    ['at 320 px', false],
    ['at 320 px with text at 200 %', true],
  ] as const) {
    test(`E02-REQ-106, E02-REQ-107: ${how}, Casa, the sheet and the grown screen fit`, {
      tag: '@desktop',
    }, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      if (doubled) await doubleTextSize(page);
      ready({ name: WIDE });
      await enterFamily(page, KID);

      await expectUncut(headerName(page, WIDE));
      await expectUncut(growButton(page));
      await fits(page);
      await headerName(page, WIDE).click();
      await expectUncut(saveButton(page));
      await expectUncut(closeButton(page));
      await fits(page);
      await closeButton(page).click();
      await growButton(page).click();
      await expectUncut(grownHeading(page, WIDE));
      await expectUncut(okayButton(page));
      await fits(page);
    });

    test(`E02-REQ-108: ${how}, «Sus Carogotchis» fits`, { tag: '@desktop' }, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      if (doubled) await doubleTextSize(page);
      ready({ name: WIDE, growthMinutes: 0 });
      addPet(KID);
      await atMyFamily(page);

      const card = await openCard(page, KID);

      await expectUncut(petsHeading(card));
      await expectUncut(card.getByText(WIDE, { exact: true }));
      await expectUncut(renameButtons(petRow(card, WIDE)));
      await fits(page);
    });
  }
});

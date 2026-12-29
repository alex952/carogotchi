/**
 * Story 2.6: the clan admin reads how the Clan is doing. Screens in
 * `apps/api/test/CONTRACTS-2.6.md`; texts in `support/labels.ts`. No week closes while these run, or
 * one may have: closed weeks are invented answers, and no test counts on what the server has.
 */

import { metricsResponseSchema } from '../../packages/contracts/src/metrics';
import { type Credentials, freshClanAdmin } from '../support/clan';
import { findFamily } from '../support/clan-admin';
import { useOwnAddress } from '../support/client';
import {
  addFamily,
  addMembers,
  expireClanAdminSessions,
  localRow,
  makeClanAdminPinStale,
  removeFamily,
} from '../support/database';
import { backButton, doubleTextSize, eraseKey, heading, home, typePin } from '../support/entry';
import { expectOfflineBand } from '../support/entry-notices';
import {
  enter,
  expectFocusOn,
  expectFocusSomewhere,
  expectUncut,
  headingOne,
  sidewaysScroll,
} from '../support/families';
import { LABELS } from '../support/labels';
import { phoneOfFamily } from '../support/members';
import {
  atClan,
  cardOf,
  expectWeek,
  FAMILY,
  gate,
  inventedWeek,
  KID,
  lines,
  NO_WEEK,
  nextWeek,
  ok,
  openProgress,
  PATH,
  PIN,
  previousWeek,
  progressButton,
  progressHeading,
  readFromPage,
  refusal,
  serveMetrics,
  serveWeeks,
  text,
  top,
  weekHeading,
} from '../support/metrics';
import { comeBackToTheApp, expectInSight, expectNumericFigures } from '../support/pin-session';
import { retiredToggle } from '../support/retirement';
import { expect, type Page, test } from '../support/test';

test.skip(!!process.env.E2E_BASE_URL, 'needs the local operator secret and a local database');
test.beforeEach(({ context, baseURL }) => useOwnAddress(context, baseURL as string));

let credentials: Credentials;
let clanName: string;

test.beforeEach(async ({ request, baseURL }) => {
  removeFamily(FAMILY.name);
  credentials = await freshClanAdmin(request, baseURL as string);
  clanName = String(localRow('SELECT name FROM clans')?.name);
  addFamily(FAMILY.name, FAMILY.code);
  addMembers(FAMILY.name, [KID], PIN);
});
test.afterEach(() => removeFamily(FAMILY.name));

const signedIn = (page: Page) => atClan(page, credentials, clanName);
const atClanHeading = (page: Page) => headingOne(page, clanName);
const WARNINGS = [LABELS.singleMemberFamilies, LABELS.longSick] as const;

test('E02-REQ-135, E02-REQ-130, E02-REQ-132: a Member is refused, and the clan admin reads how the Clan is doing', {
  tag: '@ci',
}, async ({ page, browser, baseURL }) => {
  await test.step('a Member gets `forbidden` from the server', async () => {
    const phone = await phoneOfFamily(browser, baseURL as string, FAMILY.code);
    await enter(phone, KID, PIN);
    const refused = await readFromPage(phone);
    expect(refused.status).toBe(403);
    expect(refused.body).toMatchObject({ error: { code: 'forbidden' } });
    await phone.context().close();
  });

  await test.step('the clan admin sees what the server answers', async () => {
    await signedIn(page);
    await openProgress(page);
    const answer = await readFromPage(page);
    expect(answer.status).toBe(200);
    const found = metricsResponseSchema.parse(answer.body);
    if (found.week === null) {
      await expect(text(page, LABELS.noClosedWeeks)).toBeVisible();
    } else {
      const { okr1, okr2 } = found;
      await expect(weekHeading(page, found.week)).toBeVisible();
      await expect(
        text(page, LABELS.activeFamilies(okr1.activeFamilies, okr1.families)),
      ).toBeVisible();
      await expect(
        text(page, LABELS.constantMembers(okr2.constantMembers, okr2.members)),
      ).toBeVisible();
    }
  });

  await test.step('with a closed week, its figures', async () => {
    await backButton(page).click();
    await expect(atClanHeading(page)).toBeVisible();
    await serveWeeks(page, 3, { families: [3, 4], members: [12, 30] });
    await openProgress(page);
    await expect(weekHeading(page, 3)).toBeVisible();
    await expect(text(page, LABELS.activeFamilies(3, 4))).toBeVisible();
    await expect(text(page, LABELS.constantMembers(12, 30))).toBeVisible();
  });
});

test('E02-REQ-132, E02-REQ-130: the button is between the retired Members and the Families, and asks for no PIN', {
  tag: '@desktop',
}, async ({ page }) => {
  await serveWeeks(page, 3);
  await signedIn(page);
  const family = await findFamily(page, FAMILY.name);
  expect(await top(progressButton(page))).toBeGreaterThan(await top(retiredToggle(page)));
  expect(await top(progressButton(page))).toBeLessThan(await top(family));
  makeClanAdminPinStale();

  await openProgress(page);

  await expectWeek(page, 3);
  await expect(page.getByText(LABELS.writePinToGoOn)).toHaveCount(0);
});

test('E02-REQ-132: it opens on the latest closed week, in the order of the screen and of the focus', {
  tag: '@desktop',
}, async ({ page }) => {
  const asked = await serveWeeks(page, 3);
  await signedIn(page);
  await openProgress(page);
  await expectWeek(page, 3);
  expect(asked).toEqual(['']);

  const order = [
    backButton(page),
    progressHeading(page),
    weekHeading(page, 3),
    previousWeek(page),
    text(page, LABELS.activeFamilies(3, 4)),
    text(page, LABELS.constantMembers(13, 30)),
  ];
  const tops: number[] = [];
  for (const part of order) tops.push(await top(part));
  expect(tops, `tops: ${tops}`).toEqual([...tops].sort((one, other) => one - other));
  expect(await top(nextWeek(page))).toBeGreaterThanOrEqual(await top(previousWeek(page)));
  await expect(page.getByRole('status').getByRole('heading', { level: 2 })).toHaveText(
    LABELS.week(3),
  );

  // The focus is on the screen, not on one of its buttons.
  await expectFocusSomewhere(page);
  await expect
    .poll(() =>
      page.evaluate(() => {
        const active = document.activeElement;
        return !!active && (active.tagName === 'H1' || !!active.querySelector('h1'));
      }),
    )
    .toBe(true);

  // Week 2 has both buttons, so that Tab passes through them.
  await previousWeek(page).click();
  await expectWeek(page, 2);
  await backButton(page).focus();
  await page.keyboard.press('Tab');
  await expect(previousWeek(page)).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(nextWeek(page)).toBeFocused();
});

test('E02-REQ-132: one card with the two figures, large and legible, and no dates or percentages', async ({
  page,
}) => {
  await serveWeeks(page, 3, { families: [3, 4], members: [12, 30] });
  await signedIn(page);
  await openProgress(page);

  const families = text(page, LABELS.activeFamilies(3, 4));
  const members = text(page, LABELS.constantMembers(12, 30));
  await expect(families).toBeVisible();
  expect((await cardOf(families))?.index).toBe((await cardOf(members))?.index);
  for (const figure of ['3 de 4', '12 de 30']) {
    const shown = text(page, figure);
    await expect(shown).toHaveCSS('font-family', /Atkinson Hyperlegible/);
    await expect(shown).toHaveCSS('font-weight', '700');
    await expect(shown).toHaveCSS('font-size', '24px');
  }
  await expect(families).toHaveCSS('font-size', '16px');
  // Also the «3» of the label, and that of the title in the face for figures.
  await expectNumericFigures(page);
  for (const warning of WARNINGS) await expect(page.getByText(warning)).toHaveCount(0);
  const shown = await page.locator('body').innerText();
  expect(shown).not.toMatch(/%|2001|enero/);
});

test('E02-REQ-133, E02-REQ-142: without a closed week it only says so', async ({ page }) => {
  await serveMetrics(page, (_, route) => route.fulfill(ok(NO_WEEK)));
  await signedIn(page);
  await openProgress(page);

  await expect(text(page, LABELS.noClosedWeeks)).toBeVisible();
  await expect(page.getByRole('heading', { level: 2 })).toHaveCount(0);
  await expect(previousWeek(page)).toHaveCount(0);
  await expect(nextWeek(page)).toHaveCount(0);
  await expect(page.getByText(/ de \d/)).toHaveCount(0);
  await expect(page.getByText(/Ojo:/)).toHaveCount(0);
  await expect(backButton(page)).toBeVisible();
});

for (const [single, sick] of [
  [true, false],
  [false, true],
  [true, true],
]) {
  test(`E02-REQ-133: warnings of one Member ${single} and of sickness ${sick}, each in its own card`, {
    tag: '@desktop',
  }, async ({ page }) => {
    await serveWeeks(page, 3, { singleAlarm: single, sickAlarm: sick });
    await signedIn(page);
    await openProgress(page);
    await expectWeek(page, 3);

    const cards = [(await cardOf(text(page, LABELS.activeFamilies(3, 4))))?.index];
    for (const [index, warning] of WARNINGS.entries()) {
      const shown = page.getByText(warning);
      await expect(shown).toHaveCount([single, sick][index] ? 1 : 0);
      if (![single, sick][index]) continue;
      const card = await cardOf(shown);
      expect(card?.picture || card?.text.includes('!'), `«!» beside «${warning}»`).toBe(true);
      // `brick`, which DESIGN.md keeps off these cards.
      expect(card?.background).not.toBe('rgb(168, 57, 47)');
      expect(await top(shown)).toBeGreaterThan(
        await top(text(page, LABELS.constantMembers(13, 30))),
      );
      cards.push(card?.index);
    }
    expect(new Set(cards).size, 'a card for each').toBe(cards.length);
    if (single && sick) {
      expect(await top(page.getByText(WARNINGS[0]))).toBeLessThan(
        await top(page.getByText(WARNINGS[1])),
      );
    }
  });
}

test('E02-REQ-132: «Anterior» and «Siguiente» ask for their week, and stop at both ends', async ({
  page,
}) => {
  const asked = await serveWeeks(page, 3);
  await signedIn(page);
  await openProgress(page);
  await expectWeek(page, 3);
  await expect(nextWeek(page)).toBeDisabled();
  await expect(previousWeek(page)).toBeEnabled();

  await previousWeek(page).click();
  await expectWeek(page, 2);
  await expect(previousWeek(page)).toBeFocused();
  await expect(nextWeek(page)).toBeEnabled();

  await previousWeek(page).click();
  await expectWeek(page, 1);
  await expect(previousWeek(page)).toBeDisabled();
  await expect(previousWeek(page), 'the focus stays, though disabled').toBeFocused();
  await previousWeek(page).click({ force: true });

  await nextWeek(page).click();
  await expectWeek(page, 2);
  await expect(nextWeek(page)).toBeFocused();
  await expect(page.getByRole('status').getByRole('heading', { level: 2 })).toHaveText(
    LABELS.week(2),
  );
  expect(asked).toEqual(['', '?week=2', '?week=1', '?week=2']);
});

test('E02-REQ-132: with one closed week, neither button leads anywhere', async ({ page }) => {
  const asked = await serveWeeks(page, 1);
  await signedIn(page);
  await openProgress(page);
  await expectWeek(page, 1);

  for (const control of [previousWeek(page), nextWeek(page)]) {
    await expect(control).toBeDisabled();
    await control.click({ force: true });
  }
  await page.waitForTimeout(300);
  expect(asked).toEqual(['']);
});

test('E02-REQ-132: the latest week is that of the last answer', async ({ page }) => {
  // A week closes while the screen is open.
  await serveMetrics(page, (week, route) =>
    route.fulfill(ok(inventedWeek(week ?? 3, week === null ? 3 : 4))),
  );
  await signedIn(page);
  await openProgress(page);
  await expect(nextWeek(page)).toBeDisabled();

  await previousWeek(page).click();
  await expectWeek(page, 2);
  await nextWeek(page).click();
  await expectWeek(page, 3);
  await expect(nextWeek(page)).toBeEnabled();
});

test('E02-REQ-132: while it changes week, the old one stays, with «Un momento…», and nothing more is sent', async ({
  page,
}) => {
  const held = gate();
  const asked = await serveMetrics(page, async (week, route) => {
    if (week === 2) await held.released;
    await route.fulfill(ok(inventedWeek(week ?? 3, 4)));
  });
  await signedIn(page);
  await openProgress(page);
  await expectWeek(page, 3);

  await previousWeek(page).click();

  await expect(page.getByText(LABELS.loading)).toBeVisible();
  await expectWeek(page, 3);
  await previousWeek(page).click({ force: true });
  await nextWeek(page).click({ force: true });
  await page.waitForTimeout(300);
  expect(asked).toEqual(['', '?week=2']);
  held.release();
  await expectWeek(page, 2);
  await expect(page.getByText(LABELS.loading)).toHaveCount(0);
});

test('E02-REQ-132: a first read that is slow says «Un momento…» and, after 10 s, «Reintentar»', async ({
  page,
}) => {
  await page.clock.install();
  const held = gate();
  let reads = 0;
  const asked = await serveMetrics(page, async (_, route) => {
    reads += 1;
    if (reads === 1) await held.released;
    await route.fulfill(ok(inventedWeek(3, 3))).catch(() => {});
  });
  await signedIn(page);
  await openProgress(page);
  await expect(page.getByText(LABELS.loading)).toBeVisible();
  await page.clock.runFor(8_000);
  await expect(page.getByRole('button', { name: LABELS.retry })).toHaveCount(0);
  await page.clock.runFor(3_000);

  await page.getByRole('button', { name: LABELS.retry }).click();

  await expectWeek(page, 3);
  expect(asked).toEqual(['', '']);
  held.release();
});

test('E02-REQ-132: a first read that fails says so, and «Reintentar» asks again', async ({
  page,
}) => {
  let fail = true;
  const asked = await serveMetrics(page, (_, route) =>
    route.fulfill(fail ? refusal(500, 'internal') : ok(inventedWeek(3, 3))),
  );
  await signedIn(page);
  await openProgress(page);
  await expect(page.getByText(LABELS.actionFailed)).toBeVisible();
  await expect(page.getByRole('heading', { level: 2 })).toHaveCount(0);
  fail = false;

  await page.getByRole('button', { name: LABELS.retry }).click();

  await expectWeek(page, 3);
  await expect(page.getByText(LABELS.actionFailed)).toHaveCount(0);
  expect(asked).toEqual(['', '']);
});

test('E02-REQ-132: a change of week that fails keeps the week in sight, and its buttons work', async ({
  page,
}) => {
  const failing = new Set<number>([2]);
  const asked = await serveMetrics(page, (week, route) =>
    route.fulfill(
      failing.has(week ?? 3) ? refusal(500, 'internal') : ok(inventedWeek(week ?? 3, 3)),
    ),
  );
  await signedIn(page);
  await openProgress(page);
  await expectWeek(page, 3);

  await previousWeek(page).click();
  await expect(page.getByText(LABELS.actionFailed)).toBeVisible();
  await expectWeek(page, 3);
  failing.clear();
  await page.getByRole('button', { name: LABELS.retry }).click();
  await expectWeek(page, 2);
  expect(asked).toEqual(['', '?week=2', '?week=2']);

  failing.add(1);
  await previousWeek(page).click();
  await expect(page.getByText(LABELS.actionFailed)).toBeVisible();
  await expectWeek(page, 2);
  await nextWeek(page).click();
  await expectWeek(page, 3);
  await expect(page.getByText(LABELS.actionFailed)).toHaveCount(0);
});

for (const [what, answer, said] of [
  ['the week', inventedWeek(3, 3), LABELS.week(3)],
  ['that there is none', NO_WEEK, LABELS.noClosedWeeks],
] as const) {
  test(`E02-REQ-132: after «Reintentar» the focus is on ${what}`, { tag: '@desktop' }, async ({
    page,
  }) => {
    let fail = true;
    await serveMetrics(page, (_, route) =>
      route.fulfill(fail ? refusal(500, 'internal') : ok(answer)),
    );
    await signedIn(page);
    await openProgress(page);
    const again = page.getByRole('button', { name: LABELS.retry });
    await expect(again).toBeVisible();
    fail = false;

    await again.focus();
    await page.keyboard.press('Enter');

    await expect(text(page, said)).toBeVisible();
    await expectFocusOn(page, said);
  });
}

test('E02-REQ-132: after «Reintentar» a change of week the focus is on the new one', {
  tag: '@desktop',
}, async ({ page }) => {
  let fail = true;
  await serveMetrics(page, (week, route) =>
    route.fulfill(week === 2 && fail ? refusal(500, 'internal') : ok(inventedWeek(week ?? 3, 3))),
  );
  await signedIn(page);
  await openProgress(page);
  await previousWeek(page).click();
  const again = page.getByRole('button', { name: LABELS.retry });
  await expect(again).toBeVisible();
  fail = false;

  await again.focus();
  await page.keyboard.press('Enter');

  await expectWeek(page, 2);
  await expectFocusOn(page, LABELS.week(2));
});

test('E02-REQ-132: 0 of 0 is shown like any other figure', async ({ page }) => {
  await serveWeeks(page, 1, { families: [0, 0], members: [0, 0] });
  await signedIn(page);
  await openProgress(page);

  await expect(text(page, LABELS.activeFamilies(0, 0))).toBeVisible();
  await expect(text(page, LABELS.constantMembers(0, 0))).toBeVisible();
  await expect(text(page, LABELS.noClosedWeeks)).toHaveCount(0);
});

test('E02-REQ-132: without connection the figures stay and only «Atrás» works', async ({
  page,
  context,
}) => {
  const asked = await serveWeeks(page, 3);
  await signedIn(page);
  await openProgress(page);
  await previousWeek(page).click();
  await expectWeek(page, 2);

  await context.setOffline(true);

  await expectOfflineBand(page);
  await expectWeek(page, 2);
  await previousWeek(page).click({ force: true });
  await nextWeek(page).click({ force: true });
  await page.waitForTimeout(300);
  await expectWeek(page, 2);
  expect(asked).toEqual(['', '?week=2']);
  await backButton(page).click();
  await expect(progressHeading(page)).toHaveCount(0);
  await context.setOffline(false);
});

test('E02-REQ-130, E02-REQ-132: a `forbidden` says «Aquí no se puede pasar»', async ({ page }) => {
  await serveMetrics(page, (_, route) => route.fulfill(refusal(403, 'forbidden')));
  await signedIn(page);
  await progressButton(page).click();

  await expect(page.getByText(LABELS.noEntry)).toBeVisible();
  await expect(page.getByText(/ de \d/)).toHaveCount(0);
  await page.getByRole('button', { name: LABELS.home, exact: true }).click();
  await expect(home(page)).toBeVisible();
});

test('E02-REQ-132: a session that is over asks for the PIN and comes back to the latest week', async ({
  page,
}) => {
  let over = false;
  const asked = await serveMetrics(page, (week, route) =>
    // The real server is the one that says that the session is over.
    over ? route.continue() : route.fulfill(ok(inventedWeek(week ?? 3, 3))),
  );
  await signedIn(page);
  await openProgress(page);
  await previousWeek(page).click();
  await expectWeek(page, 2);
  expireClanAdminSessions();
  over = true;

  await previousWeek(page).click();

  await expect(heading(page, LABELS.writePin)).toBeVisible();
  await expect(eraseKey(page)).toBeVisible();
  over = false;
  asked.length = 0;
  await typePin(page, PIN);
  await expect(progressHeading(page)).toBeVisible();
  await expectWeek(page, 3);
  expect(asked).toEqual(['']);
});

for (const [how, leave] of [
  ['«Atrás»', (page: Page) => backButton(page).click()],
  ['the back of the browser', (page: Page) => page.goBack()],
] as const) {
  test(`E02-REQ-132: ${how} leaves the screen from any week`, async ({ page }) => {
    await serveWeeks(page, 3);
    await signedIn(page);
    await openProgress(page);
    await previousWeek(page).click();
    await expectWeek(page, 2);
    await previousWeek(page).click();
    await expectWeek(page, 1);

    await leave(page);

    await expect(atClanHeading(page)).toBeVisible();
    await expect(progressHeading(page)).toHaveCount(0);
  });
}

test('E02-REQ-132: after a reload it is Casa', async ({ page }) => {
  await serveWeeks(page, 3);
  await signedIn(page);
  await openProgress(page);
  await expectWeek(page, 3);

  await page.reload();

  await expect(home(page)).toBeVisible();
  await expect(progressHeading(page)).toHaveCount(0);
});

test('E02-REQ-132: it does not read again by itself, and its read is that of a person', async ({
  page,
}) => {
  await page.clock.install();
  await serveWeeks(page, 3);
  const sent: (string | undefined)[] = [];
  page.on('request', (request) => {
    if (request.url().includes('/api/admin/metrics')) sent.push(request.headers()['x-refresh']);
  });
  await signedIn(page);
  await openProgress(page);
  await expectWeek(page, 3);

  await page.clock.runFor(125_000);
  await comeBackToTheApp(page);
  await page.waitForTimeout(500);

  expect(sent, 'one read, which renews the session').toEqual([undefined]);
});

for (const [width, height, size] of [
  [320, 640, 'normal text'],
  [320, 640, 'text at 200 %'],
  [360, 740, 'text at 200 %'],
] as const) {
  test(`E02-REQ-132, E02-REQ-133: at ${width} px with ${size} nothing is cut or too small`, {
    tag: '@desktop',
  }, async ({ page }) => {
    await page.setViewportSize({ width, height });
    if (size === 'text at 200 %') await doubleTextSize(page);
    await page.route(PATH, (route) =>
      route.fulfill(
        ok(
          inventedWeek(12, 13, {
            families: [3, 4],
            members: [12, 30],
            singleAlarm: true,
            sickAlarm: true,
          }),
        ),
      ),
    );
    await signedIn(page);
    await openProgress(page);
    await expect(weekHeading(page, 12)).toBeVisible();

    for (const part of [
      progressHeading(page),
      weekHeading(page, 12),
      text(page, LABELS.activeFamilies(3, 4)),
      text(page, LABELS.constantMembers(12, 30)),
      ...WARNINGS.map((warning) => page.getByText(warning)),
      previousWeek(page),
      nextWeek(page),
    ]) {
      await expectUncut(part);
    }
    expect(await sidewaysScroll(page)).toBeLessThanOrEqual(0);
    expect(await lines(text(page, '12 de 30'))).toBe(1);
    for (const control of [backButton(page), previousWeek(page), nextWeek(page)]) {
      expect((await control.boundingBox())?.height).toBeGreaterThanOrEqual(48);
    }
    // The same row, or «Siguiente» whole below «Anterior».
    const [previous, next] = [
      await previousWeek(page).boundingBox(),
      await nextWeek(page).boundingBox(),
    ];
    if (!previous || !next) throw new Error('a button is not on screen');
    const sameRow = Math.abs(previous.y - next.y) < 1;
    expect(sameRow || next.y >= previous.y + previous.height).toBe(true);
    const last = page.getByText(LABELS.longSick);
    await last.scrollIntoViewIfNeeded();
    await expectInSight(last);
  });
}

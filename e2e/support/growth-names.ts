/** Steps of the browser tests of story 2.4. Screens: `apps/api/test/CONTRACTS-2.4.md`. */
import { expect, type Locator, type Page } from '@playwright/test';
import { home } from './adoption';
import { evolveEggWon, localRow, localSql, SPECIES } from './database';
import { button, profile, redeemCode, typePin } from './entry';
import { LABELS } from './labels';

/** The Family that these tests create and remove, with its invented code and Members. */
export const FAMILY = { name: 'Olivo Once', code: '1111GRWN11' };
/** A second one, only for the refusal across Families. */
export const NEXT_DOOR = { name: 'Olivo Doce', code: '1212DCEF12' };
export const TUTOR = 'Gil Once';
export const SECOND_TUTOR = 'Uma Once';
export const KID = 'Noa Once';
export const NEWCOMER = 'Teo Once';
export const NEIGHBOUR_KID = 'Ivo Doce';
export const PIN = '4071';
export const PET = 'Brote';

export const EVOLVE = '/api/carogotchis/*/evolve';
export const RENAME = '/api/carogotchis/*/rename';
export const PETS = '/api/members/*/carogotchis';

/** From a first visit to Casa of that Member of `FAMILY`. */
export async function enterFamily(page: Page, name: string) {
  await page.goto('/');
  await redeemCode(page, FAMILY.code);
  await profile(page, name).click();
  await typePin(page, PIN);
  await expect(home(page)).toBeVisible();
}

export const growButton = (page: Page) => button(page, LABELS.growing);
export const okayButton = (page: Page) => button(page, LABELS.okay);
export const grownHeading = (page: Page, name = PET) =>
  page.getByRole('heading', { level: 1, name: LABELS.grown(name), exact: true });

/** The name in the header of Casa, which opens the sheet. */
export const headerName = (page: Page, name = PET) => button(page, name);

export const sheet = (page: Page) =>
  page.getByRole('dialog', { name: LABELS.renamePet, exact: true });
export const sheetName = (page: Page) =>
  sheet(page).getByRole('textbox', { name: LABELS.petName, exact: true });
export const saveButton = (page: Page) => button(sheet(page), LABELS.save);
export const closeButton = (page: Page) => button(sheet(page), LABELS.close);

/** The row of one Carogotchi in the open card of a Member. */
export const petRow = (card: Locator, name: string) =>
  card.getByRole('listitem').filter({ has: card.page().getByText(name, { exact: true }) });
export const petsHeading = (card: Locator) =>
  card.getByRole('heading', { name: LABELS.theirPets, exact: true });
export const renameButtons = (scope: Locator) => button(scope, LABELS.renamePet);

const idOf = (member: string) => `(SELECT id FROM members WHERE display_name = '${member}')`;

export const memberId = (member: string) =>
  String(localRow(`SELECT id FROM members WHERE display_name = '${member}'`)?.id);

/** The oldest stored Carogotchi of that Member. */
export const storedPet = (member: string) =>
  localRow(
    'SELECT id, stage, name, version, evolved_at FROM carogotchis ' +
      `WHERE member_id = ${idOf(member)} ORDER BY created_at LIMIT 1`,
  );

/**
 * One more Carogotchi, newer than the one of `givePet`: an egg without a name. As those of `givePet`,
 * it has already given the egg of its growth.
 */
export function addPet(member: string, name?: string): void {
  const [id, now] = [crypto.randomUUID(), Date.now() + 1000];
  const { food, hygiene, happiness, energy } = SPECIES.hatch;
  const [stage, named, hatched] = name ? ['baby', `'${name}'`, now] : ['egg', 'NULL', 'NULL'];
  localSql(
    'INSERT INTO carogotchis (id, member_id, species_id, name, stage, warmth, food, hygiene, ' +
      'happiness, energy, asleep, wellbeing, sad_since, growth_minutes, last_updated_at, ' +
      'created_at, hatched_at, evolved_at, version) ' +
      `VALUES ('${id}', ${idOf(member)}, '${SPECIES.id}', ${named}, ` +
      `'${stage}', ${name ? SPECIES.egg.warmthToHatch : 0}, ${food}, ${hygiene}, ${happiness}, ` +
      `${energy}, 0, 'well', NULL, 0, ${now}, ${now}, ${hatched}, NULL, 1); ` +
      evolveEggWon(idOf(member), id, now),
  );
}

/** Notes when the adult comes to the page. Call it before the touch. */
export const watchGrowth = (page: Page, adult: string) =>
  page.evaluate((drawing) => {
    const seen: { grown?: number } = {};
    Object.assign(window, { growthSeen: seen });
    new MutationObserver(() => {
      if (document.querySelector(`[role="img"][aria-label="${drawing}"]`)) {
        seen.grown ??= performance.now();
      }
    }).observe(document.body, { subtree: true, childList: true, attributes: true });
  }, adult);

/** Ms of the page from the answer of the server to the first sight of the adult. */
export const growthDelay = (page: Page) =>
  page.evaluate(() => {
    const { growthSeen } = window as unknown as { growthSeen: { grown?: number } };
    const [answer] = performance
      .getEntriesByType('resource')
      .filter(({ name }) => name.endsWith('/evolve')) as PerformanceResourceTiming[];
    return (growthSeen.grown ?? Number.NaN) - (answer?.responseEnd ?? Number.NaN);
  });

/** Steps of the browser tests of story 5.1. Screens: `apps/api/test/CONTRACTS-5.1.md`. */
import { button } from './entry';
import { LABELS } from './labels';
import type { Page } from './test';

/** The Family that these tests create and remove, with its invented code and Members. */
export const FAMILY = { name: 'Olivo Veintiuno', code: '2121HMES21' };
export const NOA = 'Noa 21';
export const GIL = 'Gil 21';
export const PIN = '4071';

/** The strip of Casa. */
export const strip = (page: Page) => page.getByRole('list', { name: LABELS.myPets, exact: true });
export const allPetsButton = (page: Page) => button(page, LABELS.allPets);

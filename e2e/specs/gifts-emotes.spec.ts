/**
 * Story 6.3: a Member gives an item to the Carogotchi of another and sends it an Emote. Screens and the
 * list of tests in `apps/api/test/CONTRACTS-6.3.md`; steps and Families in `support/social.ts`; texts in
 * `support/labels.ts`. «Regalar» of Mochila is here too.
 */
import { freshClanAdmin } from '../support/clan';
import { useOwnAddress } from '../support/client';
import { addFamily, addMembers, removeFamily } from '../support/database';
import { FAMILY, GIL, IRIS, NOA, OTHER_FAMILY, PIN } from '../support/social';
import { test } from '../support/test';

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

/**
 * Story 5.1: a Member has several Carogotchis, chooses the one of Casa and sends the adults to rest.
 * Screens and the list of tests in `apps/api/test/CONTRACTS-5.1.md`; texts in `support/labels.ts`.
 */
import { freshClanAdmin } from '../support/clan';
import { useOwnAddress } from '../support/client';
import { FAMILY, GIL, NOA, PIN } from '../support/collection';
import { addFamily, addMembers, removeFamily } from '../support/database';
import { test } from '../support/test';

test.skip(!!process.env.E2E_BASE_URL, 'needs the local operator secret and a local database');
test.beforeEach(({ context, baseURL }) => useOwnAddress(context, baseURL as string));

test.beforeEach(async ({ request, baseURL }) => {
  // Starts the Clan on an empty database.
  await freshClanAdmin(request, baseURL as string);
  addFamily(FAMILY.name, FAMILY.code);
  addMembers(FAMILY.name, [NOA, GIL], PIN);
});
test.afterEach(() => removeFamily(FAMILY.name));

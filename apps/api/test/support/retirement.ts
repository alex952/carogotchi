/** What the tests of slice B of story 1.3 share. Routes come from contract.yaml. */
import {
  type RetiredMember,
  retiredMembersResponseSchema,
  temporaryPinResponseSchema,
} from '@caromagotchi/contracts/clan';
import type { Browser } from './browser';
import { expectOk } from './world';

export const retireMember = (browser: Browser, memberId: string, body: unknown = {}) =>
  browser.post(`/api/members/${memberId}/retire`, body);
export const listRetired = (browser: Browser) => browser.get('/api/members/retired');
export const reactivateMember = (browser: Browser, memberId: string, body: unknown = {}) =>
  browser.post(`/api/members/${memberId}/reactivate`, body);

export const retiredOf = async (browser: Browser): Promise<RetiredMember[]> =>
  (await expectOk(await listRetired(browser), retiredMembersResponseSchema)).members;

export const reactivatedPin = async (response: Response) =>
  (await expectOk(response, temporaryPinResponseSchema)).temporaryPin;

export async function retired(browser: Browser, memberId: string) {
  const response = await retireMember(browser, memberId);
  if (response.status !== 200) throw new Error(`retire answered ${await response.text()}`);
}

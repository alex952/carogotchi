/** What the tests of slice B of story 1.3 share. Routes come from contract.yaml. */
import { type RetiredMember, retiredMembersResponseSchema } from '@caromagotchi/contracts/clan';
import { type Browser, newBrowser } from './browser';
import { signInAs } from './families';
import { expectOk } from './world';

export const retireMember = (browser: Browser, memberId: string, body: unknown = {}) =>
  browser.post(`/api/members/${memberId}/retire`, body);
export const listRetired = (browser: Browser) => browser.get('/api/members/retired');
export const reactivateMember = (browser: Browser, memberId: string, body: unknown = {}) =>
  browser.post(`/api/members/${memberId}/reactivate`, body);

export const retiredOf = async (browser: Browser): Promise<RetiredMember[]> =>
  (await expectOk(await listRetired(browser), retiredMembersResponseSchema)).members;

export async function retired(browser: Browser, memberId: string) {
  const response = await retireMember(browser, memberId);
  if (response.status !== 200) throw new Error(`retire answered ${await response.text()}`);
}

/** The clan admin of `seedWorld` retires somebody, from a phone of their own. */
export async function retiredByAdmin(
  world: { admin: { id: string; family_id: string }; codeA: { id: string } },
  memberId: string,
) {
  const phone = newBrowser();
  await signInAs(phone, world.admin, world.codeA.id);
  await retired(phone, memberId);
}

/** What the tests of slice A of story 1.3 share. Routes come from contract.yaml. */
import { addMemberResponseSchema, temporaryPinResponseSchema } from '@caromagotchi/contracts/clan';
import { answerOf } from './admin';
import { type AppOptions, buildApp } from './app';
import { Browser, newBrowser } from './browser';
import { membersOf, seedRoles, signInAs } from './families';
import { securityEvents } from './pin-session';
import { expectOk } from './world';

export const NEW_MEMBER = { displayName: 'Peque', avatarId: 'avatar-4' } as const;
export const NEW_NAME = 'Lalo';

export const addMember = (browser: Browser, familyId: string, body: unknown = NEW_MEMBER) =>
  browser.post(`/api/families/${familyId}/members`, body);
export const renameMember = (browser: Browser, memberId: string, displayName: unknown = NEW_NAME) =>
  browser.post(`/api/members/${memberId}/rename`, { displayName });
export const resetPin = (browser: Browser, memberId: string, body: unknown = {}) =>
  browser.post(`/api/members/${memberId}/reset-pin`, body);

export const added = (response: Response) => expectOk(response, addMemberResponseSchema, 201);
export const temporaryPinOf = async (response: Response) =>
  (await expectOk(response, temporaryPinResponseSchema)).temporaryPin;

export type Administrator = 'tutor' | 'admin';
export const ADMINISTRATORS: readonly Administrator[] = ['tutor', 'admin'];

/**
 * `seedRoles` and a phone on which an administrator of the first Family is signed in: its family
 * admin, or the clan admin.
 */
export async function actingAs(
  who: Administrator,
  options: AppOptions = {},
  pin: 'recent' | 'stale' = 'recent',
) {
  const world = await seedRoles();
  const actor = world[who];
  const phone = newBrowser(options);
  const signedIn = await signInAs(phone, actor, world.codeA.id, pin);
  return { world, phone, actor, ...signedIn };
}

/** The same browser on another app, for a store of the test's own. */
export const onStore = (browser: Browser, options: AppOptions) =>
  new Browser(buildApp(options), Object.fromEntries(browser.jar));

/** The three commands of the slice, about somebody of the first Family. */
export const COMMANDS = [
  [
    'familyMembers.add',
    (phone: Browser, familyId: string, _id: string) => addMember(phone, familyId),
  ],
  ['member.rename', (phone: Browser, _familyId: string, id: string) => renameMember(phone, id)],
  ['member.resetPin', (phone: Browser, _familyId: string, id: string) => resetPin(phone, id)],
] as const;

/** The two commands about a Member who already exists. */
export const ON_A_MEMBER = [
  ['member.rename', (phone: Browser, id: string) => renameMember(phone, id)],
  ['member.resetPin', (phone: Browser, id: string) => resetPin(phone, id)],
] as const;

/** Saves their own profile each time that it is called, always with a change. */
export function savingProfile(own: Browser) {
  let saves = 0;
  return async () => {
    saves += 1;
    const response = await own.post('/api/me/profile', { avatarId: `avatar-${(saves % 8) + 1}` });
    if (response.status !== 200) throw new Error(`save answered ${await response.text()}`);
  };
}

/** The types of the whole security record, oldest first. */
export const types = async () => (await securityEvents()).map((event) => event.type);

export const activeOf = async (familyId: string) =>
  (await membersOf(familyId)).filter((member) => member.status === 'active');

/** What two at once got, in alphabetical order: either can win. */
export const answers = async (both: Response[]) => (await Promise.all(both.map(answerOf))).sort();

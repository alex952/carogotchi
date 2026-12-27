import {
  changePinRequestSchema,
  choosePinRequestSchema,
  createProfileRequestSchema,
  loginRequestSchema,
  redeemRequestSchema,
  updateProfileRequestSchema,
  verifyPinRequestSchema,
} from '@caromagotchi/contracts/auth';
import {
  addMemberRequestSchema,
  bootstrapRequestSchema,
  createFamilyRequestSchema,
  emptySchema,
  reactivateMemberRequestSchema,
  renameClanRequestSchema,
  renameMemberRequestSchema,
  resetClanAdminRequestSchema,
  setRoleRequestSchema,
} from '@caromagotchi/contracts/clan';
import {
  addMember,
  annulFamilyCode,
  closeFamilySessions,
  createFamily,
  issueFamilyCode,
  type Judged,
  type JudgedMember,
  listFamilies,
  listFamilyMembers,
  listRetiredMembers,
  reactivateMember,
  renameClan,
  renameMember,
  resetMemberPin,
  retireMember,
  setMemberRole,
} from '../features/clan/administration';
import {
  createProfile,
  listProfiles,
  login,
  logout,
  readMe,
  redeemFamilyCode,
  releaseDevice,
  reservePinAttempt,
} from '../features/clan/entry';
import { bootstrapClan, resetClanAdmin } from '../features/clan/operator';
import {
  changePin,
  choosePin,
  reservePinChange,
  reserveSessionPinAttempt,
  updateProfile,
  verifyPin,
} from '../features/clan/own-profile';
import { loadActiveMember, loadFamily, loadMember } from '../features/clan/resources';
import { ApiError } from './errors';
import type { Route } from './pipeline';
import type { Actor, Resource } from './policy';

/** Infers the input of the handler from the schema beside it; the table forgets both. */
const route = <Input, Reserved>(definition: Route<Input, Reserved>): Route => definition;

export const clanRoutes: readonly Route[] = [
  route({
    method: 'POST',
    path: '/api/operator/bootstrap',
    action: 'operator.bootstrap',
    schema: bootstrapRequestSchema,
    handler: async (call) => ({ status: 201, body: await bootstrapClan(call, call.input) }),
  }),
  route({
    method: 'POST',
    path: '/api/operator/reset-clan-admin',
    action: 'operator.resetClanAdmin',
    schema: resetClanAdminRequestSchema,
    handler: async (call) => ({ body: await resetClanAdmin(call, call.input) }),
  }),
  route({
    method: 'POST',
    path: '/api/device-pass/redeem',
    action: 'devicePass.redeem',
    schema: redeemRequestSchema,
    rateLimited: true,
    handler: async (call) => {
      const device = await redeemFamilyCode(call, call.input.code);
      return { body: {}, cookies: { device, session: null } };
    },
  }),
  route({
    method: 'GET',
    path: '/api/profiles',
    action: 'profiles.list',
    handler: async ({ store, actor }) => ({
      body: await listProfiles(store, passOf(actor).familyId),
    }),
  }),
  route({
    method: 'POST',
    path: '/api/session/login',
    action: 'session.login',
    schema: loginRequestSchema,
    rateLimited: true,
    reserve: ({ store, actor, input, now }) =>
      reservePinAttempt(store, passOf(actor), input.memberId, now),
    handler: async (call) => {
      const { me, sessionToken } = await login(call, passOf(call.actor), call.input, call.reserved);
      // The same pass again, so that its cookie lasts as long as it is used.
      return { body: me, cookies: { session: sessionToken, device: call.tokens.device } };
    },
  }),
  route({
    method: 'POST',
    path: '/api/session/logout',
    action: 'session.logout',
    schema: emptySchema,
    handler: async ({ store, tokens }) => {
      await logout(store, tokens);
      return { body: {}, cookies: { session: null } };
    },
  }),
  route({
    method: 'GET',
    path: '/api/me',
    action: 'me.read',
    handler: async ({ store, actor }) => ({ body: await readMe(store, memberOf(actor).memberId) }),
  }),
  route({
    method: 'POST',
    path: '/api/me/pin/choose',
    action: 'me.choosePin',
    schema: choosePinRequestSchema,
    handler: async (call) => {
      await choosePin(call, memberOf(call.actor).memberId, call.input.newPin);
      return { body: {} };
    },
  }),
  route({
    method: 'POST',
    path: '/api/device-pass/release',
    action: 'devicePass.release',
    schema: emptySchema,
    handler: async ({ store, tokens, now }) => {
      await releaseDevice(store, tokens, now);
      return { body: {}, cookies: { session: null } };
    },
  }),
  route({
    method: 'POST',
    path: '/api/profiles',
    action: 'profiles.create',
    schema: createProfileRequestSchema,
    handler: async (call) => {
      const { me, sessionToken } = await createProfile(call, passOf(call.actor), call.input);
      const cookies = { session: sessionToken, device: call.tokens.device };
      return { status: 201, body: me, cookies };
    },
  }),
  route({
    method: 'POST',
    path: '/api/me/profile',
    action: 'me.updateProfile',
    schema: updateProfileRequestSchema,
    handler: async (call) => ({
      body: await updateProfile(call, memberOf(call.actor).memberId, call.input),
    }),
  }),
  route({
    method: 'POST',
    path: '/api/me/pin/verify',
    action: 'me.verifyPin',
    schema: verifyPinRequestSchema,
    reserve: ({ store, tokens }) => reserveSessionPinAttempt(store, tokens),
    handler: async (call) => {
      await verifyPin(call, memberOf(call.actor).memberId, call.input, call.reserved);
      return { body: {} };
    },
  }),
  route({
    method: 'POST',
    path: '/api/me/pin/change',
    action: 'me.changePin',
    schema: changePinRequestSchema,
    reserve: ({ store, tokens, input }) => reservePinChange(store, tokens, input),
    handler: async (call) => {
      await changePin(call, memberOf(call.actor).memberId, call.input, call.reserved);
      return { body: {} };
    },
  }),
  route({
    method: 'POST',
    path: '/api/clan/rename',
    action: 'clan.rename',
    schema: renameClanRequestSchema,
    handler: async (call) => ({
      body: await renameClan(call, memberOf(call.actor), call.input),
    }),
  }),
  route({
    method: 'GET',
    path: '/api/admin/families',
    action: 'families.listForAdmin',
    handler: async ({ store }) => ({ body: await listFamilies(store) }),
  }),
  route({
    method: 'POST',
    path: '/api/families',
    action: 'families.create',
    schema: createFamilyRequestSchema,
    handler: async (call) => ({
      status: 201,
      body: await createFamily(call, memberOf(call.actor), call.input),
    }),
  }),
  route({
    method: 'POST',
    path: '/api/families/:id/code/issue',
    action: 'familyCode.issue',
    schema: emptySchema,
    loadResource: loadFamily,
    handler: async (call) => ({
      body: await issueFamilyCode(call, memberOf(call.actor), familyOf(call.resource)),
    }),
  }),
  route({
    method: 'POST',
    path: '/api/families/:id/code/annul',
    action: 'familyCode.annul',
    schema: emptySchema,
    loadResource: loadFamily,
    handler: async (call) => {
      await annulFamilyCode(call, memberOf(call.actor), familyOf(call.resource));
      return { body: {} };
    },
  }),
  route({
    method: 'POST',
    path: '/api/families/:id/sessions/close',
    action: 'familySessions.close',
    schema: emptySchema,
    loadResource: loadFamily,
    handler: async (call) => {
      await closeFamilySessions(call, memberOf(call.actor), familyOf(call.resource));
      return { body: {} };
    },
  }),
  route({
    method: 'GET',
    path: '/api/families/:id/members',
    action: 'familyMembers.list',
    loadResource: loadFamily,
    handler: async ({ store, resource }) => ({
      body: await listFamilyMembers(store, familyOf(resource).id),
    }),
  }),
  route({
    method: 'POST',
    path: '/api/members/:id/role',
    action: 'member.setRole',
    schema: setRoleRequestSchema,
    loadResource: loadActiveMember,
    handler: async (call) => ({
      body: await setMemberRole(call, memberOf(call.actor), targetOf(call.resource), call.input),
    }),
  }),
  route({
    method: 'POST',
    path: '/api/families/:id/members',
    action: 'familyMembers.add',
    schema: addMemberRequestSchema,
    loadResource: loadFamily,
    handler: async (call) => ({
      status: 201,
      body: await addMember(call, memberOf(call.actor), familyOf(call.resource), call.input),
    }),
  }),
  route({
    method: 'POST',
    path: '/api/members/:id/rename',
    action: 'member.rename',
    schema: renameMemberRequestSchema,
    loadResource: loadActiveMember,
    handler: async (call) => ({
      body: await renameMember(call, memberOf(call.actor), targetOf(call.resource), call.input),
    }),
  }),
  route({
    method: 'POST',
    path: '/api/members/:id/reset-pin',
    action: 'member.resetPin',
    schema: emptySchema,
    loadResource: loadActiveMember,
    handler: async (call) => ({
      body: await resetMemberPin(call, memberOf(call.actor), targetOf(call.resource)),
    }),
  }),
  route({
    method: 'POST',
    path: '/api/members/:id/retire',
    action: 'member.retire',
    schema: emptySchema,
    loadResource: loadMember,
    handler: async (call) => {
      await retireMember(call, memberOf(call.actor), targetOf(call.resource));
      return { body: {} };
    },
  }),
  route({
    method: 'GET',
    path: '/api/members/retired',
    action: 'retiredMembers.list',
    handler: async ({ store }) => ({ body: await listRetiredMembers(store) }),
  }),
  route({
    method: 'POST',
    path: '/api/members/:id/reactivate',
    action: 'member.reactivate',
    schema: reactivateMemberRequestSchema,
    loadResource: loadMember,
    handler: async (call) => ({
      body: await reactivateMember(call, memberOf(call.actor), targetOf(call.resource), call.input),
    }),
  }),
];

// The policy has already refused whoever lacks these; the checks give the compiler its proof.

function passOf(actor: Actor) {
  if (actor.kind === 'operator' || !actor.pass) throw new ApiError('unauthenticated');
  return actor.pass;
}

function memberOf(actor: Actor) {
  if (actor.kind !== 'member') throw new ApiError('unauthenticated');
  return actor;
}

function familyOf({ familyId, version }: Resource): Judged {
  if (!familyId || version === undefined) throw new ApiError('not_found');
  return { id: familyId, version };
}

/** The Member that the `{id}` of the route names. */
function targetOf({ memberId, familyId, role, status, version }: Resource): JudgedMember {
  if (!memberId || !familyId || !role || !status || version === undefined) {
    throw new ApiError('not_found');
  }
  return { id: memberId, familyId, role, status, version };
}

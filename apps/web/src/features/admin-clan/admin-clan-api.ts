import {
  type AdminFamily,
  type AdminMember,
  adminFamiliesResponseSchema,
  adminMemberSchema,
  type CreateFamilyRequest,
  type CreateFamilyResponse,
  createFamilyResponseSchema,
  familyMembersResponseSchema,
  type IssueFamilyCodeResponse,
  issueFamilyCodeResponseSchema,
  type RenameClanRequest,
  type RenameClanResponse,
  renameClanResponseSchema,
  type SetRoleRequest,
} from '@caromagotchi/contracts/clan';
import { type MetricsResponse, metricsResponseSchema } from '@caromagotchi/contracts/metrics';
import { tolerant } from '@caromagotchi/contracts/tolerant';
import { apiGet, apiPost } from '../../app/api-client';
import { changeSession } from '../entry/browser-session';

export const listFamilies = async (): Promise<AdminFamily[]> =>
  tolerant(adminFamiliesResponseSchema).parse(await apiGet('/api/admin/families')).families;

export const createFamily = async (request: CreateFamilyRequest): Promise<CreateFamilyResponse> =>
  tolerant(createFamilyResponseSchema).parse(await apiPost('/api/families', request));

export const issueFamilyCode = async (familyId: string): Promise<IssueFamilyCodeResponse> =>
  tolerant(issueFamilyCodeResponseSchema).parse(
    await apiPost(`/api/families/${familyId}/code/issue`, {}),
  );

export const annulFamilyCode = (familyId: string) =>
  apiPost(`/api/families/${familyId}/code/annul`, {});

/** Closes the session of this browser too when it is of that Family. */
export const closeFamilySessions = (familyId: string) =>
  changeSession(() => apiPost(`/api/families/${familyId}/sessions/close`, {}));

export const listFamilyMembers = async (familyId: string): Promise<AdminMember[]> =>
  tolerant(familyMembersResponseSchema).parse(await apiGet(`/api/families/${familyId}/members`))
    .members;

export const setMemberRole = async (
  memberId: string,
  request: SetRoleRequest,
): Promise<AdminMember> =>
  tolerant(adminMemberSchema).parse(await apiPost(`/api/members/${memberId}/role`, request));

export const renameClan = async (request: RenameClanRequest): Promise<RenameClanResponse> =>
  tolerant(renameClanResponseSchema).parse(await apiPost('/api/clan/rename', request));

/** The figures of a closed week; without `week`, of the latest one. */
export const readMetrics = async (week?: number): Promise<MetricsResponse> =>
  metricsResponseSchema.parse(
    await apiGet(week === undefined ? '/api/admin/metrics' : `/api/admin/metrics?week=${week}`),
  );

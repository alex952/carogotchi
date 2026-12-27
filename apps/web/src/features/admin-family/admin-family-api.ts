/** What an administrator does with Members. The list of a Family is in `admin-clan-api`. */
import {
  type AddMemberRequest,
  type AddMemberResponse,
  type AdminMember,
  addMemberResponseSchema,
  adminMemberSchema,
  type ReactivateMemberRequest,
  type RenameMemberRequest,
  type RetiredMember,
  retiredMembersResponseSchema,
  type TemporaryPinResponse,
  temporaryPinResponseSchema,
} from '@caromagotchi/contracts/clan';
import { apiGet, apiPost } from '../../app/api-client';

export const addMember = async (
  familyId: string,
  request: AddMemberRequest,
): Promise<AddMemberResponse> =>
  addMemberResponseSchema.parse(await apiPost(`/api/families/${familyId}/members`, request));

export const renameMember = async (
  memberId: string,
  request: RenameMemberRequest,
): Promise<AdminMember> =>
  adminMemberSchema.parse(await apiPost(`/api/members/${memberId}/rename`, request));

export const resetMemberPin = async (memberId: string): Promise<TemporaryPinResponse> =>
  temporaryPinResponseSchema.parse(await apiPost(`/api/members/${memberId}/reset-pin`, {}));

export const retireMember = (memberId: string) => apiPost(`/api/members/${memberId}/retire`, {});

/** Only the clan admin. Unlike the other lists, it can answer `pin_required`. */
export const listRetiredMembers = async (): Promise<RetiredMember[]> =>
  retiredMembersResponseSchema.parse(await apiGet('/api/members/retired')).members;

export const reactivateMember = async (
  memberId: string,
  request: ReactivateMemberRequest,
): Promise<TemporaryPinResponse> =>
  temporaryPinResponseSchema.parse(await apiPost(`/api/members/${memberId}/reactivate`, request));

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
import { tolerant } from '@caromagotchi/contracts/tolerant';
import { apiGet, apiPost } from '../../app/api-client';

export const addMember = async (
  familyId: string,
  request: AddMemberRequest,
): Promise<AddMemberResponse> =>
  tolerant(addMemberResponseSchema).parse(
    await apiPost(`/api/families/${familyId}/members`, request),
  );

export const renameMember = async (
  memberId: string,
  request: RenameMemberRequest,
): Promise<AdminMember> =>
  tolerant(adminMemberSchema).parse(await apiPost(`/api/members/${memberId}/rename`, request));

export const resetMemberPin = async (memberId: string): Promise<TemporaryPinResponse> =>
  tolerant(temporaryPinResponseSchema).parse(
    await apiPost(`/api/members/${memberId}/reset-pin`, {}),
  );

export const retireMember = (memberId: string) => apiPost(`/api/members/${memberId}/retire`, {});

/** Only the clan admin. Unlike the other lists, it can answer `pin_required`. */
export const listRetiredMembers = async (): Promise<RetiredMember[]> =>
  tolerant(retiredMembersResponseSchema).parse(await apiGet('/api/members/retired')).members;

export const reactivateMember = async (
  memberId: string,
  request: ReactivateMemberRequest,
): Promise<TemporaryPinResponse> =>
  tolerant(temporaryPinResponseSchema).parse(
    await apiPost(`/api/members/${memberId}/reactivate`, request),
  );

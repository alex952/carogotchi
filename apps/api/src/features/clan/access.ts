import type { Role } from '@caromagotchi/contracts/clan';
import type { Store } from '../../store/store';

/** Raw tokens of the access cookies. They may belong to nothing, or to something that expired. */
export interface AccessTokens {
  readonly session?: string;
  readonly device?: string;
}

export interface DevicePass {
  readonly id: string;
  readonly familyId: string;
}

/** What the tokens of a request are worth right now. A part that is not valid is absent. */
export interface Access {
  readonly session?: {
    readonly id: string;
    readonly memberId: string;
    readonly familyId: string;
    readonly role: Role;
    readonly mustChoosePin: boolean;
    readonly pinVerifiedAt: number;
  };
  readonly pass?: DevicePass;
}

/** Story 1.5, step 3b: until it reads the store, nobody has a session or a pass. */
export async function resolveAccess(
  _store: Store,
  _tokens: AccessTokens,
  _now: number,
): Promise<Access> {
  return {};
}

/** Story 1.5, step 3b: sets `last_used_at` on the session and on the active pass, in one batch. */
export async function renewAccess(_store: Store, _access: Access, _now: number): Promise<void> {}

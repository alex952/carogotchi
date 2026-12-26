import type { ErrorCode } from '@caromagotchi/contracts/errors';
import type { Actor } from './policy';

export interface HttpEnv {
  Variables: {
    requestId: string;
    actor: Actor;
    errorCode?: ErrorCode;
  };
}

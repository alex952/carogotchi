import type { ErrorCode } from '@caromagotchi/contracts/errors';

export interface HttpEnv {
  Variables: {
    requestId: string;
    errorCode?: ErrorCode;
  };
}

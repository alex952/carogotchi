/** How the Clan is doing. This module only reads. */
import type { MetricsResponse } from '@caromagotchi/contracts/metrics';
import type { Store } from '../../store/store';
import { ApiError } from '../api-error';

interface Services {
  readonly store: Store;
  readonly now: number;
}

/** The figures of a closed week; without `week`, of the latest one, if there is any. */
export async function readMetrics(_services: Services, _week?: number): Promise<MetricsResponse> {
  // Contract step of story 2.6: the route answers `internal` until it has its logic.
  throw new ApiError('internal');
}

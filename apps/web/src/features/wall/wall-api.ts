import {
  type RankingResponse,
  rankingResponseSchema,
  type WallResponse,
  type WallScope,
  wallResponseSchema,
} from '@caromagotchi/contracts/wall';
import { apiGet, apiRefresh } from '../../app/api-client';

const RANKING = '/api/ranking';

const pathOf = (scope: WallScope, cursor?: string) =>
  `/api/wall?${new URLSearchParams({ scope, ...(cursor && { cursor }) })}` as const;

/** Without a cursor, the first page. */
export const readWall = async (scope: WallScope, cursor?: string): Promise<WallResponse> =>
  wallResponseSchema.parse(await apiGet(pathOf(scope, cursor)));

/** For the refresh that nobody asked for: it does not keep the session alive. */
export const refreshWall = async (scope: WallScope): Promise<WallResponse> =>
  wallResponseSchema.parse(await apiRefresh(pathOf(scope)));

export const readRanking = async (): Promise<RankingResponse> =>
  rankingResponseSchema.parse(await apiGet(RANKING));

/** As `refreshWall`. */
export const refreshRanking = async (): Promise<RankingResponse> =>
  rankingResponseSchema.parse(await apiRefresh(RANKING));

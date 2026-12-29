import {
  type FamilyCarodex,
  familyCarodexSchema,
  type MyCarodex,
  myCarodexSchema,
} from '@caromagotchi/contracts/collection';
import { apiGet, apiRefresh } from '../../app/api-client';

export const readMyCarodex = async (): Promise<MyCarodex> =>
  myCarodexSchema.parse(await apiGet('/api/carodex'));

export const readFamilyCarodex = async (): Promise<FamilyCarodex> =>
  familyCarodexSchema.parse(await apiGet('/api/carodex/family'));

// For the refresh that nobody asked for: it does not keep the session alive.

export const refreshMyCarodex = async (): Promise<MyCarodex> =>
  myCarodexSchema.parse(await apiRefresh('/api/carodex'));

export const refreshFamilyCarodex = async (): Promise<FamilyCarodex> =>
  familyCarodexSchema.parse(await apiRefresh('/api/carodex/family'));

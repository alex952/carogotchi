import type { Statement } from '../../store/store';

/**
 * For a command of another module that must collide with those that change the same Member, such as
 * retiring them (AD-42).
 */
export const bumpMember = (memberId: string): Statement => ({
  sql: 'UPDATE members SET version = version + 1 WHERE id = ?',
  params: [memberId],
});

/** The weekly clean-up of the visits (E06-REQ-90): `:now` is all that the flow replaces. */
export const VISIT_CLEAN_UP = 'DELETE FROM visits WHERE visited_at <= :now - 604800000;';

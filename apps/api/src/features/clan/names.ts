/** What makes two names equal: «Leo» and «LEO» collide, «Jose» and «José» do not (AD-28). */
export const nameKey = (normalisedName: string): string => normalisedName.toLowerCase();

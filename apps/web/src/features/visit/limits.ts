/** The uses of a limit of the day. */
export interface Uses {
  readonly used: number;
  readonly max: number;
}

export const leftOf = ({ used, max }: Uses): number => Math.max(0, max - used);

/** «queda 1» or «quedan 2», as a screen reader says it. */
export const leftText = (left: number): string => `${left === 1 ? 'queda' : 'quedan'} ${left}`;

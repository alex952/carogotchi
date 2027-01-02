/** What the promise gives, or nothing if it takes longer. */
export const within = <Result>(ms: number, promise: Promise<Result>): Promise<Result | undefined> =>
  Promise.race([
    promise,
    new Promise<undefined>((resolve) => {
      setTimeout(resolve, ms);
    }),
  ]);

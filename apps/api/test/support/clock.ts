/** An invented instant, so that no test depends on the real date. */
export const TEST_NOW = Date.UTC(2026, 0, 15, 12);

/** The seed of the app under test: the same for every request until the test changes it. */
export class TestSeed {
  value = 0;

  next(): number {
    return this.value;
  }
}

/** The clock of the app under test: time moves only when the test says so. */
export class TestClock {
  #now = TEST_NOW;

  now(): number {
    return this.#now;
  }

  advance(milliseconds: number): void {
    this.#now += milliseconds;
  }
}

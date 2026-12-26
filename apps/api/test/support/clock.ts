/** An invented instant, so that no test depends on the real date. */
export const TEST_NOW = Date.UTC(2026, 0, 15, 12);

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

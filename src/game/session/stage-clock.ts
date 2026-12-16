/**
 * The stage clock: whole seconds left, and the updates until the next second is up. It counts; the
 * panel that shows it and the rule for running out of time are elsewhere.
 */
export class StageClock {
  /** Whole seconds left; the panel shows them as three decimal digits. */
  secondsRemaining = 0;
  /** Updates left until the clock shows the next second; reloaded when it reaches zero. */
  private updatesToNextSecond = 0;

  /** Updates pass: the countdown to the next second runs down, to zero and no further. */
  advance(updates: number): void {
    this.updatesToNextSecond = Math.max(0, this.updatesToNextSecond - updates);
  }

  /** One update: whether a second is up, that is the countdown had reached zero (it is reloaded). */
  tick(updatesPerSecond: number): boolean {
    if (this.updatesToNextSecond !== 0) {
      return false;
    }

    this.updatesToNextSecond = updatesPerSecond;

    return true;
  }
}

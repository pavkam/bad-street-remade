import type { Street } from './street.js';

/** Frames in one second on the stage clock; a real second is 18 (`GameParameters.clock`). */
const FRAMES_PER_CLOCK_SECOND = 17;

/**
 * The stage clock: whole seconds left, and the frames until the next second is up. One clock serves
 * the game: the demo finds what the last game left on it. The panel that shows it is elsewhere.
 */
export class StageClock {
  /** Whole seconds left; the panel shows them as three decimal digits. */
  secondsRemaining = 0;
  /** Frames left until the clock shows the next second; reloaded when it reaches zero. */
  private framesToNextSecond = 0;

  /** A stage starts: the clock holds the street's time limit less its restart point's penalty. */
  start(street: Street, checkpoint: number): void {
    const restartPoint = street.restartAt(checkpoint);

    if (restartPoint === undefined) {
      throw new RangeError(
        `Street ${String(street.id)} has no restart point ${String(checkpoint)}`,
      );
    }

    // `street()` refuses a street whose penalties leave nothing of its limit.
    this.secondsRemaining = street.timeLimitSeconds - restartPoint.timePenaltySeconds;
  }

  /** A frame passes: the countdown to the next second runs down, to zero and no further. */
  passFrame(): void {
    this.framesToNextSecond = Math.max(0, this.framesToNextSecond - 1);
  }

  /**
   * One frame of the stage. When a second is up the clock runs down; once the time has run out each
   * further second costs the player one point of health, until none is left.
   */
  update(player: { health: number }): void {
    if (this.framesToNextSecond !== 0) {
      return;
    }

    this.framesToNextSecond = FRAMES_PER_CLOCK_SECOND;

    if (this.secondsRemaining !== 0) {
      this.secondsRemaining--;
    } else if (player.health > 0) {
      player.health--;
    }
  }
}

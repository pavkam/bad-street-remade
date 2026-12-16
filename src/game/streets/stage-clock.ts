import { GameParameters } from '../parameters.js';
import { restartAt, type Street } from './street.js';

/**
 * The stage clock: whole seconds left, and the updates until the next second is up. One clock serves
 * the game: the demo finds what the last game left on it. The panel that shows it is elsewhere.
 */
export class StageClock {
  /** Whole seconds left; the panel shows them as three decimal digits. */
  secondsRemaining = 0;
  /** Updates left until the clock shows the next second; reloaded when it reaches zero. */
  private updatesToNextSecond = 0;

  /** A stage starts: the clock holds the street's time limit less its restart point's penalty. */
  start(street: Street, checkpoint: number): void {
    const restartPoint = restartAt(street, checkpoint);

    if (restartPoint === undefined) {
      throw new RangeError(
        `Street ${String(street.id)} has no restart point ${String(checkpoint)}`,
      );
    }

    // The registry has refused any limit that is not a whole number of tens of seconds.
    const { timeLimitSeconds: limit } = street;
    const { timePenaltySeconds: penalty } = restartPoint;

    this.secondsRemaining =
      limit >= penalty ? limit - penalty : GameParameters.stage.minimumPenalizedSeconds;
  }

  /** Updates pass: the countdown to the next second runs down, to zero and no further. */
  advance(updates: number): void {
    this.updatesToNextSecond = Math.max(0, this.updatesToNextSecond - updates);
  }

  /**
   * One update of the stage. When a second is up the clock runs down; once the time has run out each
   * further second costs the player one point of health, until none is left.
   */
  update(player: { health: number }): void {
    if (this.updatesToNextSecond !== 0) {
      return;
    }

    this.updatesToNextSecond = GameParameters.stage.updatesPerClockSecond;

    if (this.secondsRemaining !== 0) {
      this.secondsRemaining--;
    } else if (player.health > 0) {
      player.health--;
    }
  }
}

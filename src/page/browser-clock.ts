import type { GameClock } from '../game/index.js';
import { GameParameters } from '../parameters.js';

/** The length of a tick of the game's clock on the page. */
export const TICK_MILLISECONDS = 1000 / GameParameters.clock.framesPerSecond;

/** The game's clock on the page, which counts ticks from when it was started. */
export class BrowserClock implements GameClock {
  private startedAt = 0;

  /** Counts from zero again. */
  start(): void {
    this.startedAt = performance.now();
  }

  readTick(): number {
    return Math.floor((performance.now() - this.startedAt) / TICK_MILLISECONDS);
  }

  async waitForNextTick(previous: number): Promise<number> {
    const due = this.startedAt + (previous + 1) * TICK_MILLISECONDS;
    let tick = this.readTick();

    while (tick === previous) {
      await this.waitMilliseconds(Math.max(1, due - performance.now()));
      tick = this.readTick();
    }

    return tick;
  }

  waitMilliseconds(milliseconds: number): Promise<void> {
    return new Promise((resolve) => {
      setTimeout(resolve, Math.max(0, milliseconds));
    });
  }
}

import { GameParameters } from '../parameters.js';
import type { GameClock } from './index.js';

/** Sets the speed of the game, which counts everything in frames: one frame a tick of the host's clock. */
export class FramePacer {
  /** The tick the next frame is due on. */
  private nextFrameTick = 1;

  constructor(private readonly clock: () => GameClock) {}

  /** Waits for the clock's next tick. */
  async waitTick(): Promise<void> {
    const clock = this.clock();

    await clock.waitForNextTick(clock.readTick());
  }

  /**
   * Waits until the next frame is due. A frame that is late is not waited for, so the game catches up;
   * far behind (a paused tab), it goes on from where it is.
   */
  async waitUntilFrameIsDue(): Promise<void> {
    const tick = this.clock().readTick();

    if (tick < this.nextFrameTick) {
      await this.waitTick();
    } else if (tick - this.nextFrameTick >= GameParameters.clock.maxFramesBehind) {
      this.nextFrameTick = tick;
    }

    this.nextFrameTick++;
  }
}

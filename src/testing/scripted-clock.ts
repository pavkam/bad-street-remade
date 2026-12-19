import { STEP_MS } from '../timing.js';
import type { TimingProvider } from '../game/index.js';

/** A clock that moves only when the game waits for it: each wait is one tick later. */
export class ScriptedClock implements TimingProvider {
  /** Called as the game starts to wait, with the tick it waits on: a test presses keys or stops there. */
  constructor(
    public tick = 0,
    private readonly onWait?: (tick: number) => void,
  ) {}

  readMilliseconds(): number {
    return this.readTick() * STEP_MS;
  }

  async waitUntil(deadline: number): Promise<number> {
    while (this.readMilliseconds() < deadline) {
      await this.waitForNextTick(this.tick);
    }

    return this.readMilliseconds();
  }

  readTick(): number {
    return this.tick;
  }

  /** Shake delays consume no scripted ticks. An input wait needs an explicit release in the script. */
  waitMilliseconds(milliseconds: number): Promise<void> {
    return milliseconds === 0
      ? Promise.reject(new RangeError('The game asked for input outside the scenario'))
      : Promise.resolve();
  }

  waitForNextTick(previous: number): Promise<number> {
    if (previous !== this.tick) {
      throw new RangeError(
        `The game waited on tick ${String(previous)} at tick ${String(this.tick)}`,
      );
    }

    this.onWait?.(this.tick);

    return Promise.resolve(++this.tick);
  }
}

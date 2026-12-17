import type { GameClock } from '../game/index.js';

/** A clock that moves only when the game waits for it: each wait is one tick later. */
export class ScriptedClock implements GameClock {
  /** Called as the game starts to wait, with the tick it waits on: a test presses keys or stops there. */
  constructor(
    public tick = 0,
    private readonly onWait?: (tick: number) => void,
  ) {}

  readTick(): number {
    return this.tick;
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

import { GameParameters } from './parameters.js';

/*
 * The units an author writes in, stated once:
 *  - distance: world units (the world is 512 wide; a scene column is two units);
 *  - time: frames. Every actor takes one step in a frame, and every counter (a pose's `hold`, an
 *    enemy's timeout, a wait, a banner) goes down by one in it;
 *  - speed: world units per frame.
 * Pose sheets state their numbers in world units too, whatever resolution their pictures are drawn at
 * (the sheet's `artScale`); only the drawing code counts picture pixels.
 *
 * A frame lasts one tick of the game's clock, 1/18 of a second, so a real second is 18 frames. A second
 * on the stage clock is 17 (`stage.framesPerClockSecond`), as in the original: a 150 second stage lasts
 * 2,550 frames.
 */

/** The game's clock runs at 18 ticks a second; every wait and cue duration is counted in them. */
export const NOMINAL_TICKS_PER_SECOND = 18;

export const MILLISECONDS_PER_SECOND = 1000;

export interface GameClock {
  readTick(): number;
  waitForNextTick(previous: number): Promise<number>;
}

/** Tick counts are ordinary monotonic numbers, including sessions longer than 65,536 ticks. */
export async function waitTimerTickChanges(clock: GameClock, ticks: number): Promise<number> {
  let previous = clock.readTick();

  for (let remaining = Math.max(0, Math.ceil(ticks)); remaining > 0; remaining--) {
    previous = await clock.waitForNextTick(previous);
  }

  return previous;
}

interface FramePacing {
  waited: boolean;
  reset: boolean;
  elapsed: number;
}

export async function waitNominalSecondsOrKey(
  clock: GameClock,
  seconds: number,
  pollKey: () => string | undefined,
): Promise<{ key: string | undefined; remaining: number }> {
  let remaining = Math.max(0, Math.ceil(seconds * NOMINAL_TICKS_PER_SECOND));

  while (remaining > 0) {
    await waitTimerTickChanges(clock, 1);
    const key = pollKey();

    if (key !== undefined) {
      return { key, remaining };
    }

    remaining--;
  }

  return { key: undefined, remaining: 0 };
}

/** Pace game frames without wrapping clocks or emulating unsigned subtraction. */
export class GameTiming {
  private lastClockTick = 0;
  private elapsedTickAccumulator = 0;
  private gameFrameCounter = 0;

  async paceGameFrame(clock: GameClock): Promise<FramePacing> {
    this.gameFrameCounter++;
    const tick = clock.readTick();
    const delta = Math.max(0, tick - this.lastClockTick);

    this.lastClockTick = tick;
    this.elapsedTickAccumulator += delta >= GameParameters.clock.maxContiguousTickGap ? 1 : delta;
    const lag = this.elapsedTickAccumulator - this.gameFrameCounter;

    if (lag < 0) {
      await waitTimerTickChanges(clock, 1);

      return { waited: true, reset: false, elapsed: this.elapsedTickAccumulator };
    }

    if (lag >= GameParameters.clock.frameBacklogReset) {
      this.gameFrameCounter = 0;
      this.elapsedTickAccumulator = 1;

      return { waited: false, reset: true, elapsed: 1 };
    }

    return { waited: false, reset: false, elapsed: this.elapsedTickAccumulator };
  }
}

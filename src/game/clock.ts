import { GameParameters } from './parameters.js';

/*
 * The units an author writes in, stated once:
 *  - distance: world units (the world is 512 wide; a scene column is two units);
 *  - time: game updates (`hold`, frame durations) or seconds, where a value is thought of in
 *    seconds (an enemy's timeout); a second is `stage.updatesPerClockSecond` updates;
 *  - speed: world units per update.
 * Pose sheets state their numbers in world units too, whatever resolution their pictures are drawn at
 * (the sheet's `artScale`); only the drawing code counts picture pixels.
 *
 * Time has four names, with these ratios (measured on the recordings of the original; tag
 * `dos-verification-v1`). A frame is the step an actor takes; an update is a third of it:
 *  - tick: one beat of the game's clock, 1/18 of a second (18.2 a second on the machine's timer).
 *    The browser clock keeps the nominal 18 (`NOMINAL_TICKS_PER_SECOND`).
 *  - frame: one paced pass of the loop, one tick long at most. Every actor takes one step (one
 *    poll) in a frame, and every frame count in a pose sheet is in frames. So a real second is
 *    18 frames.
 *  - update: the unit the game's counters (waits, banners, an enemy's timeout) are written in, a
 *    third of a frame (`UPDATES_PER_FRAME`): a counter is lowered by three each frame and stops at
 *    zero. `startMessageUpdates: 75` is 25 frames.
 *  - stage second: the stage clock lowers a counter of `stage.updatesPerClockSecond` (50) updates; 50 is
 *    16 frames of three and two over, so the clock changes every 17 frames, not 16.67: a stage
 *    second is 17 frames, 0.944 of a real second. A 150 second stage lasts 2,550 frames.
 *    `seconds()` writes an authored time in these updates, which is why the two seconds differ.
 * An update is not an actor step; that is a frame. Nothing here changes a value: it names what the
 * values already are.
 */

/** The game's clock runs at 18 ticks a second; every wait and cue duration is counted in them. */
export const NOMINAL_TICKS_PER_SECOND = 18;

/** The updates one paced frame stands for: a third of a frame is one update. */
export const UPDATES_PER_FRAME = 3;

/**
 * How far from a whole number of updates a time in seconds may be and still count as that number
 * (floating-point noise only).
 */
const SECONDS_ROUNDING_TOLERANCE = 1e-6;

/**
 * A time in seconds as a whole number of updates. A value that is not a whole number of updates
 * is an error rather than a silent rounding, so no authored time drifts from what is written.
 */
export function seconds(value: number): number {
  const perSecond = GameParameters.stage.updatesPerClockSecond;
  const updates = value * perSecond;
  const whole = Math.round(updates);

  if (Math.abs(updates - whole) > SECONDS_ROUNDING_TOLERANCE) {
    throw new RangeError(
      `${String(value)} seconds is not a whole number of updates (${String(perSecond)} a second)`,
    );
  }

  return whole;
}

export const MILLISECONDS_PER_SECOND = 1000;

/** The updates a wait still has to cover after one more paced frame: down to zero and no further. */
export function updatesLeftAfterFrame(updates: number): number {
  return Math.max(0, updates - UPDATES_PER_FRAME);
}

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

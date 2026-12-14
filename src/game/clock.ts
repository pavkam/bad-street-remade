import {
  FRAME_BACKLOG_RESET,
  MAX_CONTIGUOUS_TICK_GAP,
  NOMINAL_TICKS_PER_SECOND,
} from './timing.js';
import type { GameComponents } from './components.js';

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

export interface FramePacing {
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
  lastClockTick = 0;
  elapsedTickAccumulator = 0;
  gameFrameCounter = 0;
  waitCountdown = 0;
  constructor(readonly game: GameComponents) {}

  resetForNewSession(): void {
    this.waitCountdown = 0;
  }

  async paceGameFrame(clock: GameClock): Promise<FramePacing> {
    this.gameFrameCounter++;
    const tick = clock.readTick();
    const delta = Math.max(0, tick - this.lastClockTick);

    this.lastClockTick = tick;
    this.elapsedTickAccumulator += delta >= MAX_CONTIGUOUS_TICK_GAP ? 1 : delta;
    const lag = this.elapsedTickAccumulator - this.gameFrameCounter;

    if (lag < 0) {
      await waitTimerTickChanges(clock, 1);

      return { waited: true, reset: false, elapsed: this.elapsedTickAccumulator };
    }

    if (lag >= FRAME_BACKLOG_RESET) {
      this.gameFrameCounter = 0;
      this.elapsedTickAccumulator = 1;

      return { waited: false, reset: true, elapsed: 1 };
    }

    return { waited: false, reset: false, elapsed: this.elapsedTickAccumulator };
  }
}

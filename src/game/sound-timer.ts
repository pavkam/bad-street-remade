import type { SoundSystem } from '../audio/index.js';
import type { GameClock } from './index.js';

/** Plays the sound on the host's clock: one step of the music and the effects for each tick that passed. */
export class SoundTimer {
  /** The clock's tick the sound has been played up to. */
  private ticks = 0;
  private active = false;

  constructor(
    private readonly audio: Pick<SoundSystem, 'tick'>,
    private readonly clock: () => GameClock,
  ) {}

  /** From here on the music and the effects follow the clock. */
  start(): void {
    this.ticks = this.clock().readTick();
    this.active = true;
  }

  /** From here on the clock runs without the sound. */
  stop(): void {
    this.active = false;
  }

  /** Plays the sound up to the clock's tick. */
  service(): void {
    const tick = this.clock().readTick();

    if (!this.active) {
      this.ticks = tick;

      return;
    }

    while (this.ticks < tick) {
      this.ticks++;
      this.audio.tick();
    }
  }
}

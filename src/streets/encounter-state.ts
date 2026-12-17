import type { ScrollGate } from './index.js';

/** How far a street's encounter has come, for what reads it: the scroll gate, and whether it is over. */
export class EncounterState {
  unavailableSpawn: 'retry' | 'skip' = 'retry';
  finished = false;
  private gate: ScrollGate = 'scrolling';

  /** Whether the street scrolls, waits for a fight or is held at its end. */
  get scrollGate(): ScrollGate {
    return this.gate;
  }

  /** A fight holds the street still until it is fought. */
  pauseScrolling(): void {
    this.gate = 'encounter-paused';
  }

  /** The street scrolls again. */
  resumeScrolling(): void {
    this.gate = 'scrolling';
  }

  /** The camera has reached the street's last column: the background stays. */
  holdAtEnd(): void {
    this.gate = 'background-held';
  }

  /** What this state is now, kept after its encounter. */
  copy(): EncounterState {
    return Object.assign(new EncounterState(), this);
  }
}

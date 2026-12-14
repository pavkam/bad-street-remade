import type { GameComponents } from '../components.js';
import type { Level, LevelEncounterState } from '../levels/level.js';
import { createLevel } from '../levels/registry.js';

export interface StageUpdate {
  readonly yielded: boolean;
  readonly spawned: number;
}

/** Assembles the current level and exposes its encounter state to the rest of the engine. */
export class StageDirector {
  private activeLevel: Level | null = null;
  private dormantEncounter: LevelEncounterState = {
    initialPlayerPending: true,

    unavailableSpawn: 'retry',
    scrollGate: 'scrolling',
    finished: false,
  };

  constructor(readonly game: GameComponents) {}

  /** Drop the level and leave a dormant encounter that scrolls and has not finished. */
  resetForNewSession(): void {
    this.reset();
    this.encounter.scrollGate = 'scrolling';
    this.encounter.finished = false;
  }

  get level(): Level | null {
    return this.activeLevel;
  }

  get encounter(): LevelEncounterState {
    return this.activeLevel?.encounter ?? this.dormantEncounter;
  }

  /** Preserve the last visible encounter values until the next level is initialized. */
  reset(): void {
    this.dormantEncounter = { ...this.encounter };
    this.activeLevel?.cancel();
    this.activeLevel = null;
  }

  initializeLevel(variant: number, difficulty: number): boolean {
    this.reset();
    this.activeLevel = createLevel(this.game, variant, difficulty, this.encounter.scrollGate);

    return this.activeLevel !== null;
  }

  advanceEncounters(): StageUpdate {
    this.game.entities.advanceEntityTimeouts();

    if (!this.activeLevel) {
      throw new Error('No level has been initialized');
    }

    return { yielded: true, ...this.activeLevel.advance() };
  }
}

import type { EntityPool } from '../entities/pool.js';
import type { Encounter, EncounterContext, EncounterState } from '../streets/encounter.js';
import type { StreetRegistry } from '../streets/registry.js';
import type { PlayerSession } from '../session/players.js';

export interface StageUpdate {
  readonly spawned: number;
}

/** What the stage director needs of the game: the entity timeouts, the streets and what an encounter reads. */
export interface StageDirectorContext {
  readonly entities: Pick<EntityPool, 'advanceEntityTimeouts'>;
  readonly streets: Pick<StreetRegistry, 'create'>;
  readonly encounters: EncounterContext;
  readonly session: Pick<PlayerSession, 'active'>;
}

/** Assembles the current street's encounter and exposes its encounter state to the rest of the engine. */
export class StageDirector {
  private running: Encounter | null = null;
  private dormantEncounter: EncounterState = {
    initialPlayerPending: true,
    unavailableSpawn: 'retry',
    scrollGate: 'scrolling',
    finished: false,
  };

  constructor(private readonly game: StageDirectorContext) {}

  /** Drop the encounter and leave a dormant encounter that scrolls and has not finished. */
  resetForNewSession(): void {
    this.reset();
    this.encounter.scrollGate = 'scrolling';
    this.encounter.finished = false;
  }

  /** The script playing the current street, or none between streets. */
  get activeEncounter(): Encounter | null {
    return this.running;
  }

  get encounter(): EncounterState {
    return this.running?.encounter ?? this.dormantEncounter;
  }

  /** Preserve the last visible encounter values until the next encounter starts. */
  reset(): void {
    this.dormantEncounter = { ...this.encounter };
    this.running?.cancel();
    this.running = null;
  }

  /** Whether the street has sent its last wave and holds the scroll at its end. */
  get heldAtEnd(): boolean {
    return this.encounter.scrollGate === 'background-held' && this.encounter.finished;
  }

  /** Starts the street and checkpoint the active player is on. */
  startActiveStreet(): void {
    const { streetId, checkpoint } = this.game.session.active;

    if (!this.startEncounter(streetId, checkpoint)) {
      throw new RangeError(
        `Unsupported stage ${String(streetId)} checkpoint ${String(checkpoint)}`,
      );
    }
  }

  startEncounter(streetId: number, checkpoint: number): boolean {
    this.reset();
    this.running = this.game.streets.create(
      this.game.encounters,
      streetId,
      checkpoint,
      this.encounter.scrollGate,
    );

    return this.running !== null;
  }

  advanceEncounters(): StageUpdate {
    this.game.entities.advanceEntityTimeouts();

    if (!this.running) {
      throw new Error('No encounter has been started');
    }

    return this.running.advance();
  }
}

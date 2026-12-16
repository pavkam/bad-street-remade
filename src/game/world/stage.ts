import type { EntityPool } from '../entities/pool.js';
import { Encounter, type EncounterContext, type EncounterState } from '../streets/encounter.js';
import { restartAt, type Street } from '../streets/street.js';
import type { PlayerSession } from '../session/players.js';

/** What the stage director needs of the game: the entity timeouts, the streets and what an encounter reads. */
export interface StageDirectorContext {
  readonly entities: Pick<EntityPool, 'advanceEntityTimeouts'>;
  readonly streets: readonly Street[];
  readonly encounters: EncounterContext;
  readonly session: Pick<PlayerSession, 'active'>;
}

/** Assembles the current street's encounter and exposes its encounter state to the rest of the engine. */
export class StageDirector {
  private running: Encounter | null = null;
  private dormantEncounter: EncounterState = {
    unavailableSpawn: 'retry',
    scrollGate: 'scrolling',
    finished: false,
  };

  constructor(private readonly game: StageDirectorContext) {}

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
    const street = this.game.streets.find((candidate) => candidate.id === streetId);

    // A street the game does not list, or a restart point it does not have, is no stage.
    const restart = street && restartAt(street, checkpoint);

    if (!restart) {
      this.running = null;

      return false;
    }

    this.running = new Encounter(this.game.encounters, street, restart.index);

    return true;
  }

  advanceEncounters(): void {
    this.game.entities.advanceEntityTimeouts();

    if (!this.running) {
      throw new Error('No encounter has been started');
    }

    this.running.advance();
  }
}

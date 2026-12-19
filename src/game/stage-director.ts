import { encounter, encounterState } from '../streets/engine/encounter.js';
import type { Encounter, EncounterHost, EncounterState } from '../streets/engine/index.js';
import { validateInteger } from '../utils.js';
import type { Game } from './index.js';

/**
 * Runs the stage the active player is on: assembles the street's encounter and exposes its state, enters
 * the street's picture at the checkpoint, and holds the end gate.
 */
export class StageDirector {
  private running: Encounter | null = null;
  private dormantEncounter = encounterState();
  private endColumn: number | undefined;

  constructor(
    private readonly game: Game,
    private readonly host: EncounterHost,
  ) {}

  get encounter(): EncounterState {
    return this.running?.state ?? this.dormantEncounter;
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
    const { streetIndex, checkpoint } = this.game.session.active;

    if (!this.startEncounter(streetIndex, checkpoint)) {
      throw new RangeError(
        `Unsupported stage ${String(streetIndex)} checkpoint ${String(checkpoint)}`,
      );
    }
  }

  startEncounter(streetIndex: number, checkpoint: number): boolean {
    this.reset();
    const street = this.game.streets[streetIndex];

    // A street the game does not list, or a restart point it does not have, is no stage.
    const restart = street?.restartAt(checkpoint);

    if (!street || !restart) {
      this.running = null;

      return false;
    }

    this.running = encounter(this.host, street, restart.index);

    return true;
  }

  advanceEncounters(): void {
    if (!this.running) {
      throw new Error('No encounter has been started');
    }

    this.running.advance();
  }

  /** Open the active checkpoint and start the street's opening scroll. */
  open(): void {
    this.startActiveStreet();
    const { street } = this.game;
    const { streetIndex, checkpoint } = this.game.session.active;
    const restart = street.restartAt(checkpoint);

    if (!restart) {
      throw new RangeError(
        `Street ${String(streetIndex)} has no restart point ${String(checkpoint)}`,
      );
    }

    const { opens } = restart;
    const firstColumn = street.columnAt(opens.at ?? 0);

    this.endColumn = street.columnAt(opens.gate ?? 100);
    this.game.playfield.open(opens.panorama ?? street.panorama, firstColumn, this);
  }

  /** The end gate: once the camera reaches the street's last column the background is held. */
  holdAtStreetEnd(worldColumn: number): void {
    validateInteger(worldColumn, 'worldColumn');

    if (this.endColumn === undefined) {
      throw new Error('Street progress checked before entry');
    }

    if (worldColumn >= this.endColumn) {
      this.encounter.scrollGate = 'background-held';
    }
  }

  /** The encounter can hold the camera during a fight or at the end of the street. */
  get scrolling(): boolean {
    return this.encounter.scrollGate === 'scrolling';
  }
}

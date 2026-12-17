import type { Session } from '../session/index.js';
import type { Camera } from './camera.js';
import { Encounter, type EncounterContext } from './encounter.js';
import { EncounterState } from './encounter-state.js';
import type { Playfield } from './playfield/playfield.js';
import type { Slots } from './playfield/slots.js';
import type { Street } from './street.js';
import type { StreetScenery } from './street-scenery.js';

/** What the stage director needs of the game: the streets, what an encounter reads, the units on the street, the camera and the scenery. */
interface StageDirectorContext {
  readonly playfield: Pick<Playfield, 'move' | 'scrollLeft'> & {
    readonly slots: Pick<Slots, 'advanceTimeouts'>;
  };
  readonly streets: readonly Street[];
  readonly encounters: EncounterContext;
  readonly session: Pick<Session, 'active'>;
  readonly camera: Pick<Camera, 'advance' | 'worldColumn'>;
  readonly scenery: Pick<StreetScenery, 'enter'>;
}

/**
 * Runs the stage the active player is on: assembles the street's encounter and exposes its state, enters
 * the street's picture at the checkpoint, holds the end gate and moves the camera and the units on.
 */
export class StageDirector {
  private running: Encounter | null = null;
  private dormantEncounter = new EncounterState();
  private endColumn: number | undefined;

  constructor(private readonly game: StageDirectorContext) {}

  get encounter(): EncounterState {
    return this.running?.encounter ?? this.dormantEncounter;
  }

  /** Preserve the last visible encounter values until the next encounter starts. */
  reset(): void {
    this.dormantEncounter = this.encounter.copy();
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
    const restart = street?.restartAt(checkpoint);

    if (!street || !restart) {
      this.running = null;

      return false;
    }

    this.running = new Encounter(this.game.encounters, street, restart.index);

    return true;
  }

  advanceEncounters(): void {
    this.game.playfield.slots.advanceTimeouts();

    if (!this.running) {
      throw new Error('No encounter has been started');
    }

    this.running.advance();
  }

  /** Enter the street at the active checkpoint; the column its first visible column is. */
  enterStreet(street: Street): number {
    const { streetId, checkpoint } = this.game.session.active;
    const restart = street.restartAt(checkpoint);

    if (!restart) {
      throw new RangeError(`Street ${String(streetId)} has no restart point ${String(checkpoint)}`);
    }

    const { opens } = restart;
    const firstColumn = street.columnAt(opens.at ?? 0);

    this.endColumn = street.columnAt(opens.gate ?? 100);
    this.game.scenery.enter(opens.panorama ?? street.panorama, firstColumn);

    return firstColumn;
  }

  /** The end gate: once the camera reaches the street's last column the background is held. */
  holdAtStreetEnd(): void {
    if (this.endColumn === undefined) {
      throw new Error('Street progress checked before entry');
    }

    if (this.game.camera.worldColumn >= this.endColumn) {
      this.encounter.holdAtEnd();
    }
  }

  /**
   * One frame's update, before the picture is drawn: the camera moves on, then the units. It also runs
   * on frames that show no street (a card, the menu).
   */
  update(): void {
    this.advanceCamera();
    this.game.playfield.move();
  }

  /** The camera follows as far as the encounter lets it; what it scrolls by carries the units left. */
  advanceCamera(): void {
    const distance = this.game.camera.advance(this.encounter.scrollGate);

    if (distance > 0) {
      this.game.playfield.scrollLeft(distance);
    }
  }
}

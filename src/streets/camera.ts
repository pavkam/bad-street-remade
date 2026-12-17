import type { Area } from '../rendering/index.js';
import { PAGE_WIDTH } from '../units/world.js';
import type { ScrollGate } from './street.js';

/** How far a shake moves the street and the units down, in world units. */
const SHAKE_UNITS = 4;

/** World units across one street column: the camera moves along the street in whole columns. */
export const STREET_COLUMN_UNITS = 8;
/** How much of the street is seen below the status panel, from its top to its foot, in world units. */
export const STREET_HEIGHT = 168;

/*
 * Where the camera follows the player. Each speed starts at one x and stops a little below it, so
 * the camera does not flicker between two speeds at the edge.
 */
/** The camera starts to follow at walking speed when the player reaches this x. */
const WALK_FOLLOW_STARTS_AT_X = 190;
/** ...and stops when the player falls back below this one. */
const WALK_FOLLOW_STOPS_BELOW_X = 188;
/** It follows at running speed from this x. */
const RUN_FOLLOW_STARTS_AT_X = 205;
/** ...and drops back to walking below this one. */
const RUN_FOLLOW_STOPS_BELOW_X = 203;

/** The street is drawn one screen's width of columns ahead of the camera. */
export const PREFILL_COLUMNS = 40;

/**
 * How the camera follows the player: not at all, at a walk or at a run. Hysteresis of the player's
 * place decides it (`followPlayer`); it is not a distance. A walk and a run both advance a full
 * column every other update (`stepUnits`); the recordings keep the three as the numbers 0, 1, 2.
 */
const Follow = { Still: 0, Walk: 1, Run: 2 } as const;

type FollowSpeed = (typeof Follow)[keyof typeof Follow];

/**
 * The camera on the street: where the street is scrolled to and how it moves along it (following the
 * player under the street's scroll gate), and the shake. World columns include the 40-column entry
 * prefill. Steps and phases are measured in world units. The follow and gate rules stay here, beside
 * the position they move: the street's script waits on `hasPassedColumn`.
 */
export class Camera {
  /** Whether the picture is shaken now. */
  shaken = false;
  worldColumn = 0;
  /** How far the camera moves this update: nothing, or one whole street column. */
  stepUnits = 0;
  private phaseUnits = 0;
  follow: FollowSpeed = Follow.Still;

  /**
   * The part of the street that is seen, in world units from its upper left corner. It moves by whole
   * columns; the units move by the steps between them too.
   */
  get view(): Area {
    return {
      left: (this.worldColumn - PREFILL_COLUMNS) * STREET_COLUMN_UNITS,
      top: this.shaken ? -SHAKE_UNITS : 0,
      width: PREFILL_COLUMNS * STREET_COLUMN_UNITS,
      height: STREET_HEIGHT,
    };
  }

  resetViewport(phaseUnits = STREET_COLUMN_UNITS - 1): void {
    this.worldColumn = 0;
    this.stepUnits = 0;
    this.phaseUnits = phaseUnits;
  }

  /** The camera at rest at the street's start: no step, no follow request, the viewport reset. */
  atRest(): void {
    this.resetViewport();
    this.follow = Follow.Still;
  }

  beginPrefill(entryColumn: number): number {
    this.worldColumn = entryColumn;
    this.stepUnits = STREET_COLUMN_UNITS;

    return entryColumn + PREFILL_COLUMNS;
  }

  /**
   * Waits and wave repeats compare strictly against the low column, including on a saved entry. The
   * column is a plain number: the original held it in one byte, but no street reaches 256 columns (the
   * longest ends at 236), so a landmark never meets that wrap and a longer street needs none
   * (docs/evidence/removed-actor-routines.md, "The camera column's wrap at 256").
   */
  hasPassedColumn(landmark: number): boolean {
    return this.worldColumn > landmark;
  }

  followPlayer(playerX: number): void {
    // A player on the second page of the world is always followed at running speed.
    if (playerX >= PAGE_WIDTH) {
      this.follow = Follow.Run;
    } else if (this.follow === Follow.Still) {
      this.follow = playerX >= WALK_FOLLOW_STARTS_AT_X ? Follow.Walk : Follow.Still;
    } else if (this.follow === Follow.Walk) {
      if (playerX >= RUN_FOLLOW_STARTS_AT_X) {
        this.follow = Follow.Run;
      } else if (playerX < WALK_FOLLOW_STOPS_BELOW_X) {
        this.follow = Follow.Still;
      }
    } else if (playerX < RUN_FOLLOW_STOPS_BELOW_X) {
      this.follow = Follow.Walk;
    }

    // A camera that follows alternates a full column and rest, whether it walks or runs (the game's
    // step is always nothing or one column).
    this.stepUnits = this.follow !== Follow.Still && this.stepUnits === 0 ? STREET_COLUMN_UNITS : 0;
  }

  advance(gate: ScrollGate): number {
    const distance = gate === 'scrolling' ? this.stepUnits : 0;

    if (distance === 0) {
      return distance;
    }

    const nextPhase = this.phaseUnits - distance;
    const crossedColumn = nextPhase < 0;

    this.phaseUnits = crossedColumn ? nextPhase + STREET_COLUMN_UNITS : nextPhase;

    if (crossedColumn) {
      this.worldColumn++;
    }

    return distance;
  }
}

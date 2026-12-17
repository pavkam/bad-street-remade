import { Screen } from './screen.js';
import { PAGE_WIDTH } from '../actors/world.js';
import type { ScrollGate } from '../streets/street.js';

/** How far a shake moves the layers that shake: this many lines down. */
export const SHAKE_ROWS = 4;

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
 * The screen's one camera: where the street is scrolled to and how it moves along it (following the
 * player under the street's scroll gate), and the shake. World columns include the 40-column entry
 * prefill. Steps and phases are measured in world units. The follow and gate rules stay here, beside
 * the position they move: the street's script waits on `hasPassedColumn`.
 */
export class Camera {
  /** How far the camera is shaken down: 0, or `SHAKE_ROWS` while a shake is shown. */
  shakeRows = 0;
  worldColumn = 0;
  /** The column the picture was last composed at. */
  private pictureColumn = 0;
  /** How far the camera moves this update: nothing, or one whole street column. */
  stepUnits = 0;
  private phaseUnits = 0;
  follow: FollowSpeed = Follow.Still;

  /**
   * Whether the camera has moved right since the picture was last composed, which scrolls the
   * picture. A jump back (a new street, a restart) is not a scroll.
   */
  takeScroll(): boolean {
    const scrolled = this.worldColumn > this.pictureColumn;

    this.pictureColumn = this.worldColumn;

    return scrolled;
  }

  /** Passive scenery crops on whole columns. Partial steps still move the actors and their clipping phase. */
  get viewportLeftUnits(): number {
    return (this.worldColumn - PREFILL_COLUMNS) * Screen.STREET_COLUMN_UNITS;
  }

  resetViewport(phaseUnits = Screen.STREET_COLUMN_UNITS - 1): void {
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
    this.stepUnits = Screen.STREET_COLUMN_UNITS;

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
    this.stepUnits =
      this.follow !== Follow.Still && this.stepUnits === 0 ? Screen.STREET_COLUMN_UNITS : 0;
  }

  advance(gate: ScrollGate): number {
    const distance = gate === 'scrolling' ? this.stepUnits : 0;

    if (distance === 0) {
      return distance;
    }

    const nextPhase = this.phaseUnits - distance;
    const crossedColumn = nextPhase < 0;

    this.phaseUnits = crossedColumn ? nextPhase + Screen.STREET_COLUMN_UNITS : nextPhase;

    if (crossedColumn) {
      this.worldColumn++;
    }

    return distance;
  }
}

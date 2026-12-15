import { Screen } from '../rendering/screen.js';
import type { ScrollGate } from '../streets/definition.js';
import type { RandomInteger } from '../random.js';

/** Units across one street column: the camera scrolls whole columns of scenery. */
const COLUMN_UNITS = Screen.tileSize;
/** The street is drawn one screen's width of columns ahead of the camera. */
const PREFILL_COLUMNS = Screen.tileColumns;
const LANDMARK_PERIOD_COLUMNS = 256;

/** How fast the camera is asked to follow the player, in units per update. */
const Follow = { Still: 0, Walk: 1, Run: 2 } as const;

type FollowSpeed = (typeof Follow)[keyof typeof Follow];

/*
 * Where the player is on the page (x) decides how fast the camera follows. Each speed starts at one
 * x and stops a little below it, so the camera does not flicker between two speeds at the edge.
 */
/** The camera starts to follow at walking speed when the player reaches this x. */
const WALK_STARTS_AT_X = 190;
/** ...and stops when the player falls back below this one. */
const WALK_STOPS_BELOW_X = 188;
/** It follows at running speed from this x. */
const RUN_STARTS_AT_X = 205;
/** ...and drops back to walking below this one. */
const RUN_STOPS_BELOW_X = 203;
/** A player in the second page of the world (x of 256 or more) is always followed at running speed. */
const PLAYER_IN_SECOND_PAGE_X = 256;
const HIT_OFFSET_DRAWS = 4;
const HIT_OFFSET_DRAW_RANGE = 100;

/** World columns include the 40-column entry prefill. Steps and phases are measured in world units. */
export class StreetCamera {
  worldColumn = 0;
  stepUnits: 0 | 1 | 2 | 3 | 4 | 8 = 0;
  phaseUnits = 0;
  requestedUnitsPerUpdate: FollowSpeed = Follow.Still;

  /** Passive scenery crops on whole columns. Partial steps still move the actors and their clipping phase. */
  get viewportLeftUnits(): number {
    return (this.worldColumn - PREFILL_COLUMNS) * COLUMN_UNITS;
  }

  /** A new session starts at the left edge with no following request. */
  resetForNewSession(): void {
    this.resetViewport(0);
    this.requestedUnitsPerUpdate = Follow.Still;
  }

  resetViewport(phaseUnits = COLUMN_UNITS - 1): void {
    this.worldColumn = 0;
    this.stepUnits = 0;
    this.phaseUnits = phaseUnits;
  }

  beginPrefill(entryColumn: number): number {
    this.worldColumn = entryColumn;
    this.stepUnits = COLUMN_UNITS;

    return entryColumn + PREFILL_COLUMNS;
  }

  /** Waits and wave repeats compare strictly against the low column, including on a saved entry. */
  hasPassedColumn(landmark: number): boolean {
    return this.worldColumn % LANDMARK_PERIOD_COLUMNS > landmark;
  }

  followPlayer(playerX: number): void {
    if (playerX >= PLAYER_IN_SECOND_PAGE_X) {
      this.requestedUnitsPerUpdate = Follow.Run;
    } else if (this.requestedUnitsPerUpdate === Follow.Still) {
      this.requestedUnitsPerUpdate = playerX >= WALK_STARTS_AT_X ? Follow.Walk : Follow.Still;
    } else if (this.requestedUnitsPerUpdate === Follow.Walk) {
      if (playerX >= RUN_STARTS_AT_X) {
        this.requestedUnitsPerUpdate = Follow.Run;
      } else if (playerX < WALK_STOPS_BELOW_X) {
        this.requestedUnitsPerUpdate = Follow.Still;
      }
    } else if (playerX < RUN_STOPS_BELOW_X) {
      this.requestedUnitsPerUpdate = Follow.Walk;
    }

    // The original compares the desired step to the last applied step.
    // A steady one- or two-pixel request therefore alternates a full column and rest.
    if (this.requestedUnitsPerUpdate !== this.stepUnits) {
      this.stepUnits = this.requestedUnitsPerUpdate > this.stepUnits ? COLUMN_UNITS : 0;
    }
  }

  advance(gate: ScrollGate): number {
    const distance = gate === 'scrolling' ? this.stepUnits : 0;

    if (distance === 0) {
      return distance;
    }

    const nextPhase = this.phaseUnits - distance;
    const crossedColumn = nextPhase < 0;

    this.phaseUnits = crossedColumn ? nextPhase + COLUMN_UNITS : nextPhase;

    if (crossedColumn) {
      this.worldColumn++;
    }

    return distance;
  }

  /**
   * Every visited scenery command consumes four shared draws, even a wait or a full painter bank.
   * The original turned them into a sub-column shake offset; that offset reached no displayed
   * pixel (the street crops on whole columns, the shake is a row displacement), so only the draws
   * remain, to keep the shared random sequence of combat in order.
   */
  consumeHitOffsetDraws(draw: RandomInteger): void {
    for (let slot = HIT_OFFSET_DRAWS; slot > 0; slot--) {
      draw(HIT_OFFSET_DRAW_RANGE);
    }
  }
}

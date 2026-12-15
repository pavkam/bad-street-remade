import { Screen } from '../rendering/screen.js';
import type { ScrollGate } from '../streets/definition.js';
import type { RandomInteger } from '../random.js';

const COLUMN_PIXELS = Screen.tileSize;
/** The street is drawn one screen's width of columns ahead of the camera. */
const PREFILL_COLUMNS = Screen.tileColumns;
const LANDMARK_PERIOD_COLUMNS = 256;
const START_FOLLOWING_X = 190;
const STOP_FOLLOWING_X = 188;
const START_FAST_FOLLOW_X = 205;
const STOP_FAST_FOLLOW_X = 203;
const WRAPPED_PLAYER_X = 256;
const HIT_OFFSET_DRAWS = 4;
const HIT_OFFSET_DRAW_RANGE = 100;

/** World columns include the 40-column entry prefill. Steps and phases are measured in displayed pixels. */
export class StreetCamera {
  worldColumn = 0;
  stepPixels: 0 | 1 | 2 | 3 | 4 | 8 = 0;
  phasePixels = 0;
  requestedPixelsPerUpdate: 0 | 1 | 2 = 0;

  /** Passive scenery crops on whole columns. Partial steps still move the actors and their clipping phase. */
  get viewportLeftPixels(): number {
    return (this.worldColumn - PREFILL_COLUMNS) * COLUMN_PIXELS;
  }

  /** A new session starts at the left edge with no following request. */
  resetForNewSession(): void {
    this.resetViewport(0);
    this.requestedPixelsPerUpdate = 0;
  }

  resetViewport(phasePixels = COLUMN_PIXELS - 1): void {
    this.worldColumn = 0;
    this.stepPixels = 0;
    this.phasePixels = phasePixels;
  }

  beginPrefill(entryColumn: number): number {
    this.worldColumn = entryColumn;
    this.stepPixels = COLUMN_PIXELS;

    return entryColumn + PREFILL_COLUMNS;
  }

  /** Waits and wave repeats compare strictly against the low column, including on a saved entry. */
  hasPassedColumn(landmark: number): boolean {
    return this.worldColumn % LANDMARK_PERIOD_COLUMNS > landmark;
  }

  followPlayer(sceneX: number): void {
    if (sceneX >= WRAPPED_PLAYER_X) {
      this.requestedPixelsPerUpdate = 2;
    } else if (this.requestedPixelsPerUpdate === 0) {
      this.requestedPixelsPerUpdate = sceneX >= START_FOLLOWING_X ? 1 : 0;
    } else if (this.requestedPixelsPerUpdate === 1) {
      if (sceneX >= START_FAST_FOLLOW_X) {
        this.requestedPixelsPerUpdate = 2;
      } else if (sceneX < STOP_FOLLOWING_X) {
        this.requestedPixelsPerUpdate = 0;
      }
    } else if (sceneX < STOP_FAST_FOLLOW_X) {
      this.requestedPixelsPerUpdate = 1;
    }

    // The original compares the desired step to the last applied step.
    // A steady one- or two-pixel request therefore alternates a full column and rest.
    if (this.requestedPixelsPerUpdate !== this.stepPixels) {
      this.stepPixels = this.requestedPixelsPerUpdate > this.stepPixels ? COLUMN_PIXELS : 0;
    }
  }

  advance(gate: ScrollGate): number {
    const distancePixels = gate === 'scrolling' ? this.stepPixels : 0;

    if (distancePixels === 0) {
      return distancePixels;
    }

    const nextPhase = this.phasePixels - distancePixels;
    const crossedColumn = nextPhase < 0;

    this.phasePixels = crossedColumn ? nextPhase + COLUMN_PIXELS : nextPhase;

    if (crossedColumn) {
      this.worldColumn++;
    }

    return distancePixels;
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

import { requiredAt } from '../encoding.js';
import type { LevelScrollGate } from '../levels/level.js';
import type { RandomInteger } from '../random.js';

const COLUMN_PIXELS = 8;
const PREFILL_COLUMNS = 40;
const LANDMARK_PERIOD_COLUMNS = 256;
const START_FOLLOWING_X = 190;
const STOP_FOLLOWING_X = 188;
const START_FAST_FOLLOW_X = 205;
const STOP_FAST_FOLLOW_X = 203;
const WRAPPED_PLAYER_X = 256;

interface CameraMovement {
  readonly distancePixels: number;
  readonly crossedColumn: boolean;
  readonly shiftTileGrid: boolean;
}

/** World columns include the 40-column entry prefill. Steps and phases are measured in displayed pixels. */
export class StreetCamera {
  worldColumn = 0;
  stepPixels: 0 | 1 | 2 | 3 | 4 | 8 = 0;
  phasePixels = 0;
  requestedPixelsPerUpdate: 0 | 1 | 2 = 0;
  private gridShiftedBeforeBoundary = false;
  // Initial response samples 2, 5, 6, 1 select offsets modulo four.
  private readonly hitOffsets = [2, 1, 2, 1];

  /** Passive scenery crops on whole columns. Partial steps still move the actors and their clipping phase. */
  get viewportLeftPixels(): number {
    return (this.worldColumn - PREFILL_COLUMNS) * COLUMN_PIXELS;
  }

  resetViewport(phasePixels = COLUMN_PIXELS - 1): void {
    this.worldColumn = 0;
    this.stepPixels = 0;
    this.phasePixels = phasePixels;
    this.gridShiftedBeforeBoundary = false;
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

  advance(gate: LevelScrollGate): CameraMovement {
    const distancePixels = gate === 'scrolling' ? this.stepPixels : 0;

    if (distancePixels === 0) {
      return { distancePixels, crossedColumn: false, shiftTileGrid: false };
    }

    const nextPhase = this.phasePixels - distancePixels;
    const crossedColumn = nextPhase < 0;

    this.phasePixels = crossedColumn ? nextPhase + COLUMN_PIXELS : nextPhase;

    // Of the original partial steps, only a single pixel reaching phase zero
    // shifts the logical grid before the next column enters. The displayed
    // crop and the new right edge still wait for the boundary.
    const earlyShift = distancePixels === 1 && this.phasePixels === 0;
    const shiftTileGrid = !this.gridShiftedBeforeBoundary && (crossedColumn || earlyShift);

    if (crossedColumn) {
      this.worldColumn++;
      this.gridShiftedBeforeBoundary = false;
    } else if (earlyShift) {
      this.gridShiftedBeforeBoundary = true;
    }

    return { distancePixels, crossedColumn, shiftTileGrid };
  }

  /** Every visited scenery command consumes four shared draws, even a wait or a full painter bank. */
  sampleHitOffsets(draw: RandomInteger): void {
    for (let slot = this.hitOffsets.length - 1; slot >= 0; slot--) {
      this.hitOffsets[slot] = draw(100) % 4;
    }
  }

  hitOffsetPixels(response: number): number {
    return requiredAt(this.hitOffsets, response % this.hitOffsets.length);
  }

  phaseDuringHit(offsetPixels: number): number {
    const combined = this.phasePixels + offsetPixels;

    // The original backs up one pixel from the unshaken phase on overshoot.
    return combined < COLUMN_PIXELS ? combined : this.phasePixels - 1;
  }
}

import { ArtworkVariant } from '../../data/artwork-rules.js';
import { FRAME_CELL_OFFSETS } from '../../data/entity-rules.js';
import { BYTE_MASK, isNegativeByte, requiredAt, toByte } from '../encoding.js';

import type { GameComponents } from '../components.js';

/** The artwork pool's tile cells, as the renderer's owner records number them. */
const ARTWORK_CELL_COUNT = 26;
/** Cells 0 and 1 are the two lead sprites of the street band; cells 10 to 25 the large sprites. */
const LEAD_CELL = 0;
const SECOND_LEAD_CELL = 1;
const LARGE_SPRITE_FIRST_CELL = 10;
const LARGE_SPRITE_CELL_COUNT = 16;
/** Large sprites are drawn in four regions of four cells each. */
const CELLS_PER_REGION_SHIFT = 2;
const CELLS_PER_REGION_MASK = 3;
const REGION_COUNT = 4;
/** One band of the street is as tall as a height lane. */
const BAND_HEIGHT = 42;
/** An actor's x position is a byte plus a page bit: bit 8 says it lies beyond the first 256. */
const PAGE_SHIFT = 8;
/** Neighbouring artwork columns are drawn this many pixels apart. */
const COLUMN_WIDTH = 24;
/** Where the second lead sprite's band starts when no actor owns that cell. */
const DEFAULT_SECOND_BAND_X = 180;
/** The scene's flag bits sit above the three-bit phase. */
const PHASE_FLAGS_MASK = 0xf8;
/** Palette entries the scene starts each update with (background, then the two foregrounds). */
const SCENE_BACKGROUND_COLOR = 6;
const SCENE_FOREGROUND_A_COLOR = 1;
const SCENE_FOREGROUND_B_COLOR = 0;

/**
 * Region masks hold one bit per drawn column slot of the street band. A sprite that crosses the
 * edge of its 256-wide page sets the bits of the slots it spills into. These are the original's
 * three shapes: one slot, three neighbouring slots and two neighbouring slots, starting at `first`.
 */
const slot = (first: number): number => 1 << first;
const threeSlots = (first: number): number => 7 << first;
const twoSlots = (first: number): number => 3 << first;

/** Whether a renderer owner byte names an actor (an unowned cell has its sign bit set). */
function isOwned(owner: number): boolean {
  return !isNegativeByte(owner);
}

/** RenderGeometry owns this subsystem's values and operations. */
export class RenderGeometry {
  constructor(readonly game: GameComponents) {}
  /** 2BA8: owner grids, entity positions and visibility bits retain their original aliases. */
  deriveEntityAndBackgroundRenderGeometry(): void {
    const { renderer, entities } = this.game;
    const changed = entities.framesPending !== 0;

    if (changed) {
      this.game.motion.snapshotEntityGeometryAndFacing();
    }

    this.game.motion.advanceEntityHorizontalMotionAndFacing();
    let borderFallback = 0;

    if (changed) {
      for (let cell = ARTWORK_CELL_COUNT - 1; cell >= 0; cell--) {
        const record = requiredAt(renderer.ownerCells, cell);

        record.savedOffset = toByte(record.offset);
        const owner = record.owner;

        record.savedOwner = toByte(owner);

        if (isOwned(owner)) {
          record.tile = toByte(
            requiredAt(entities.items, owner).workspaceCell + requiredAt(FRAME_CELL_OFFSETS, cell),
          );
        }
      }

      entities.framesPending = 0;
      borderFallback = 0;
    }

    const firstOwner = requiredAt(renderer.ownerCells, LEAD_CELL).savedOwner;

    if (isOwned(firstOwner) && requiredAt(entities.items, firstOwner).actionLockTicks === 0) {
      renderer.firstBandY = toByte(
        requiredAt(entities.items, firstOwner).heightSnapshot - BAND_HEIGHT,
      );
      renderer.firstBandX = toByte(requiredAt(entities.items, firstOwner).x);
      borderFallback = requiredAt(entities.items, firstOwner).x >>> PAGE_SHIFT === 0 ? 0 : slot(0);
    } else {
      renderer.firstBandX = toByte(borderFallback);
    }

    renderer.derivedMasks[0] = toByte(borderFallback);
    const secondOwner = requiredAt(renderer.ownerCells, SECOND_LEAD_CELL).savedOwner;
    let finishSecond = false;

    if (isNegativeByte(secondOwner)) {
      renderer.bandX = DEFAULT_SECOND_BAND_X;
      const mask = borderFallback | threeSlots(1);

      if (mask !== 0) {
        renderer.derivedMasks[0] = toByte(mask);
        finishSecond = true;
      }
    }

    if (!finishSecond) {
      renderer.baseHeight = toByte(requiredAt(entities.items, secondOwner).heightSnapshot);
      const x = toByte(requiredAt(entities.items, secondOwner).x);

      renderer.bandX = x;
      let nextMask = 0;

      if (requiredAt(entities.items, secondOwner).x >>> PAGE_SHIFT !== 0) {
        nextMask = borderFallback | threeSlots(1);
      }

      if (nextMask !== 0) {
        renderer.derivedMasks[0] = toByte(nextMask);
      } else {
        let firstEdge = x + COLUMN_WIDTH;

        if (firstEdge > BYTE_MASK) {
          nextMask = borderFallback | twoSlots(2);

          if (nextMask === 0) {
            firstEdge = 0;
          }
        }

        if (nextMask !== 0) {
          renderer.derivedMasks[0] = toByte(nextMask);
        } else if (firstEdge + COLUMN_WIDTH > BYTE_MASK) {
          renderer.derivedMasks[0] = toByte(borderFallback | slot(3));
        }
      }
    }

    for (let region = 1; region < REGION_COUNT; region++) {
      renderer.derivedMasks[region] = toByte(requiredAt(renderer.derivedMasks, 0));
    }

    for (let cell = LARGE_SPRITE_CELL_COUNT - 1; cell >= 0; cell--) {
      const record = requiredAt(renderer.ownerCells, LARGE_SPRITE_FIRST_CELL + cell);
      const owner = record.savedOwner;

      if (
        !isOwned(owner) ||
        (requiredAt(entities.items, owner).assetVariant === ArtworkVariant.UpperBand &&
          requiredAt(entities.items, owner).actionLockTicks !== 0)
      ) {
        renderer.derivedX[cell] = 0;
        continue;
      }

      const x = toByte(requiredAt(entities.items, owner).x) + record.savedOffset;

      renderer.derivedX[cell] = toByte(x);
      const high = (requiredAt(entities.items, owner).x >>> PAGE_SHIFT) ^ (x > BYTE_MASK ? 1 : 0);

      if (high !== 0) {
        const region = cell >>> CELLS_PER_REGION_SHIFT;
        const mask = slot(4 + (cell & CELLS_PER_REGION_MASK));

        renderer.derivedMasks[region] = toByte(requiredAt(renderer.derivedMasks, region) | mask);
      }
    }

    this.game.motion.updateProjectedEntityPositions();
  }

  prepareSceneRendererFlagsAndDerivedPositions(): void {
    const { renderer } = this.game;
    const response = renderer.rendererResponseCount;
    const phase =
      !isNegativeByte(response) && renderer.rendererCombinedPhase !== 0
        ? renderer.rendererCombinedPhase
        : this.game.camera.phasePixels;

    renderer.savedPhase = toByte((renderer.rendererPhaseAndFlags & PHASE_FLAGS_MASK) | phase);
    renderer.paletteBackground = SCENE_BACKGROUND_COLOR;
    renderer.paletteForegroundA = SCENE_FOREGROUND_A_COLOR;
    renderer.paletteForegroundB = SCENE_FOREGROUND_B_COLOR;
    this.deriveEntityAndBackgroundRenderGeometry();
  }

  restoreSceneRendererConfiguration(): void {
    const { renderer } = this.game;

    renderer.rendererPhaseAndFlags = toByte(renderer.savedPhase);
    renderer.paletteBackground = toByte(renderer.backgroundColor);
    renderer.paletteForegroundA = toByte(renderer.foregroundColorA);
    renderer.paletteForegroundB = toByte(renderer.foregroundColorB);
    const pending = renderer.configurationCountdown;

    if (pending !== 0) {
      renderer.configurationCountdown = toByte(pending - 1);
    }
  }
}

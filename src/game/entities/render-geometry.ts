import { FRAME_BORDER_MASKS, FRAME_CELL_OFFSETS } from '../../data/entity-rules.js';
import { BYTE_HIGH_BIT, requiredAt } from '../encoding.js';

import type { GameComponents } from '../components.js';

/** RenderGeometry owns this subsystem's values and operations. */
export class RenderGeometry {
  constructor(readonly game: GameComponents) {}
  /** 2BA8: owner grids, entity positions and visibility bits retain their original aliases. */
  deriveEntityAndBackgroundRenderGeometry(): void {
    const changed = this.game.entities.framesPending !== 0;

    if (changed) {
      this.game.motion.snapshotEntityGeometryAndFacing();
    }

    this.game.motion.advanceEntityHorizontalMotionAndFacing();
    let borderFallback = 0;

    if (changed) {
      for (let cell = 25; cell >= 0; cell--) {
        requiredAt(this.game.renderer.ownerCells, cell).savedOffset =
          requiredAt(this.game.renderer.ownerCells, cell).offset & 255;
        const owner = requiredAt(this.game.renderer.ownerCells, cell).owner;

        requiredAt(this.game.renderer.ownerCells, cell).savedOwner = owner & 255;

        if (!(owner & BYTE_HIGH_BIT)) {
          requiredAt(this.game.renderer.ownerCells, cell).tile =
            (requiredAt(this.game.entities.items, owner).workspaceCell +
              requiredAt(FRAME_CELL_OFFSETS, cell)) &
            255;
        }
      }

      this.game.entities.framesPending = 0;
      borderFallback = 0;
    }

    const firstOwner = requiredAt(this.game.renderer.ownerCells, 0).savedOwner;

    if (
      !(firstOwner & BYTE_HIGH_BIT) &&
      requiredAt(this.game.entities.items, firstOwner).actionLockTicks === 0
    ) {
      this.game.renderer.firstBandY =
        (requiredAt(this.game.entities.items, firstOwner).heightSnapshot - 42) & 255;
      this.game.renderer.firstBandX = requiredAt(this.game.entities.items, firstOwner).x & 255;
      borderFallback =
        requiredAt(this.game.entities.items, firstOwner).x >>> 8 === 0
          ? 0
          : requiredAt(FRAME_BORDER_MASKS, 0);
    } else {
      this.game.renderer.firstBandX = borderFallback & 255;
    }

    this.game.renderer.derivedMasks[0] = borderFallback & 255;
    const secondOwner = requiredAt(this.game.renderer.ownerCells, 1).savedOwner;
    let finishSecond = false;

    if (secondOwner & BYTE_HIGH_BIT) {
      this.game.renderer.bandX = 180;
      const mask = borderFallback | requiredAt(FRAME_BORDER_MASKS, 9);

      if (mask !== 0) {
        this.game.renderer.derivedMasks[0] = mask & 255;
        finishSecond = true;
      }
    }

    if (!finishSecond) {
      this.game.renderer.baseHeight =
        requiredAt(this.game.entities.items, secondOwner).heightSnapshot & 255;
      const x = requiredAt(this.game.entities.items, secondOwner).x & 255;

      this.game.renderer.bandX = x & 255;
      let nextMask = 0;

      if (requiredAt(this.game.entities.items, secondOwner).x >>> 8 !== 0) {
        nextMask = borderFallback | requiredAt(FRAME_BORDER_MASKS, 9);
      }

      if (nextMask !== 0) {
        this.game.renderer.derivedMasks[0] = nextMask & 255;
      } else {
        let firstEdge = x + 24;

        if (firstEdge > 255) {
          nextMask = borderFallback | requiredAt(FRAME_BORDER_MASKS, 15);

          if (nextMask === 0) {
            firstEdge = 0;
          }
        }

        if (nextMask !== 0) {
          this.game.renderer.derivedMasks[0] = nextMask & 255;
        } else if (firstEdge + 24 > 255) {
          this.game.renderer.derivedMasks[0] =
            (borderFallback | requiredAt(FRAME_BORDER_MASKS, 3)) & 255;
        }
      }
    }

    for (let region = 1; region < 4; region++) {
      this.game.renderer.derivedMasks[region] =
        requiredAt(this.game.renderer.derivedMasks, 0) & 255;
    }

    for (let cell = 15; cell >= 0; cell--) {
      const owner = requiredAt(this.game.renderer.ownerCells, 10 + cell).savedOwner;

      if (
        owner & BYTE_HIGH_BIT ||
        (requiredAt(this.game.entities.items, owner).assetVariant === 2 &&
          requiredAt(this.game.entities.items, owner).actionLockTicks !== 0)
      ) {
        this.game.renderer.derivedX[cell] = 0;
        continue;
      }

      const x =
        (requiredAt(this.game.entities.items, owner).x & 255) +
        requiredAt(this.game.renderer.ownerCells, 10 + cell).savedOffset;

      this.game.renderer.derivedX[cell] = x & 255;
      const high = (requiredAt(this.game.entities.items, owner).x >>> 8) ^ (x > 255 ? 1 : 0);

      if (high !== 0) {
        const region = cell >>> 2;
        const mask = requiredAt(FRAME_BORDER_MASKS, (cell & 3) + 4);

        this.game.renderer.derivedMasks[region] =
          (requiredAt(this.game.renderer.derivedMasks, region) | mask) & 255;
      }
    }

    this.game.motion.updateProjectedEntityPositions();
  }

  prepareSceneRendererFlagsAndDerivedPositions(): void {
    this.game.renderer.savedMode =
      (this.game.renderer.sceneMode |
        (this.game.background.backgroundProcessingMode !== 0 ? 2 : 4)) &
      255;
    const response = this.game.renderer.rendererResponseCount;
    const phase =
      !(response & BYTE_HIGH_BIT) && this.game.renderer.rendererCombinedPhase !== 0
        ? this.game.renderer.rendererCombinedPhase
        : this.game.background.cameraTilePhase;

    this.game.renderer.savedPhase =
      ((this.game.renderer.rendererPhaseAndFlags & 248) | phase) & 255;
    this.game.background.savedScrollParameter = 0;
    this.game.renderer.renderParameter = 0;
    this.game.renderer.paletteBackground = 6;
    this.game.renderer.paletteForegroundA = 1;
    this.game.renderer.paletteForegroundB = 0;
    this.deriveEntityAndBackgroundRenderGeometry();
  }

  restoreSceneRendererConfiguration(): void {
    this.game.renderer.rendererPhaseAndFlags = this.game.renderer.savedPhase & 255;
    this.game.renderer.rendererModeFlags = this.game.renderer.savedMode & 255;
    this.game.renderer.paletteBackground = this.game.renderer.backgroundColor & 255;
    this.game.renderer.paletteForegroundA = this.game.renderer.foregroundColorA & 255;
    this.game.renderer.paletteForegroundB = this.game.renderer.foregroundColorB & 255;
    const pending = this.game.renderer.configurationCountdown;

    if (pending !== 0) {
      this.game.renderer.configurationCountdown = (pending - 1) & 255;
    }
  }
}

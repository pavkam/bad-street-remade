import { FRAME_CELL_OFFSETS } from '../../data/entity-rules.js';
import { isNegativeByte, requiredAt, toByte } from '../encoding.js';

import type { GameComponents } from '../components.js';

/** The artwork pool's tile cells, as the renderer's owner records number them. */
const ARTWORK_CELL_COUNT = 26;
/** Cell 0 is the lead sprite of the street band: its owner places the prop's anchor. */
const LEAD_CELL = 0;
/** One band of the street is as tall as a height lane. */
const BAND_HEIGHT = 42;
/** An actor's x position is a byte plus a page bit: bit 8 says it lies beyond the first 256. */
const PAGE_SHIFT = 8;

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

    if (changed) {
      for (let cell = ARTWORK_CELL_COUNT - 1; cell >= 0; cell--) {
        const record = requiredAt(renderer.ownerCells, cell);
        const owner = record.owner;

        record.savedOwner = toByte(owner);

        if (isOwned(owner)) {
          record.tile = toByte(
            requiredAt(entities.items, owner).workspaceCell + requiredAt(FRAME_CELL_OFFSETS, cell),
          );
        }
      }

      entities.framesPending = 0;
    }

    const firstOwner = requiredAt(renderer.ownerCells, LEAD_CELL).savedOwner;

    if (isOwned(firstOwner) && requiredAt(entities.items, firstOwner).actionLockTicks === 0) {
      renderer.firstBandY = toByte(
        requiredAt(entities.items, firstOwner).heightSnapshot - BAND_HEIGHT,
      );
      renderer.firstBandX = toByte(requiredAt(entities.items, firstOwner).x);
      renderer.firstBandPastPage = requiredAt(entities.items, firstOwner).x >>> PAGE_SHIFT !== 0;
    } else {
      renderer.firstBandX = 0;
      renderer.firstBandPastPage = false;
    }

    this.game.motion.updateProjectedEntityPositions();
  }
}

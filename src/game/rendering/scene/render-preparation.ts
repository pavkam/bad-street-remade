import { EDGE_MASK_ARTWORK_CELLS } from '../../entities/artwork-rules.js';
import { isNegativeByte, requiredAt, toByte } from '../../encoding.js';

import type { EntityMotion } from '../../entities/motion.js';
import type { EntityPool } from '../../entities/pool.js';
import type { SceneRenderer } from './renderer.js';

/** What render preparation reads of the game: the motion code that moves and snapshots the entities. */
export interface RenderPreparationContext {
  readonly entities: EntityPool;
  readonly renderer: SceneRenderer;
  readonly motion: Pick<
    EntityMotion,
    | 'updateProjectedEntityPositions'
    | 'snapshotEntityGeometryAndFacing'
    | 'advanceEntityHorizontalMotionAndFacing'
  >;
}

/**
 * The tile each artwork cell of the pool shows in the edge mask, indexed by cell (the tiles run
 * down the columns of the sprite area, not along its rows).
 */
const FRAME_CELL_OFFSETS = [
  0, 1, 4, 7, 2, 5, 8, 3, 6, 9, 10, 14, 18, 22, 11, 15, 19, 23, 12, 16, 20, 24, 13, 17, 21, 25,
] as const;
/** The first owner record (artwork cell 0) is the street band's lead sprite: its owner places the prop's anchor. */
const LEAD_SLOT = 0;
/** One band of the street is as tall as a height lane. */
const BAND_HEIGHT = 42;
/** An actor's x position is a byte plus a page bit: bit 8 says it lies beyond the first 256. */
const PAGE_SHIFT = 8;

/** Whether a renderer owner byte names an actor (an unowned cell has its sign bit set). */
function isOwned(owner: number): boolean {
  return !isNegativeByte(owner);
}

/** Brings the entities' positions, owner records and the prop's anchor up to date before drawing. */
export class RenderPreparation {
  constructor(private readonly game: RenderPreparationContext) {}
  /** Owner grids, entity positions and visibility bits retain their original aliases. */
  prepareEntitiesForRendering(): void {
    const { renderer, entities } = this.game;
    const changed = entities.framesPending !== 0;

    if (changed) {
      this.game.motion.snapshotEntityGeometryAndFacing();
    }

    this.game.motion.advanceEntityHorizontalMotionAndFacing();

    if (changed) {
      for (const [slot, record] of renderer.ownerCells.entries()) {
        const owner = record.owner;

        record.savedOwner = toByte(owner);

        if (isOwned(owner)) {
          record.tile = toByte(
            requiredAt(FRAME_CELL_OFFSETS, requiredAt(EDGE_MASK_ARTWORK_CELLS, slot)),
          );
        }
      }

      entities.framesPending = 0;
    }

    const firstOwner = requiredAt(renderer.ownerCells, LEAD_SLOT).savedOwner;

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

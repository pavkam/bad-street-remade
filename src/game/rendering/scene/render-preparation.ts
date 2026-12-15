import { EDGE_MASK_ARTWORK_CELLS, NO_OWNER } from '../../entities/artwork-rules.js';
import { artworkCellTile } from './edge-mask.js';
import { requiredAt, toByte } from '../../encoding.js';
import { LANE_BAND_HEIGHT } from '../../entities/pool.js';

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

/** The first owner record (artwork cell 0) is the street band's lead sprite: its owner places the prop's anchor. */
const LEAD_SLOT = 0;
/** An actor's x position is a byte plus a page: from 256 on it lies beyond the first page. */
const PAGE_UNITS = 256;

/** Whether an owner record names an actor: it holds an entity slot, or NO_OWNER for a cell nobody owns. */
function isOwned(owner: number): boolean {
  return owner !== NO_OWNER;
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

        record.savedOwner = owner;

        if (isOwned(owner)) {
          record.tile = artworkCellTile(requiredAt(EDGE_MASK_ARTWORK_CELLS, slot));
        }
      }

      entities.framesPending = 0;
    }

    const firstOwner = requiredAt(renderer.ownerCells, LEAD_SLOT).savedOwner;

    if (isOwned(firstOwner) && requiredAt(entities.items, firstOwner).actionLockTicks === 0) {
      // The anchor lies one band above the owner's row (a byte, as the geometry pin records it).
      renderer.firstBandY = toByte(
        requiredAt(entities.items, firstOwner).heightSnapshot - LANE_BAND_HEIGHT,
      );
      renderer.firstBandX = toByte(requiredAt(entities.items, firstOwner).x);
      renderer.firstBandPastPage = requiredAt(entities.items, firstOwner).x >= PAGE_UNITS;
    } else {
      renderer.firstBandX = 0;
      renderer.firstBandPastPage = false;
    }

    this.game.motion.updateProjectedEntityPositions();
  }
}

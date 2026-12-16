import { requiredAt, toByte } from '../../encoding.js';
import { PROP_ANCHOR_ABOVE_OWNER } from '../../world/playfield.js';
import { PAGE_UNITS } from './view.js';

import type { EntityMotion } from '../../entities/motion.js';
import type { EntityPool } from '../../entities/pool.js';
import type { StreetRoom } from '../../entities/street-room.js';
import type { SceneRenderer } from './renderer.js';

/** What render preparation reads of the game: the motion code that moves and snapshots the entities. */
export interface RenderPreparationContext {
  readonly entities: EntityPool;
  /** The street's room: the edge mask asks it who fills each spot. */
  readonly room: Pick<StreetRoom, 'holderOf'>;
  readonly renderer: SceneRenderer;
  readonly motion: Pick<
    EntityMotion,
    | 'updateProjectedEntityPositions'
    | 'snapshotEntityGeometryAndFacing'
    | 'advanceEntityHorizontalMotionAndFacing'
  >;
}

/** Brings the entities' positions, owner records and the prop's anchor up to date before drawing. */
export class RenderPreparation {
  constructor(private readonly game: RenderPreparationContext) {}
  /** Owner grids, entity positions and visibility bits retain their original aliases. */
  prepareEntitiesForRendering(): void {
    const { renderer, entities } = this.game;
    const changed = entities.actorsMovedSincePicture;

    if (changed) {
      this.game.motion.snapshotEntityGeometryAndFacing();
    }

    this.game.motion.advanceEntityHorizontalMotionAndFacing();

    if (changed) {
      renderer.edgeMask.prepare((spot) => this.game.room.holderOf(spot)?.slot);
      entities.actorsMovedSincePicture = false;
    }

    const firstOwner = renderer.edgeMask.propHolder;

    if (firstOwner !== undefined && requiredAt(entities.items, firstOwner).actionLockTicks === 0) {
      // The anchor lies one band above the owner's row (a byte, as the geometry pin records it).
      renderer.firstBandY = toByte(
        requiredAt(entities.items, firstOwner).seen.height - PROP_ANCHOR_ABOVE_OWNER,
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

import { ENTITY_CAPACITY } from './entity-slots.js';

import type { EntityPool } from './pool.js';

/** Shows each entity the pose its actor selected. */
export class EntityFrames {
  constructor(private readonly entities: EntityPool) {}

  /** Show the selected pose; the browser renders its bitmap's pixels directly. */
  updateEntitySpriteFrames(): void {
    for (const { entity } of this.entities.inUse()) {
      if (entity.poseChanged) {
        entity.shownPose = entity.selectedPose;
      }
    }
  }

  settlePoseChanges(): void {
    for (let entity = ENTITY_CAPACITY - 1; entity >= 0; entity--) {
      if (this.entities.slot(entity).poseChanged) {
        this.entities.slot(entity).poseChanged = false;
      }
    }
  }
}

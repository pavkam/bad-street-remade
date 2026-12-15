import { ENTITY_CAPACITY, isUnusedEntityRole } from './entity-slots.js';
import { FramePhase } from './motion-rules.js';

import type { EntityPool } from './pool.js';

/** Shows each entity the pose its actor selected. */
export class EntityFrames {
  constructor(private readonly entities: EntityPool) {}

  /** Show the selected pose; the browser renders its bitmap's pixels directly. */
  updateEntitySpriteFrames(): void {
    for (const actor of this.entities.items) {
      if (isUnusedEntityRole(actor.role) || actor.framePhase !== FramePhase.Pending) {
        continue;
      }

      actor.shownPose = actor.selectedPose;
    }
  }

  settlePendingFramePhases(): void {
    for (let entity = ENTITY_CAPACITY - 1; entity >= 0; entity--) {
      if (this.entities.slot(entity).framePhase === FramePhase.Pending) {
        this.entities.slot(entity).framePhase = FramePhase.Resolved;
      }
    }
  }
}

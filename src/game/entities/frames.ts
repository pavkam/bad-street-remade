import { selectedImage } from '../actors/pose-selector.js';
import { type Pose, spritePoses } from '../actors/sheets.js';
import { ENTITY_CAPACITY, isUnusedEntityRole } from './entity-slots.js';
import { FramePhase, FrameState } from './motion-rules.js';
import { requiredAt } from '../encoding.js';

import type { EntityRoleDefinition } from '../actors/families.js';
import type { EntityPool } from './pool.js';

/** The pose a frame number names, or none while the frame is uninitialized. */
function poseOfFrame(frame: number): Pose | undefined {
  return frame === FrameState.Uninitialized ? undefined : requiredAt(spritePoses, frame);
}

/** Resolves each entity's frame selector to the picture it draws. */
export class EntityFrames {
  constructor(
    private readonly entities: EntityPool,
    private readonly roles: readonly EntityRoleDefinition[],
  ) {}

  /** Select an animation image; the browser renders sprite pixels directly. */
  updateEntitySpriteFrames(): void {
    for (const actor of this.entities.items) {
      if (isUnusedEntityRole(actor.role) || actor.framePhase !== FramePhase.Pending) {
        continue;
      }

      actor.renderedFrame = selectedImage(
        actor.frameSelector,
        requiredAt(this.roles, actor.role).firstFrame,
      );
      actor.shownPose = poseOfFrame(actor.renderedFrame);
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

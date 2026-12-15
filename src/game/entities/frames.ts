import { ABSOLUTE_SELECTOR_OFFSET, FIRST_ABSOLUTE_SELECTOR } from '../actors/sheets.js';
import { ENTITY_CAPACITY, isUnusedEntityRole } from './entity-slots.js';
import { FramePhase } from './motion-rules.js';
import { requiredAt } from '../encoding.js';

import type { EntityRoleDefinition } from '../actors/families.js';
import type { EntityPool } from './pool.js';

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

      actor.renderedFrame =
        actor.frameSelector < FIRST_ABSOLUTE_SELECTOR
          ? requiredAt(this.roles, actor.role).firstFrame + actor.frameSelector
          : actor.frameSelector - ABSOLUTE_SELECTOR_OFFSET;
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

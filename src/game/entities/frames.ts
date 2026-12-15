import { ABSOLUTE_SELECTOR_OFFSET, FIRST_ABSOLUTE_SELECTOR } from '../../data/actor-poses.js';
import { ENTITY_CAPACITY, isUnusedEntityRole } from './entity-slots.js';
import { FramePhase } from './motion-rules.js';
import { requiredAt } from '../encoding.js';

import type { GameComponents } from '../components.js';

/** Resolves each entity's frame selector to the picture it draws. */
export class EntityFrames {
  constructor(readonly game: GameComponents) {}
  /** Select an animation image; the browser renders sprite pixels directly. */
  updateEntitySpriteFrames(): void {
    for (const actor of this.game.entities.items) {
      if (isUnusedEntityRole(actor.role) || actor.framePhase !== FramePhase.Pending) {
        continue;
      }

      actor.renderedFrame =
        actor.frameSelector < FIRST_ABSOLUTE_SELECTOR
          ? requiredAt(this.game.definitions.roles, actor.role).firstFrame + actor.frameSelector
          : actor.frameSelector - ABSOLUTE_SELECTOR_OFFSET;
    }
  }

  settlePendingFramePhases(): void {
    for (let entity = ENTITY_CAPACITY - 1; entity >= 0; entity--) {
      if (this.game.entities.slot(entity).framePhase === FramePhase.Pending) {
        this.game.entities.slot(entity).framePhase = FramePhase.Resolved;
      }
    }
  }
}

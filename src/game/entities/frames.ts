import {
  ABSOLUTE_SELECTOR_OFFSET,
  FIRST_ABSOLUTE_SELECTOR,
  firstSpriteFrames,
} from '../../data/actor-poses.js';
import { ENTITY_CAPACITY, isUnusedEntityRole } from '../game-rules.js';
import { requiredAt } from '../encoding.js';

import type { GameComponents } from '../components.js';

/** EntityFrames owns this subsystem's values and operations. */
export class EntityFrames {
  constructor(readonly game: GameComponents) {}
  /** Select an animation image; the browser renders sprite pixels directly. */
  updateEntitySpriteFrames(): void {
    for (const actor of this.game.entities.items) {
      if (isUnusedEntityRole(actor.role) || actor.framePhase !== 0) {
        continue;
      }

      actor.renderedFrame =
        actor.frameSelector < FIRST_ABSOLUTE_SELECTOR
          ? requiredAt(firstSpriteFrames, actor.role) + actor.frameSelector
          : actor.frameSelector - ABSOLUTE_SELECTOR_OFFSET;
    }
  }

  primeZeroEntityFramePhases(): void {
    for (let entity = ENTITY_CAPACITY - 1; entity >= 0; entity--) {
      if (requiredAt(this.game.entities.items, entity).framePhase === 0) {
        requiredAt(this.game.entities.items, entity).framePhase = 1;
      }
    }
  }
}

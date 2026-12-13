import { firstSpriteFrames } from '../../data/actor-poses.js';
import { ENTITY_CAPACITY, isUnusedEntityRole } from '../game-rules.js';
import { requiredAt } from '../encoding.js';

import type { GameComponents } from '../components.js';

// Selectors below 90 are relative to an entity role. The rest encode an
// absolute image number with the original action-data offset of 44.
const FIRST_ABSOLUTE_SELECTOR = 90;
const ABSOLUTE_FRAME_OFFSET = 44;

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
          : actor.frameSelector - ABSOLUTE_FRAME_OFFSET;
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

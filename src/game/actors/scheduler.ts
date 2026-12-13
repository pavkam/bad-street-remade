import type { GameComponents } from '../components.js';
import { requiredAt } from '../encoding.js';
import { ENTITY_CAPACITY, isUnusedEntityRole } from '../game-rules.js';
import type { ControlSource } from '../input/controls.js';
import type { ActorServices } from './actor.js';

const FAST_MOMENTUM_START_VARIANT = 6;
const FAST_MOMENTUM_DECAY = 3;
const NORMAL_MOMENTUM_DECAY = 2;

export interface ActorActionEnvironment {
  readonly controls: ControlSource;
  redrawLives(): void;
}
/** Only schedules actors; each actor owns its requests, lifecycle, decisions and animation. */
export class ActorScheduler {
  constructor(readonly game: GameComponents) {}
  createEntityActionServices(environment: ActorActionEnvironment): ActorServices {
    return {
      controls: environment.controls,
      releaseAsset: (slot) => this.game.entityAssets.releaseEntityAssetStorage(slot),
      redrawLives: () => environment.redrawLives(),
    };
  }

  advanceEntityActionFrames(services: ActorServices): void {
    for (let slot = ENTITY_CAPACITY - 1; slot >= 0; slot--) {
      if (isUnusedEntityRole(requiredAt(this.game.entities.items, slot).role)) {
        continue;
      }

      this.game.actors.create(slot).advanceAnimation(services);
    }

    const decay =
      this.game.session.active.variant >= FAST_MOMENTUM_START_VARIANT
        ? FAST_MOMENTUM_DECAY
        : NORMAL_MOMENTUM_DECAY;

    this.game.entities.jumpMomentum = Math.max(0, this.game.entities.jumpMomentum - decay);
  }
}

import { advanceAnimation } from './action-cycle.js';
import { GameParameters } from '../parameters.js';
import type { EntityAssets } from '../entities/assets.js';
import type { EntityPool } from '../entities/pool.js';
import type { PlayerSession } from '../session/players.js';
import type { StreetRegistry } from '../streets/registry.js';
import type { ActorRoster } from './registry.js';
import { ENTITY_CAPACITY, isUnusedEntityRole } from '../entities/entity-slots.js';
import type { ControlSource } from '../input/controls.js';
import type { ActorServices } from './actor.js';

interface ActorActionEnvironment {
  readonly controls: ControlSource;
  redrawLives(): void;
}

/** Only schedules actors; each actor owns its requests, lifecycle, decisions and animation. */
/** What the scheduler needs of the game: the actors and their pool and assets, the player and the streets. */
export interface ActorSchedulerContext {
  readonly actors: Pick<ActorRoster, 'create'>;
  readonly entities: Pick<EntityPool, 'slot' | 'jumpMomentum'>;
  readonly entityAssets: Pick<EntityAssets, 'releaseEntityAssetStorage'>;
  readonly session: Pick<PlayerSession, 'active'>;
  readonly streets: Pick<StreetRegistry, 'definition'>;
}

export class ActorScheduler {
  constructor(private readonly game: ActorSchedulerContext) {}
  createEntityActionServices(environment: ActorActionEnvironment): ActorServices {
    return {
      controls: environment.controls,
      releaseAsset: (slot) => this.game.entityAssets.releaseEntityAssetStorage(slot),
      redrawLives: () => environment.redrawLives(),
    };
  }

  advanceEntityActionFrames(services: ActorServices): void {
    for (let slot = ENTITY_CAPACITY - 1; slot >= 0; slot--) {
      if (isUnusedEntityRole(this.game.entities.slot(slot).role)) {
        continue;
      }

      advanceAnimation(this.game.actors.create(slot), services);
    }

    const decay = this.game.streets.definition(this.game.session.active.streetId).fastMomentum
      ? GameParameters.jump.momentumDecay.fast
      : GameParameters.jump.momentumDecay.normal;

    this.game.entities.jumpMomentum = Math.max(0, this.game.entities.jumpMomentum - decay);
  }
}

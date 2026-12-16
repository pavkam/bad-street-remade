import { advanceAnimation } from './action-cycle.js';
import { GameParameters } from '../parameters.js';
import type { EntityAssets } from '../entities/assets.js';
import type { EntityPool } from '../entities/pool.js';
import type { PlayerSession } from '../session/players.js';
import type { StreetRegistry } from '../streets/registry.js';
import type { ActorRoster } from './registry.js';
import type { SharedByKind } from './shared-by-kind.js';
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
  readonly entities: Pick<EntityPool, 'slot' | 'inUse'>;
  readonly sharedByKind: Pick<SharedByKind, 'player'>;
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
    for (const { slot } of this.game.entities.inUse()) {
      advanceAnimation(this.game.actors.create(slot), services);
    }

    const decay = this.game.streets.definition(this.game.session.active.streetId).fastMomentum
      ? GameParameters.jump.momentumDecay.fast
      : GameParameters.jump.momentumDecay.normal;

    const player = this.game.sharedByKind.player;

    player.jumpMomentum = Math.max(0, player.jumpMomentum - decay);
  }
}

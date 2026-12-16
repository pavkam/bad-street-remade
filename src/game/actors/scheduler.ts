import { advanceAnimation } from './action-cycle.js';
import { GameParameters } from '../parameters.js';
import type { ActorSpawner } from '../actors/spawner.js';
import type { Slots } from '../playfield/slots.js';
import type { PlayerSession } from '../players.js';
import type { ActorRoster } from './registry.js';
import { PlayerActor } from './player/player.js';
import type { ActorServices } from './actor.js';

interface ActorActionEnvironment {
  redrawLives(): void;
}

/** Only schedules actors; each actor owns its requests, lifecycle, decisions and animation. */
/** What the scheduler needs of the game: the actors and their pool and assets, and the street being played. */
interface ActorSchedulerContext {
  readonly actors: Pick<ActorRoster, 'of' | 'get'>;
  readonly slots: Pick<Slots, 'inUse'>;
  readonly spawner: Pick<ActorSpawner, 'leaveRoom'>;
  readonly session: Pick<PlayerSession, 'street'>;
}

export class ActorScheduler {
  constructor(private readonly game: ActorSchedulerContext) {}
  createServices(environment: ActorActionEnvironment): ActorServices {
    return {
      leaveRoom: (actor) => this.game.spawner.leaveRoom(actor),
      redrawLives: () => environment.redrawLives(),
    };
  }

  advanceAnimations(services: ActorServices): void {
    for (const slot of this.game.slots.inUse()) {
      advanceAnimation(this.game.actors.of(slot), services);
    }

    const decay = this.game.session.street.fastMomentum
      ? GameParameters.jump.momentumDecay.fast
      : GameParameters.jump.momentumDecay.normal;

    const player = this.game.actors.get(0);

    if (player instanceof PlayerActor && player.state.role !== undefined) {
      player.loseJumpMomentum(decay);
    }
  }
}

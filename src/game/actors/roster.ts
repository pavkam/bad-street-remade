import { advanceAnimation, prepareAction } from './action-cycle.js';
import { GameParameters } from '../parameters.js';
import type { PlayerSession } from '../players.js';
import type { Slot, Slots } from '../playfield/slots.js';
import type { Actor, ActorServices } from './actor.js';
import type { ActorContext } from './context.js';
import type { ActorKind } from './kinds.js';
import { PlayerActor } from './player/player.js';
import type { ActorSpawner } from './spawner.js';

/** What the roster constructs for an actor of one kind. */
export type ActorClass = new (game: ActorContext, state: Slot) => Actor;

/** The actors a game is built from: the class that plays each actor kind, keyed by kind. */
export type ActorClasses = Readonly<Record<ActorKind, ActorClass>>;

/** What the roster reads of the game: the slots and the classes it builds actors from. */
interface ActorRosterContext {
  readonly slots: Pick<Slots, 'items' | 'at' | 'inUse'>;
  readonly actorClasses: ActorClasses;
}

/** Builds the actor for each occupied slot from its kind's class and owns each live instance. */
export class ActorRoster {
  private readonly instances = new Map<number, Actor>();
  private context: ActorContext | undefined;

  constructor(private readonly game: ActorRosterContext) {}

  /**
   * Hands the roster the context its actors are made with, once the game is complete. The cycle is
   * real: an actor reaches the other actors through its context (`actors`), and the context holds the
   * parts that were built with this roster.
   */
  supply(context: ActorContext): void {
    this.context = context;
  }

  get(index: number): Actor | undefined {
    return this.instances.get(index);
  }

  release(index: number): void {
    this.instances.get(index)?.dispose();
    this.instances.delete(index);
  }

  clear(): void {
    for (const actor of this.instances.values()) {
      actor.dispose();
    }

    this.instances.clear();
  }

  /** The actor in a slot, made when the slot has none yet. */
  of(slot: Slot): Actor {
    return this.create(slot.index);
  }

  create(index: number): Actor {
    const current = this.instances.get(index);

    if (current) {
      return current;
    }

    const state = this.game.slots.at(index);
    const ActorClass = state.role === undefined ? undefined : this.game.actorClasses[state.role];

    if (!ActorClass) {
      throw new RangeError(`No actor class is registered for actor kind ${String(state.role)}`);
    }

    if (!this.context) {
      throw new Error('The roster has no actor context yet');
    }

    const actor = new ActorClass(this.context, state);

    this.instances.set(index, actor);

    return actor;
  }

  prepareActions(): void {
    for (const slot of this.game.slots.inUse()) {
      prepareAction(this.of(slot));
    }
  }
}

interface ActorActionEnvironment {
  redrawLives(): void;
}

/** What the scheduler needs of the game: the actors and their pool and assets, and the street being played. */
interface ActorSchedulerContext {
  readonly actors: Pick<ActorRoster, 'of' | 'get'>;
  readonly slots: Pick<Slots, 'inUse'>;
  readonly spawner: Pick<ActorSpawner, 'leaveRoom'>;
  readonly session: Pick<PlayerSession, 'street'>;
}

/** Only schedules actors; each actor owns its requests, lifecycle, decisions and animation. */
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

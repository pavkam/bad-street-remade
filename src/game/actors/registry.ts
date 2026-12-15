import { prepareAction } from './action-cycle.js';
import type { ActorContext } from './context.js';
import type { Entity, EntityPool } from '../entities/pool.js';
import { isUnusedEntityRole } from '../entities/entity-slots.js';
import type { ActorServices, ActorUpdate } from './actor.js';
import type { GameActor } from './game-actor.js';

/** What the roster constructs for an entity of one kind. */
export type ActorClass = new (game: ActorContext, slot: number, state: Entity) => GameActor;

/** The actors a game is built from: the class that plays each entity kind, keyed by kind. */
export type ActorClasses = Readonly<Record<number, ActorClass>>;

/** Builds the actor for each occupied entity slot from its kind's class and owns each live instance. */
/**
 * What the roster reads of the game: the entity pool and the classes it builds actors from, and the
 * context it hands them. The context holds the roster itself, so it is read when an actor is made.
 */
export interface ActorRosterContext {
  readonly entities: Pick<EntityPool, 'items' | 'slot'>;
  readonly actorClasses: ActorClasses;
  readonly actorContext: ActorContext;
}

export class ActorRoster {
  private readonly instances = new Map<number, GameActor>();

  constructor(private readonly game: ActorRosterContext) {}

  get(slot: number): GameActor | undefined {
    return this.instances.get(slot);
  }

  release(slot: number): void {
    this.instances.get(slot)?.dispose();
    this.instances.delete(slot);
  }

  clear(): void {
    for (const actor of this.instances.values()) {
      actor.dispose();
    }

    this.instances.clear();
  }

  create(slot: number): GameActor {
    const current = this.instances.get(slot);

    if (current) {
      return current;
    }

    const state = this.game.entities.slot(slot);
    const ActorClass = this.game.actorClasses[state.role];

    if (!ActorClass) {
      throw new RangeError(`No actor class is registered for entity kind ${String(state.role)}`);
    }

    const actor = new ActorClass(this.game.actorContext, slot, state);

    this.instances.set(slot, actor);

    return actor;
  }

  prepareActions(): void {
    for (let slot = this.game.entities.items.length - 1; slot >= 0; slot--) {
      if (!isUnusedEntityRole(this.game.entities.slot(slot).role)) {
        prepareAction(this.create(slot));
      }
    }
  }

  advanceFrame(slot: number, services: ActorServices): ActorUpdate {
    const actor = this.instances.get(slot);

    if (!actor) {
      throw new Error(`Actor slot ${String(slot)} has not been initialized`);
    }

    return actor.advance(services);
  }
}

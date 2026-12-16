import { prepareAction } from './action-cycle.js';
import type { ActorContext } from './context.js';
import type { EntityKind } from '../entities/kinds.js';
import type { Entity, EntityPool } from '../entities/pool.js';
import type { Actor } from './actor.js';

/** What the roster constructs for an entity of one kind. */
export type ActorClass = new (game: ActorContext, slot: number, state: Entity) => Actor;

/** The actors a game is built from: the class that plays each entity kind, keyed by kind. */
export type ActorClasses = Readonly<Record<EntityKind, ActorClass>>;

/** What the roster reads of the game: the entity pool and the classes it builds actors from. */
export interface ActorRosterContext {
  readonly entities: Pick<EntityPool, 'items' | 'slot' | 'inUse'>;
  readonly actorClasses: ActorClasses;
}

/** Builds the actor for each occupied entity slot from its kind's class and owns each live instance. */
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

  get(slot: number): Actor | undefined {
    return this.instances.get(slot);
  }

  release(slot: number): void {
    this.instances.get(slot)?.dispose();
    this.instances.delete(slot);
  }

  /** A new session starts with no actor; the entity records are a new pool's own starting values. */
  resetForNewSession(): void {
    this.clear();
  }

  clear(): void {
    for (const actor of this.instances.values()) {
      actor.dispose();
    }

    this.instances.clear();
  }

  /** The actor of an entity: the one its slot holds, made when the slot has none yet. */
  of(entity: Entity): Actor {
    return this.create(entity.slot);
  }

  create(slot: number): Actor {
    const current = this.instances.get(slot);

    if (current) {
      return current;
    }

    const state = this.game.entities.slot(slot);
    const ActorClass = state.role === undefined ? undefined : this.game.actorClasses[state.role];

    if (!ActorClass) {
      throw new RangeError(`No actor class is registered for entity kind ${String(state.role)}`);
    }

    if (!this.context) {
      throw new Error('The roster has no actor context yet');
    }

    const actor = new ActorClass(this.context, slot, state);

    this.instances.set(slot, actor);

    return actor;
  }

  prepareActions(): void {
    for (const { slot } of this.game.entities.inUse()) {
      prepareAction(this.create(slot));
    }
  }
}

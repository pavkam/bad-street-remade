import type { GameComponents } from '../components.js';
import { EntityKind } from '../entities/kinds.js';
import type { Entity } from '../entities/pool.js';
import { isUnusedEntityRole } from '../entities/entity-slots.js';
import type { ActorServices, ActorUpdate } from './actor.js';
import type { GameActor } from './game-actor.js';

/** What the roster constructs for an entity of one kind. */
export type ActorClass = new (game: GameComponents, slot: number, state: Entity) => GameActor;
import { MafiosoActor } from './mafioso/actor.js';
import { BasketBallerActor } from './basket-baller/actor.js';
import { MafiosoBladeActor } from './mafioso/blade-actor.js';
import { GrannyActor } from './granny/actor.js';
import { GorillaActor } from './gorilla/actor.js';
import { BulldogActor } from './bulldog/actor.js';
import { KarateGuyActor } from './karate/actor.js';
import { GorillaAttackActor } from './gorilla/attack-actor.js';
import { KarateHandsActor } from './karate/hands-actor.js';
import { BasketballActor } from './basket-baller/ball-actor.js';
import { FattyActor } from './fatty/actor.js';
import { SpeechBubbleActor } from './props/speech-bubble-actor.js';
import { MotorcyclistActor } from './motorcyclist/actor.js';
import { InvisibleScalperActor, ScalperActor } from './scalper/actor.js';
import {
  BombActor,
  FlyingHeartActor,
  GrannyPurseActor,
  InvisibleProjectileActor,
} from './props/thrown-object-actor.js';
import { PlayerActor } from './player/actor.js';

/** The actors a game is built from: the class that plays each entity kind, keyed by kind. */
export type ActorClasses = Readonly<Record<number, ActorClass>>;

/** The built-in actor of every entity kind; the compiler checks that none is missing. */
export const ACTOR_CLASSES: Readonly<Record<EntityKind, ActorClass>> = {
  [EntityKind.Player]: PlayerActor,
  [EntityKind.Mafioso]: MafiosoActor,
  [EntityKind.BasketBaller]: BasketBallerActor,
  [EntityKind.MafiosoBlade]: MafiosoBladeActor,
  [EntityKind.Granny]: GrannyActor,
  [EntityKind.Gorilla]: GorillaActor,
  [EntityKind.Bulldog]: BulldogActor,
  [EntityKind.KarateGuy]: KarateGuyActor,
  [EntityKind.GorillaAttack]: GorillaAttackActor,
  [EntityKind.GrannyPurse]: GrannyPurseActor,
  [EntityKind.KarateHands]: KarateHandsActor,
  [EntityKind.Basketball]: BasketballActor,
  [EntityKind.Fatty]: FattyActor,
  [EntityKind.SpeechBubble]: SpeechBubbleActor,
  [EntityKind.Motorcyclist]: MotorcyclistActor,
  [EntityKind.InvisibleScalper]: InvisibleScalperActor,
  [EntityKind.FlyingHeart]: FlyingHeartActor,
  [EntityKind.InvisibleProjectile]: InvisibleProjectileActor,
  [EntityKind.Scalper]: ScalperActor,
  [EntityKind.Bomb]: BombActor,
};

/** Builds the actor for each occupied entity slot from its kind's class and owns each live instance. */
export class ActorRoster {
  private readonly instances = new Map<number, GameActor>();

  constructor(private readonly game: GameComponents) {}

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

    const actor = new ActorClass(this.game, slot, state);

    this.instances.set(slot, actor);

    return actor;
  }

  prepareActions(): void {
    for (let slot = this.game.entities.items.length - 1; slot >= 0; slot--) {
      if (!isUnusedEntityRole(this.game.entities.slot(slot).role)) {
        this.create(slot).prepareAction();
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

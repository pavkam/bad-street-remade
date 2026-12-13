import type { GameComponents } from '../components.js';
import { requiredAt } from '../encoding.js';
import { isUnusedEntityRole } from '../game-rules.js';
import type { ActorServices, ActorUpdate } from './actor.js';
import type { GameActor } from './game-actor.js';
import { MafiosoActor } from './mafioso.js';
import { BasketBallerActor } from './basket-baller.js';
import { MafiosoBladeActor } from './mafioso-blade.js';
import { GrannyActor } from './granny.js';
import { GorillaActor } from './gorilla.js';
import { BulldogActor } from './bulldog.js';
import { KarateGuyActor } from './karate-guy.js';
import { GorillaAttackActor } from './gorilla-attack.js';
import { GrannyPurseActor } from './granny-purse.js';
import { KarateHandsActor } from './karate-hands.js';
import { BasketballActor } from './basketball.js';
import { FattyActor } from './fatty.js';
import { SpeechBubbleActor } from './speech-bubble.js';
import { MotorcyclistActor } from './motorcyclist.js';
import { InvisibleScalperActor } from './invisible-scalper.js';
import { FlyingHeartActor } from './flying-heart.js';
import { InvisibleProjectileActor } from './invisible-projectile.js';
import { ScalperActor } from './scalper.js';
import { BombActor } from './bomb.js';
import { PlayerActor } from './player.js';

const constructors = [
  PlayerActor,
  MafiosoActor,
  BasketBallerActor,
  MafiosoBladeActor,
  GrannyActor,
  GorillaActor,
  BulldogActor,
  KarateGuyActor,
  GorillaAttackActor,
  GrannyPurseActor,
  KarateHandsActor,
  BasketballActor,
  FattyActor,
  SpeechBubbleActor,
  MotorcyclistActor,
  InvisibleScalperActor,
  FlyingHeartActor,
  InvisibleProjectileActor,
  ScalperActor,
  BombActor,
] as const;

/** Assembles one native class per actor identity and owns each live instance. */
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

    const state = requiredAt(this.game.entities.items, slot);
    const ActorClass = requiredAt(constructors, state.role);
    const actor = new ActorClass(this.game, slot, state);

    this.instances.set(slot, actor);

    return actor;
  }

  prepareActions(): void {
    for (let slot = this.game.entities.items.length - 1; slot >= 0; slot--) {
      if (!isUnusedEntityRole(requiredAt(this.game.entities.items, slot).role)) {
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

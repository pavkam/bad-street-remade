import type { ActorSpawn } from './entry.js';
import type { SoundSystem } from '../audio/index.js';
import type { GameSound } from '../sounds/game-sound.js';
import type { Facing } from './facing.js';
import type { ActorSpawner } from './spawner.js';
import type { ActorKind } from './kinds.js';
import type { Geometry } from './geometry.js';
import type { Slot, Slots } from './slots.js';
import type { RandomInteger } from '../utils.js';
import type { HitResponse } from './hit-response.js';
import type { Button } from '../keyboard/index.js';
import type { Street } from '../streets/street.js';
import type { ActorRoster } from './roster.js';
import type { PurseBonus } from './granny.js';
import type { ActorSheets, RoleDefinition } from './cast.js';
import type { InteractionDefinition, InteractionId } from './interactions.js';

/**
 * What actors of one kind share, one value for all of them, as in the original (which held each
 * once): a second actor starting one changes what the first still reads. Two grannies roll against
 * the one chance; one gorilla's throw keeps every arm in the air swinging; two actors that reappear
 * after a wait share where they come back and the facing they saved (they can be alive together,
 * tests/effect-shared-values.test.mjs). The values keep what the last actor left in them, so a
 * gorilla's flag or a granny's chance outlives the stage that set it.
 */
export interface SharedValues {
  /** Every gorilla and every flying arm: while a gorilla is throwing, every arm in the air keeps swinging. */
  armsKeepSwinging: boolean;
  /** Every granny: the chance in percent that she throws her purse each time she looks; none until one sets it. */
  throwChancePercent: number;
  /** The effect actors that reappear: the facing an actor had when it last saved its action, to notice when it turns. */
  facingSnapshot: Facing;
  /** The effect actors that reappear: where an actor reappears and the steps left before it does. */
  recovery: { x: number; ticksRemaining: number };
}

/** What actors read of the game being played. */
export interface ActorPlay {
  /** The street being played. */
  readonly street: Street;
  /** Adds points to the player's score; whether that earned a life. */
  award(points: number): boolean;
}

/** Where the player's actor reads the buttons held: the keyboard, or the demo's player. */
export interface Controls {
  /** The buttons held for this update. */
  readButtons(): ReadonlySet<Button>;
  /**
   * Whether a person holds them: keys held against each other keep the player's last move, and an attack
   * turned away from the player's facing is mirrored. The demo's buttons are used as they are.
   */
  readonly heldByPlayer: boolean;
}

/**
 * Everything an actor may use of the game, and nothing else: this is the enemy-authoring surface.
 * Game builds one context and hands it to every actor class (`ActorClass`); an actor
 * keeps it as `game`. Each member is the narrowest slice of its subsystem that actors reach.
 */
export interface ActorContext {
  /** The artwork and pose sheet of every actor kind, by kind. */
  readonly roles: Readonly<Record<ActorKind, RoleDefinition>>;
  /** The pose sheet of every kind, and which kind each pose belongs to. */
  readonly sheets: ActorSheets;
  /** Hit reach, by interaction id. */
  readonly interactions: Readonly<Record<InteractionId, InteractionDefinition>>;
  /** The spawn of every thing an actor throws, by its kind (and of the enemies, by their entries). */
  readonly spawns: Readonly<Record<string, ActorSpawn>>;
  /** The five slots. */
  readonly slots: Slots;
  /** The values that actors of one kind share (see SharedValues). */
  readonly shared: SharedValues;
  /** The other actors, by slot. */
  readonly actors: Pick<ActorRoster, 'create' | 'get' | 'of'>;
  /** Spawning, changing an actor's size and taking an actor out of the street's room. */
  readonly spawner: Pick<ActorSpawner, 'spawn' | 'leaveRoom' | 'changeSize'>;
  /** Anchors, frames and finding the actor an interaction reaches. */
  readonly geometry: Pick<
    Geometry,
    'findStruck' | 'measureFarAnchor' | 'measureNearAnchor' | 'updateFloorStanding'
  >;
  /** What plays the actors' sounds (see `Actor.sound`). */
  readonly audio: Pick<SoundSystem<GameSound>, 'playEffect' | 'stopEffect' | 'playing'>;
  /** The grannies' purse counters of the player whose turn it is. */
  readonly purse: Pick<PurseBonus, 'grow' | 'spend' | 'chanceSteps' | 'noteGrowth'>;
  /** What actors read of the game being played, and award for what they score. */
  readonly play: ActorPlay;
  /** The buttons the player's actor reads: the keyboard's, or the demo player's. */
  readonly controls: Controls;
  /** An actor struck this one: whoever shows the opponent follows it. */
  readonly onStruck: (struck: Slot) => void;
  /** The shake of the next frame, which a blow asks for. */
  readonly response: HitResponse;
  /** The game's random source (injectable in tests). */
  readonly randomInteger: RandomInteger;
}

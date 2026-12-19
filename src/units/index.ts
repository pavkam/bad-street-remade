/** What the units know of the game: every interface it hands them. A test hands them its own. */

import type { FighterBlows } from './enemies/index.js';
import type { UnitSpawn } from './entry.js';
import type { Track } from '../audio/index.js';
import type { Facing } from './facing.js';
import type { RandomInteger } from '../utils.js';
import type { PlayerOrders } from './player/index.js';
import type { SpawnBehavior } from './action.js';
import type { SizeRequest } from './unit-size.js';
import type { UnitState } from './state.js';
import type { Unit } from './unit.js';
import type { PurseBonus } from './enemies/granny.js';
import type { Cast } from './cast.js';

/**
 * What units of one kind share, one value for all of them: a second unit starting one changes what the first still reads. Two grannies roll against
 * the one chance; one gorilla's throw keeps every arm in the air swinging. The values keep what the last unit left in them, so a
 * gorilla's flag or a granny's chance outlives the stage that set it.
 */
export interface SharedValues {
  /** Every gorilla and every flying arm: while a gorilla is throwing, every arm in the air keeps swinging. */
  armsKeepSwinging: boolean;
  /** Every granny: the chance in percent that she throws her purse each time she looks; none until one sets it. */
  throwChancePercent: number;
  /** The motorcyclist: the facing he had when he last saved his action, to notice when he turns. */
  facingSnapshot: Facing;
  /** The motorcyclist: where he rides in and the steps left before he does. */
  recovery: { x: number; ticksRemaining: number };
}

/** The numbers of the game that units play by; the game states them (parameters.ts). */
export interface UnitRules {
  readonly player: {
    /** The health a heart fills him up to. */
    readonly maxHealth: number;
    /** What being knocked off his feet costs the player, in health. */
    readonly knockdownStamina: number;
    readonly lieDownMilliseconds: number;
    readonly deathHoldMilliseconds: number;
  };
  readonly blows: FighterBlows;
  /** The player's jump: how his momentum builds, what it changes and how far he drops to kick. */
  readonly jump: {
    readonly momentumStep: number;
    readonly momentumCap: number;
    readonly longJumpMomentum: number;
    readonly kickDrop: number;
  };
}

/** What units read of the game being played. */
export interface UnitPlay {
  /** The street being played: how near an enemy of it comes before he strikes, in world units. */
  readonly street: { readonly enemyReach: number; readonly fastMomentum?: boolean };
  /** Adds points to the player's score; whether that earned a life. */
  award(points: number): boolean;
  /** A strike landed, before the target reacts. */
  onHit(attacker: UnitState, target: UnitState): void;
}

/** Everyone in the street, as a unit sees them. */
export interface UnitsInStreet {
  /** The player's state; it stays, with what he left, when he is gone. */
  readonly player: UnitState;
  /** Everyone in the street, in the order of play: the newest first, the player last. */
  inPlay(): Iterable<Unit>;
  /** The unit a state belongs to; one that has left is still its state's. */
  unitOf(state: UnitState): Unit | undefined;
  /** The unit leaves the street. */
  leave(state: UnitState): void;
}

/**
 * What a spawn did: 'spawned' a unit; 'dropped' the request (its size is one that is dropped when
 * there is no room: the street's script goes on); or must 'retry'
 * (there is no room yet and the size waits for it: the script waits).
 */
export type SpawnResult = 'spawned' | 'dropped' | 'retry';

/** What a unit may ask for while its update runs. */
export interface UnitServices {
  /** The lives the panel shows changed. */
  redrawLives(): void;
}

/** What an update of a unit came to. */
export interface UnitUpdate {
  readonly kind: 'unit';
  /** Whether the unit left the street in it. */
  readonly removed: boolean;
}

/**
 * Everything a unit may use of the game, and nothing else: this is the enemy-authoring surface.
 * Game builds one context and hands it to every unit factory (`UnitFactory`). A unit
 * keeps it as `game`. Each member is the narrowest slice of its subsystem that units reach.
 */
export interface UnitContext {
  /** The behavior, poses and attributes of every registered kind. */
  readonly kinds: Cast['kinds'];
  /** The spawn of every thing a unit throws, by its kind (and of the enemies, by their entries). */
  readonly spawns: Readonly<Record<string, UnitSpawn>>;
  /** The values that units of one kind share (see SharedValues). */
  readonly shared: SharedValues;
  /** Everyone in the street. */
  readonly units: UnitsInStreet;
  /** Spawning, and changing a unit's size. */
  readonly spawner: {
    launch(spawn: UnitSpawn, behavior: SpawnBehavior): Unit | undefined;
    changeSize(state: UnitState, request: SizeRequest | undefined): boolean;
  };
  readonly rules: UnitRules;
  /** What plays the units' sounds (see `Unit.sound`). */
  readonly audio: {
    play(effect: Track, priority: number, reason: string): void;
    stop(effect: Track): void;
  };
  /** The grannies' purse counters of the player whose turn it is. */
  readonly purse: Pick<PurseBonus, 'grow' | 'spend' | 'chanceSteps' | 'noteGrowth'>;
  /** What units read of the game being played, and award for what they score. */
  readonly play: UnitPlay;
  /** Who tells the player what to do. */
  readonly orders: PlayerOrders;
  /** The shake of the next frame, which a blow asks for. */
  readonly camera: {
    requestShake(): void;
    holdStreetEdge(): void;
    releaseStreetEdge(): void;
  };
  /** The game's random source (injectable in tests). */
  readonly randomInteger: RandomInteger;
}

/** What the units know of the game: every interface it hands them. A test hands them its own. */

import type { Attributes, FighterBlows } from './enemies/index.js';
import type { Hit, StrikeOrigin } from './hit.js';
import type { UnitSignal } from './signal.js';
import type { UnitKind } from './kinds.js';
import type { Track } from '../audio/index.js';
import type { Facing } from './facing.js';
import type { RandomInteger } from '../utils.js';
import type { PlayerOrders } from './player/index.js';
import type { SpawnBehavior } from './action.js';
import type { SizeRequest } from './unit-size.js';
import type { UnitState } from './state.js';
import type { Unit, UnitFactory } from './unit.js';
import type { PurseBonus } from './enemies/granny.js';
import type { Pose, PoseRef, PoseSheet } from './shared/pose-sheet.js';

/** The behavior and pictures of one kind, shared by every live instance. */
export interface UnitDefinition {
  readonly unit: UnitFactory;
  readonly attributes: Attributes;
  readonly hits: Readonly<Record<string, Hit>>;
  /** A custom enemy may borrow a different kind's artwork. */
  readonly appearance: UnitKind;
  readonly poses: PoseSheet<string> | undefined;
  /** Resolve a reaction or check a specific pose belongs to this kind. */
  pose(ref: PoseRef): Pose;
}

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
  /** Distance in world units at which this street's enemies begin attacking. */
  readonly enemyReach: number;
  /** Whether a jump loses momentum at the faster rate here. */
  readonly fastMomentum: boolean;
  /** Adds points to the player's score; whether that earned a life. */
  award(points: number): boolean;
  /** Ask the playfield to resolve a hit against the other actors. */
  strike(attacker: Unit, hit: Hit, origin?: StrikeOrigin): boolean;
  /** Send a signal in play order. */
  broadcast(sender: Unit, signal: UnitSignal): void;
  /** Attempt a throw or effect beside the actor. */
  launch(
    owner: Unit,
    move: {
      readonly kind: UnitKind;
      readonly behavior: SpawnBehavior;
      readonly xOffset: number;
      readonly yOffset: number;
      readonly inheritFacing: boolean;
    },
  ): boolean;
  /** Ask to take another size or restore the previous one. */
  changeSize(state: UnitState, size: SizeRequest | 'previous'): boolean;
  /** The player's state; it stays, with what he left, when he is gone. */
  readonly player: UnitState;
  /** The unit a state belongs to; one that has left is still its state's. */
  unitOf(state: UnitState): Unit | undefined;
  /** A held weapon needs the same space as a thrown object. */
  canUseWeapon(): boolean;
  /** The unit leaves the street. */
  leave(state: UnitState): void;
}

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
 * The playfield supplies each unit factory with its definition and the services it can use.
 * The unit keeps these as `game` and requests interactions through `play`.
 */
export interface UnitContext {
  /** Only the poses, hits and behavior of this kind. */
  readonly definition: UnitDefinition;
  /** The values that units of one kind share (see SharedValues). */
  readonly shared: SharedValues;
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

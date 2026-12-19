/** What the units know of the game: every interface it hands them. A test hands them its own. */

import type { Attributes, FighterBlows } from './enemies/index.js';
import type { Hit, StrikeOrigin } from './hit.js';
import type { UnitSignal } from './signal.js';
import type { UnitKind } from './kinds.js';
import type { Track } from '../audio/index.js';
import type { RandomInteger } from '../utils.js';
import type { PlayerOrders } from './player/index.js';
import type { SpawnBehavior } from './action.js';
import type { SizeRequest } from './unit-size.js';
import type { UnitState } from './state.js';
import type { Unit, UnitFactory } from './unit.js';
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
  /** One value per game, shared by units that use the same initializer. */
  shared<T extends object>(initialize: () => T): T;
  /** Progress shared across this player's turns and streets, fresh for each new session. */
  forPlayer<T extends object>(initialize: () => T): T;
  readonly rules: UnitRules;
  /** What plays the units' sounds (see `Unit.sound`). */
  readonly audio: {
    play(effect: Track, priority: number, reason: string): void;
    stop(effect: Track): void;
  };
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

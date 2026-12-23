/** What the units know of the game: every interface it hands them. A test hands them its own. */

import type { GameParameters } from '../parameters.js';
import type { Attributes, EnemyLines, Portrait } from './enemies/index.js';
import type { Hit, StrikeOrigin } from './hit.js';
import type { UnitSignal } from './signal.js';
import type { Cue } from '../audio/index.js';
import type { RandomInteger } from '../utils.js';
import type { PlayerOrders } from './player.js';
import type { SpawnBehavior } from './action.js';
import type { UnitSpawn } from './entry.js';
import type { SizeRequest } from './unit-size.js';
import type { UnitState } from './state.js';
import type { Unit, UnitFactory } from './unit.js';
import type { Pose, PoseRef, PoseSheet } from './shared/pose-sheet.js';

/** The single controlled slot. All other roles are named by their own declarations. */
export const PLAYER_KIND = 'player';

/** The behavior and pictures of one kind, shared by every live instance. */
export interface UnitDefinition {
  readonly unit: UnitFactory;
  readonly attributes: Attributes;
  /** Its small talk, if it has any. */
  readonly lines: EnemyLines | undefined;
  /** Its face on the status panel, if it has one of its own. */
  readonly portrait: Portrait | undefined;
  readonly hits: Readonly<Record<string, Hit>>;
  /** A custom enemy may borrow a different kind's artwork. */
  readonly appearance: string;
  readonly poses: PoseSheet<string> | undefined;
  /** Resolve a reaction or check a specific pose belongs to this kind. */
  pose(ref: PoseRef): Pose;
}

/** The numbers of the game that units play by; the game states them (parameters.ts). */
export type UnitRules = Pick<typeof GameParameters, 'player' | 'blows' | 'jump'>;

/** What units read of the game being played. */
export interface UnitPlay {
  /** Distance in world units at which this street's enemies begin attacking. */
  readonly enemyReach: number;
  /** Whether a jump loses momentum at the faster rate here. */
  readonly fastMomentum: boolean;
  /** Ask the game to credit the current player. */
  award(points: number): void;
  /** Ask the playfield to resolve a hit against the other actors. */
  strike(attacker: Unit, hit: Hit, origin?: StrikeOrigin): boolean;
  /** Send a signal in play order. */
  broadcast(sender: Unit, signal: UnitSignal): void;
  /** Attempt a throw or effect beside the actor. */
  launch(
    owner: Unit,
    move: {
      readonly kind: string;
      readonly behavior: SpawnBehavior;
      readonly xOffset: number;
      readonly yOffset: number;
      readonly inheritFacing: boolean;
    },
  ): boolean;
  /**
   * Call somebody on from the edge of the street, by one of the ways in of a companion
   * (`streetGirl.entries.right`). False when there is no room for another.
   */
  summon(spawn: UnitSpawn): boolean;
  /** Whether `summon` would bring that one on now. */
  hasRoomToSummon(spawn: UnitSpawn): boolean;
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
    play(cue: Cue, reason: string): void;
    stop(cue: Cue): void;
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

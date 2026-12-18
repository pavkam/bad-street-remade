/** What the units know of the game: every interface it hands them. A test hands them its own. */

import type { FighterBlows } from './enemies/index.js';
import type { UnitSpawn } from '../streets/entry.js';
import type { SoundSystem } from '../audio/index.js';
import type { Facing } from './facing.js';
import type { UnitKind } from './kinds.js';
import type { Geometry } from './geometry.js';
import type { RandomInteger } from '../utils.js';
import type { PlayerOrders } from './player/index.js';
import type { SpawnBehavior } from './action.js';
import type { RoomRequest, Standing } from './unit-size.js';
import type { Slot } from './state.js';
import type { Unit } from './unit.js';
import type { PurseBonus } from './enemies/granny.js';
import type { RoleDefinition, UnitSheets } from './cast.js';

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
    readonly lieDownRounds: number;
    readonly deathHoldRounds: number;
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
  readonly street: { readonly enemyReach: number };
  /** Adds points to the player's score; whether that earned a life. */
  award(points: number): boolean;
  /** A strike landed, before the target reacts. */
  onHit(attacker: Slot, target: Slot): void;
}

/** The places of the street, as a unit sees them. */
export interface UnitPlaces {
  /** The player's record; it stays, with what he left, when he is gone. */
  readonly player: Slot;
  /** The row a unit of this standing has its feet on. */
  groundRowOf(standing: Standing): number;
  /** The unit in this place is gone. */
  free(slot: Slot): void;
}

/** The units in those places. */
export interface UnitsInPlaces {
  /** Live units in update order. */
  inUse(): Iterable<Unit>;
  /** The unit of a record, if one was made for it: a unit that has left is still its record's. */
  unitOf(slot: Slot): Unit | undefined;
  of(slot: Slot): Unit;
}

/**
 * What a spawn did: 'spawned' a unit; 'dropped' the request (its size is one that is dropped when
 * there is no room: the street's script goes on); or must 'retry'
 * (there is no room yet and the size waits for it: the script waits).
 */
export type SpawnResult = 'spawned' | 'dropped' | 'retry';

/** Who gives units their room in the street. */
export interface RoomKeeper {
  /** A unit comes into a free place. */
  spawn(slot: Slot, spawn: UnitSpawn, behavior?: SpawnBehavior): SpawnResult;
  /** A unit makes another; none when the street is full or has no room for it. */
  launch(spawn: UnitSpawn, behavior: SpawnBehavior): Unit | undefined;
  /** The unit takes another size; false when there is no room for it. */
  changeSize(slot: Slot, request: RoomRequest | undefined): boolean;
}

/** The shake of the picture, which a blow asks for. */
export interface Shake {
  requestShake(): void;
  holdStreetEdge(): void;
  releaseStreetEdge(): void;
}

/** What a unit may ask for while its update runs. */
export interface UnitServices {
  /** The unit gives back the room it holds in the street. */
  leaveRoom(unit: Slot): void;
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
 * Game builds one context and hands it to every unit class (`UnitClass`); a unit
 * keeps it as `game`. Each member is the narrowest slice of its subsystem that units reach.
 */
export interface UnitContext {
  /** The artwork and pose sheet of every unit kind, by kind. */
  readonly roles: Readonly<Record<UnitKind, RoleDefinition>>;
  /** The pose sheet of every kind, and which kind each pose belongs to. */
  readonly sheets: UnitSheets;
  /** The spawn of every thing a unit throws, by its kind (and of the enemies, by their entries). */
  readonly spawns: Readonly<Record<string, UnitSpawn>>;
  /** The five places of the street. */
  readonly slots: UnitPlaces;
  /** The values that units of one kind share (see SharedValues). */
  readonly shared: SharedValues;
  /** The other units, by slot. */
  readonly units: UnitsInPlaces;
  /** Spawning, and changing a unit's size. */
  readonly spawner: RoomKeeper;
  readonly rules: UnitRules;
  /** Where a unit's anchors are, and whether the player stands on the floor. */
  readonly geometry: Pick<
    Geometry,
    'measureFarAnchor' | 'measureNearAnchor' | 'project' | 'updateFloorStanding'
  >;
  /** What plays the units' sounds (see `Unit.sound`). */
  readonly audio: Pick<SoundSystem, 'play' | 'stop'>;
  /** The grannies' purse counters of the player whose turn it is. */
  readonly purse: Pick<PurseBonus, 'grow' | 'spend' | 'chanceSteps' | 'noteGrowth'>;
  /** What units read of the game being played, and award for what they score. */
  readonly play: UnitPlay;
  /** Who tells the player what to do. */
  readonly orders: PlayerOrders;
  /** The shake of the next frame, which a blow asks for. */
  readonly response: Shake;
  /** The game's random source (injectable in tests). */
  readonly randomInteger: RandomInteger;
}

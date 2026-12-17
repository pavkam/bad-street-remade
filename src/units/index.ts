/** What the units know of the game: every interface it hands them. A test hands them its own. */

import type { Combat, FighterBlows } from '../combat/index.js';
import type { UnitSpawn } from '../streets/entry.js';
import type { SoundSystem } from '../audio/index.js';
import type { GameSound } from '../sounds/game-sound.js';
import type { Facing } from './facing.js';
import type { UnitSpawner } from '../streets/playfield/spawner.js';
import type { UnitKind } from './kinds.js';
import type { Geometry } from './geometry.js';
import type { Slots } from '../streets/playfield/slots.js';
import type { RandomInteger } from '../utils.js';
import type { StreetShake } from '../streets/shake.js';
import type { PlayerOrders } from './player/index.js';
import type { Street } from '../streets/street.js';
import type { UnitRoster } from '../streets/playfield/roster.js';
import type { PurseBonus } from './enemies/granny.js';
import type { UnitSheets, RoleDefinition } from './cast.js';

/**
 * What units of one kind share, one value for all of them, as in the original (which held each
 * once): a second unit starting one changes what the first still reads. Two grannies roll against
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
  /** The street being played. */
  readonly street: Street;
  /** Adds points to the player's score; whether that earned a life. */
  award(points: number): boolean;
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
  /** The five slots. */
  readonly slots: Slots;
  /** The values that units of one kind share (see SharedValues). */
  readonly shared: SharedValues;
  /** The other units, by slot. */
  readonly units: Pick<UnitRoster, 'create' | 'get' | 'of'>;
  /** Spawning, changing a unit's size and taking a unit out of the street's room. */
  readonly spawner: Pick<UnitSpawner, 'spawn' | 'leaveRoom' | 'changeSize'>;
  readonly rules: UnitRules;
  /** What strikes, warns and pays: how the units fight each other. */
  readonly combat: Combat;
  /** Where a unit's anchors are, and whether the player stands on the floor. */
  readonly geometry: Pick<
    Geometry,
    'measureFarAnchor' | 'measureNearAnchor' | 'updateFloorStanding'
  >;
  /** What plays the units' sounds (see `Unit.sound`). */
  readonly audio: Pick<SoundSystem<GameSound>, 'playEffect' | 'stopEffect' | 'playing'>;
  /** The grannies' purse counters of the player whose turn it is. */
  readonly purse: Pick<PurseBonus, 'grow' | 'spend' | 'chanceSteps' | 'noteGrowth'>;
  /** What units read of the game being played, and award for what they score. */
  readonly play: UnitPlay;
  /** Who tells the player what to do. */
  readonly orders: PlayerOrders;
  /** The shake of the next frame, which a blow asks for. */
  readonly response: StreetShake;
  /** The game's random source (injectable in tests). */
  readonly randomInteger: RandomInteger;
}

import type { Area, Image, Surface } from '../rendering/index.js';
import type { SpawnBehavior } from '../units/action.js';
import type { UnitSpawn } from '../units/entry.js';
import type { Geometry } from '../units/geometry.js';
import type {
  RoomKeeper,
  Shake,
  SpawnResult,
  UnitContext,
  UnitServices,
  UnitsInStreet,
} from '../units/index.js';
import type { UnitKind } from '../units/kinds.js';
import type { UnitState } from '../units/state.js';
import type { Unit } from '../units/unit.js';
import type { RoomRequest, Standing, WhenDenied } from '../units/unit-size.js';

/** The live street. Actions run newest first, with the player last. */
export interface Playfield {
  readonly units: StreetUnits;
  readonly spawner: UnitSpawner;
  readonly geometry: Geometry;
  readonly motion: UnitMotion;
  /** Admit a scripted arrival or return the street's retry or drop decision. */
  enter: UnitSpawner['enter'];
  /** Advance the actions and publish their chosen poses. */
  act(): void;
  /** Run one update of each action and decay the player's jump momentum. */
  advanceAnimations(services?: UnitServices): void;
  /** Resolve requests for the next action. */
  chooseActions(): void;
  /** Apply motion and project the units for drawing. */
  move(): void;
  /** Carry every active unit left by a distance in world units. */
  scrollLeft(distance: number): void;
  /** Hide everyone, retaining action state until the stage clears. */
  empty: () => void;
  /** Dispose of the previous stage's units. */
  clear: () => void;
  /** End any remaining glides when play stops. */
  stopGliding(): void;
}

/** Camera position includes the opening panorama prefill. Partial steps accumulate in phaseUnits. */
export interface Camera {
  worldColumn: number;
  phaseUnits: number;
  stepUnits: number;
  shaken: boolean;
  /** Still, walking or running. */
  readonly follow: 0 | 1 | 2;
  /** Visible rectangle in world units, including shake displacement. */
  readonly view: Area;
  /** Return to the start and stop following the player. */
  atRest(): void;
  /** Start scrolling at a checkpoint and return the first playable column. */
  beginPrefill(entryColumn: number): number;
  /** True only after crossing the landmark. */
  hasPassedColumn(landmark: number): boolean;
  /** Choose the next scroll step from the player's world coordinate. */
  followPlayer(playerX: number): void;
  /** Apply one step and return the distance travelled. */
  advance(): number;
}

/** Coalesce requests for the next picture while suppressing repeated edge impacts. */
export interface StreetShake extends Shake {
  readonly shakeRequested: boolean;
  readonly streetEdgeHeld: boolean;
  /** Request a shake once per edge crossing until released. */
  requestShakeAtStreetEdge(): void;
  /** Consume the pending shake exactly once. */
  takeShake(): boolean;
  /** Cancel a request without changing the edge hold. */
  clear: () => void;
}

/** The panorama and the sprites that appear above it. */
export interface StreetScenery {
  /** The current panorama and checkpoint, absent between streets. */
  readonly entry: { readonly panorama: Image; readonly firstColumn: number } | undefined;
  /** Select the checkpoint's panorama, applying any artwork replacement. */
  enter(picture: Image, firstColumn: number): void;
  /** Return to a plain background. */
  leave(): void;
  /** Draw the background, any outgoing picture, then the units in arrival order with the player last. */
  draw(screen: Surface, outgoing?: Image): void;
}

/** Units remain addressable by their state after leaving, until the next stage. */
export interface StreetUnits extends UnitsInStreet {
  opponent: UnitState | undefined;
  opponentCountdown: number;
  /** Updates until the next shared timeout pulse. */
  timeoutPrescaler: number;
  unitsMovedSincePicture: boolean;
  playerAnchorAtSnapshot: number;
  /** Connect the shared context after the game has assembled its components. */
  supply(context: UnitContext): void;
  /** Select the newest live fighter when the previous target is gone. */
  updateOpponent(): UnitState | undefined;
  /** Create the unit of the state's registered kind. */
  admit(state: UnitState): Unit;
  /** Check the limit on units besides the single player. */
  hasPlaceFor(role: UnitKind): boolean;
  /** Count units that occupy the street's shared room. */
  roomHolders(): number;
  /** List live units in arrival order. */
  present(): Unit[];
  /** Visit live non-player units newest first. */
  enemies(): Generator<Unit>;
  /** Resolve action requests in play order. */
  prepareActions: () => void;
  /** Publish changed poses and clear their change flags. */
  showSelectedPoses(): void;
  /** Remove everyone from play while preserving partner references. */
  empty: () => void;
  /** Dispose of the entire roster before the next stage. */
  clear: () => void;
  /** Send enemies away, optionally limiting the request to one spawn preset. */
  triggerEnemyTimeouts(requested?: UnitSpawn): void;
  /** Advance inactive enemy timers together on the street's shared pulse. */
  advanceTimeouts(): void;
  /** Count live non-player units, including props. */
  countEnemies(): number;
  /** Whether any live non-player unit entered from this preset. */
  hasAnyOf(spawn: UnitSpawn): boolean;
}

/** Placement and entry for the encounter and for units that create other units. */
export interface UnitSpawner extends RoomKeeper {
  /** Release a unit's current standing. */
  leaveRoom: (state: UnitState) => void;
  /** Remove a conflicting bubble before checking the requested space. */
  askForRoom(
    request: RoomRequest,
    replacing?: UnitState,
  ): {
    standing: Standing | undefined;
    blockers: UnitState[];
    whenDenied: WhenDenied;
  };
  /** Try a scripted arrival, waiting if the street is full. */
  enter(spawn: UnitSpawn, behavior?: SpawnBehavior): SpawnResult;
  /** Spawn when capacity has been reserved, rejecting a full street. */
  spawn(spawn: UnitSpawn, behavior?: SpawnBehavior): SpawnResult;
}

/** One motion update snapshots poses, moves units, then projects their positions. */
export interface UnitMotion {
  /** Run the motion phases in order. */
  update: () => void;
  /** Carry units and attack anchors along with the camera. */
  scrollUnitsLeft: (distance: number) => void;
  /** Capture the displayed pose and correct the origin when a unit turns. */
  snapshotGeometryAndFacing(): void;
  /** Apply pending steps, then resolve street edges. */
  advanceHorizontalMotionAndFacing(): void;
  /** Project the new positions for the next picture. */
  projectPositions(): void;
}

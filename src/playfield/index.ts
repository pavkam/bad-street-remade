import type { Area, Image, Surface } from '../rendering/index.js';
import type { SpawnBehavior } from '../units/action.js';
import type { UnitSpawn } from '../units/entry.js';
import type { SpawnResult, UnitContext, UnitServices, UnitsInStreet } from '../units/index.js';
import type { UnitKind } from '../units/kinds.js';
import type { UnitState } from '../units/state.js';
import type { Unit } from '../units/unit.js';

/**
 * The street script supplies arrivals and controls scrolling. Its end gate is independent
 * of whether the current wave is still fighting.
 */
export interface StreetProgress {
  readonly scrolling: boolean;
  advanceEncounters(): void;
  holdAtStreetEnd(worldColumn: number): void;
}

/** One live street. The game checks for exits after arrivals and before movement. */
export interface Playfield {
  /** The panorama and checkpoint currently visible. */
  readonly entry: StreetScenery['entry'];
  /** True while the opening picture is replacing the previous screen. */
  readonly entering: boolean;
  /** Dispose of the previous cast, start the encounter and scroll in its panorama. */
  open(panorama: Image, firstColumn: number, progress: StreetProgress): void;
  /** Run one turn. A result other than 'continue' ends it before movement or presentation. */
  playTurn<T extends string>(check: () => Promise<T>): Promise<T>;
  /** Advance the moving picture without playing a turn during the opening scroll. */
  step(outgoing?: Image): Promise<void>;
  /** Draw the current street without changing the simulation. */
  draw(target: Surface, outgoing?: Image): void;
  /** Hide the street while keeping departed units available until the next opening. */
  hide(): void;
  /** End movement and suppress further impact shakes between stages. */
  stop(): void;
}

/** Camera position includes the opening panorama prefill. Partial steps accumulate in phaseUnits. */
export interface Camera {
  worldColumn: number;
  phaseUnits: number;
  stepUnits: number;
  /** Whether the opening panorama is still scrolling into view. */
  isEntering(): boolean;
  /** True only while presenting the displaced picture. */
  readonly shaken: boolean;
  /** Still, walking or running. */
  readonly follow: 0 | 1 | 2;
  /** Visible rectangle in world units, including shake displacement. */
  readonly view: Area;
  /** Return to the start and stop following the player. */
  atRest(): void;
  /** Scroll one view from the checkpoint before following the player. */
  beginPrefill(entryColumn: number): void;
  /** True only after crossing the landmark. */
  hasPassedColumn(landmark: number): boolean;
  /** Choose the next scroll step from the player's world coordinate. */
  followPlayer(playerX: number): void;
  /** Apply one step and return the distance travelled. */
  advance(): number;
  /** Pending impacts coalesce before presentation. */
  readonly shakeRequested: boolean;
  readonly streetEdgeHeld: boolean;
  /** Request a displaced picture on the next step. */
  requestShake(): void;
  /** Suppress further shakes until a skid releases the edge. */
  holdStreetEdge(): void;
  /** Allow the next edge impact to shake the view. */
  releaseStreetEdge(): void;
  /** Request a shake once per edge crossing until released. */
  requestShakeAtStreetEdge(): void;
  /** Present one displaced picture and restore the view even if presentation fails. */
  shake(show: () => Promise<void>): Promise<void>;
  /** Cancel a request without changing the edge hold. */
  cancelShake(): void;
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
  /** Count active units sharing the two places, including those above the floor. */
  countPlaced(): number;
  /** List live units in arrival order. */
  present(): Unit[];
  /** Visit live non-player units newest first. */
  enemies(): Generator<Unit>;
  /** Run active animations newest first, then decay the player's jump momentum. */
  advanceAnimations(services: UnitServices): void;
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
export interface UnitSpawner {
  /** A unit launches a prop or a partner directly. */
  launch: UnitContext['spawner']['launch'];
  /** Change a standing while keeping its previous size for restoration. */
  changeSize: UnitContext['spawner']['changeSize'];
  /** Try a scripted arrival, waiting if the street is full. */
  enter(spawn: UnitSpawn, behavior?: SpawnBehavior): SpawnResult;
  /** Spawn when capacity has been reserved, rejecting a full street. */
  spawn(spawn: UnitSpawn, behavior?: SpawnBehavior): SpawnResult;
}

/** One motion update snapshots poses, moves units, then projects their positions. */
export interface UnitMotion {
  /** Run the motion phases in order. */
  update: () => void;
  /** Advance the camera and carry all live units unless scrolling is paused. */
  scroll(scrolling: boolean): void;
  /** Carry units and attack anchors along with the camera. */
  scrollUnitsLeft: (distance: number) => void;
  /** Capture the displayed pose and correct the origin when a unit turns. */
  snapshotGeometryAndFacing(): void;
  /** Apply pending steps, then resolve street edges. */
  advanceHorizontalMotionAndFacing(): void;
  /** Project the new positions for the next picture. */
  projectPositions(): void;
}

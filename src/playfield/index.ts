import type { Area, Image, Surface } from '../rendering/index.js';
import type { SpawnBehavior } from '../units/action.js';
import type { UnitSpawn } from '../units/entry.js';
import type { Street } from '../streets/engine/index.js';
import type { Encounter } from './encounter.js';
import type { Chatter } from './chatter.js';
import type { UnitPlay } from '../units/index.js';
import type { UnitState } from '../units/state.js';
import type { Unit } from '../units/unit.js';

/** An entrance either succeeds, gives way or waits for space. */
export type SpawnResult = 'spawned' | 'dropped' | 'retry';

/** One run of a street from its selected checkpoint. */
export interface Playfield {
  readonly street: Street;
  readonly camera: Camera;
  readonly units: StreetUnits;
  readonly encounter: Encounter;
  /** The small talk, when the game has it. */
  readonly chatter: Chatter | undefined;
  /** True while the player is still in play, including the death animation. */
  readonly playerPresent: boolean;
  /** The script and all its units have finished at the end gate. */
  readonly cleared: boolean;
  /** Apply any time penalty and select the opponent shown on this turn. */
  stamina(timeUp: boolean): { health: number; opponent: Unit | undefined };
  /** Enter from a script, deferring the request when the street is full. */
  enter(spawn: UnitSpawn, behavior?: SpawnBehavior): SpawnResult;
  /** Bring an individual unit into a free place. */
  spawn(spawn: UnitSpawn, behavior?: SpawnBehavior): SpawnResult;
  /** Resolve the effect of a move, including the shared prop limit. */
  launch: UnitPlay['launch'];
  summon: UnitPlay['summon'];
  hasRoomToSummon: UnitPlay['hasRoomToSummon'];
  /** Change a standing or restore the previous one. */
  changeSize: UnitPlay['changeSize'];
  /** Check whether the background can advance on this update. */
  readonly scrolling: boolean;
  /** Hold the background at this checkpoint's gate. */
  holdAtStreetEnd(): void;
  /** Replace the previous screen with the opening scroll. */
  open(): void;
  /** Cancel any suspended street script and dispose of the units on departure. */
  dispose(): void;
  /** The panorama and checkpoint currently visible. */
  readonly entry: StreetScenery['entry'];
  /** True while the opening picture is replacing the previous screen. */
  readonly entering: boolean;
  /** Run one turn. A result other than 'continue' ends it before movement or presentation. */
  playTurn<T extends string>(check: () => Promise<T>): Promise<T>;
  /** Advance the moving picture without playing a turn during the opening scroll. */
  step(outgoing?: Image): Promise<void>;
  /** Draw the current street without changing the simulation. */
  draw(target: Surface, outgoing?: Image, progress?: number): void;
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
  /** Track the player's world position and the rise of the current jump in rows. */
  followPlayer(playerX: number, jumpHeight?: number): void;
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

/** Where a unit's picture was last drawn, on the screen. */
export interface DrawnHead {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
  /** The unit's own place along the street, which a change of pose does not move. */
  readonly x: number;
  readonly mirrored: boolean;
}

/** The panorama and the sprites that appear above it. */
export interface StreetScenery {
  /** The current panorama and checkpoint, absent between streets. */
  readonly entry: { readonly panorama: Image; readonly firstColumn: number } | undefined;
  /** Select the checkpoint's panorama, applying any artwork replacement. */
  enter(picture: Image, firstColumn: number): void;
  /** Return to a plain background. */
  leave(): void;
  /** Interpolate between two street snapshots at the supplied animation time in milliseconds. */
  draw(
    screen: Surface,
    outgoing?: Image,
    progress?: number,
    timeMs?: number,
    overlay?: Chatter['draw'],
  ): void;
}

/** Units remain addressable by their state after leaving, until the next stage. */
export interface StreetUnits {
  readonly player: UnitState;
  /** Track entrance identity here so units have no knowledge of the script's presets. */
  readonly origins: WeakMap<UnitState, UnitSpawn>;
  /** Visit live units in play order with the player last. */
  inPlay(): Iterable<Unit>;
  unitOf(state: UnitState): Unit | undefined;
  leave(state: UnitState): void;
  opponent: UnitState | undefined;
  opponentCountdown: number;
  /** Updates until the next shared timeout pulse. */
  timeoutPrescaler: number;
  unitsMovedSincePicture: boolean;
  playerAnchorAtSnapshot: number;
  /** Select the newest live fighter when the previous target is gone. */
  updateOpponent(): UnitState | undefined;
  /** Create the unit of the state's registered kind. */
  admit(state: UnitState): Unit;
  /** Check the limit on units besides the single player. */
  hasPlaceFor(role: string): boolean;
  /** Whether there is room to begin a held attack. */
  canUseWeapon(): boolean;
  /** Count active units sharing the two places, including those above the floor. */
  countPlaced(): number;
  /** List live units in arrival order. */
  present(): Unit[];
  /** Visit live non-player units newest first. */
  enemies(): Generator<Unit>;
  /** Run active animations newest first, then decay the player's jump momentum. */
  advanceAnimations(): void;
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

import type { Blow } from './hit.js';
import { HoldState } from './hold.js';
import type { UnitSpawn } from '../streets/entry.js';
import { SIZE_MEASURES, type Standing } from './unit-size.js';
import type { UnitKind } from './kinds.js';
import { BoundaryMode, Facing, type MotionFrames, UnitDirection } from './facing.js';
import type { Pose } from './shared/pose-sheet.js';

/**
 * What the player last saw of a unit: the values the last render step committed. They are written
 * together (the snapshot of the geometry and the projection of the positions) and read by the hits,
 * the placement and the drawing instead of the unit's fresh choice, so a unit that changes its
 * pose, facing or position during an update is judged by what was drawn until the next render step.
 * A unit that comes in has been seen nowhere yet: it is seen in the first pose of its kind, where it appears.
 */
export interface Seen {
  /** `shownPose` as it was at the start of the update. */
  pose: Pose | undefined;
  /**
   * The facing the last render step committed, which hit tests and the mirror shift read. A script
   * (or the turn at a street edge) changes `facing` at once; this follows at the next render step.
   */
  facing: Facing;
  /**
   * Where the unit's origin lies for the rules, in world units on the rule grid (0 to 511): x cut
   * down to the grid, plus the mirror offset while it faces left.
   */
  projectedX: number;
  /** The ground row, as hits measure heights up from it: `y`, less the player's moving offset. */
  groundRow: number;
  /**
   * `y` as it was at the last update that had a frame pending. The street prop's first band reads it
   * even in updates with none pending, so it can lag `y` (pinned by the geometry decision chains).
   */
  height: number;
}

/** A unit's horizontal motion: how long it goes on, how fast, and the part of a unit it has not yet moved. */
export interface Motion {
  /** How many more frames the unit keeps moving on its own, or `MotionFrames.Continuous`; undefined holds it still. */
  framesLeft: MotionFrames;
  /**
   * The horizontal motion in progress, in 256ths of a world unit per frame, negative to the left: the last speed
   * frame's speed turned to the direction presented, 0 at every selection, turned by a street-edge
   * turn. A launched unit copies it beside its creator's direction, so the two differ for such an
   * unit (a speech bubble).
   */
  speed: number;
  /** The fractional part of x, in 256ths of a world unit. */
  fraction: number;
}

/** The frame a unit shows: how long is left of it and whether it has had an update yet. */
interface ShownFrame {
  /** Frames left of the shown picture. */
  framesLeft: number;
  /**
   * Whether the shown frame is on its first update: set when a frame is presented, cleared by the
   * first countdown or a reset. Motion moves the unit by the whole frame's distance then.
   */
  justStarted: boolean;
}

/** A unit's timer. */
interface Timeout {
  /**
   * Countdown steps left before the unit times out; undefined for a unit without a timer. A timer
   * that reaches 0 sets `passed` and is disabled one countdown step later.
   */
  stepsLeft: number | undefined;
  /** The unit has timed out (its timer ran down, or its encounter ended): it leaves when it can. */
  passed: boolean;
}

/** The size and place a unit holds; a unit that has left has none and cannot be measured. */
export function heldStanding(state: UnitState): Standing {
  if (state.standing === undefined) {
    throw new RangeError('The unit holds no size');
  }

  return state.standing;
}

/**
 * How long a new unit waits before it acts, in frames (`UnitState.actionLockTicks`, counted down once
 * a frame): a prop or a bubble waits one, so it anchors the street's first band of lines on its
 * first update; a unit another unit makes waits two, and while it waits it does nothing, not
 * even advance its animation (`isLocked`); every other unit acts at once.
 */
export const ActionLock = { None: 0, Prop: 1, MadeByUnit: 2 } as const;

/** Whether the unit does nothing yet, not even advance its animation: another unit made it. */
export function isLocked(state: UnitState): boolean {
  return state.actionLockTicks >= ActionLock.MadeByUnit;
}

/**
 * Whether the unit has had its first update since it was made or placed: only then does a prop
 * anchor the first band of the street's lines (the renderer asks).
 */
export function hasActed(state: UnitState): boolean {
  return state.actionLockTicks === ActionLock.None;
}

/** The width of the picture of the size a unit holds, in world units. */
export function heldWidth(state: UnitState): number {
  return SIZE_MEASURES[heldStanding(state).size].width;
}

/**
 * What may interrupt the running action, from the most to the least. The order matters: a hit
 * reaches an action that anything may interrupt and one that only hits may; a death waits for
 * an action that nothing may interrupt.
 */
export enum Interruption {
  ByAnything = 0,
  ByHitsOnly = 1,
  ByNothing = 2,
}

/**
 * Everything the game knows of one unit in the street: the state its class works on. A unit that has
 * left keeps it, without a role: whoever still holds it as a partner or a target sees what it left.
 */
export interface UnitState {
  /**
   * Whether a prop-sized unit's picture is drawn with each row on two lines. A prop's arrival
   * sets it; the units that fly (bomb, heart, banana) clear it for themselves.
   */
  doubledLines: boolean;
  /** The blow that last struck this unit, and where its attacker stood; see `Blow`. */
  blow: Blow;
  /** A UnitKind or a kind registered beside the built-in ones; a unit that has left the street has none. */
  role: UnitKind | undefined;
  /** The unit's timer and whether it has run out; see `Timeout`. */
  timeout: Timeout;
  health: number;
  /**
   * The unit's heading: +1 right, -1 left. It follows `facing` when an action is selected, but a
   * blow, a launch and the bomb's bounce set it without turning the picture, so it is its own value.
   */
  direction: UnitDirection;
  horizontalDelta: number;
  actionMode: Interruption;
  x: number;
  /** The row the unit stands on (its feet), counted downward from the top of the page. */
  y: number;
  facing: Facing;
  /** The size the unit has and the place it stands in; undefined once it has given its room back. */
  standing: Standing | undefined;
  /**
   * Whether the player stands on the floor row. It is
   * not computed where it is read (the held size is the player's and the row is the floor row)
   * because it lags in one place: when the player has left, it keeps the value of his last standing, and
   * his origin correction reads it then (10 sightings over the gameplay replays, all with no size held
   * and the row at the floor; leaving writes only the role and the standing).
   */
  onFloorRow: boolean;
  /** The spawn the unit came by: an enemy that enters from two edges has one for each. */
  spawn: UnitSpawn | undefined;
  /** What the last render step left of this unit: what the hits and placement read. */
  seen: Seen;
  /**
   * The pose the unit draws now, resolved from `selectedPose` when its frame phase is pending, or
   * undefined while nothing is selected. The drawing compares it by identity: a pose is one object.
   * A unit that comes in shows the first pose of its kind until its action selects one.
   */
  shownPose: Pose | undefined;
  /**
   * The unit this one is partnered with: its attacker, spawner or last broadcaster, or the player. Set
   * only through `Unit.takePartner`, which a scalper overrides to keep its encounter count.
   */
  partner: UnitState | undefined;
  /** Where the attack that holds the partner stands (`HoldState`). */
  holdState: HoldState;
  /** Updates left before the unit counts as having acted, one of `ActionLock`; read through `hasActed` and `isLocked`. */
  actionLockTicks: number;
  /**
   * The unit this one last struck, by its state: it is still that unit's after it has left. A unit has
   * none until it strikes; reading it then is an error.
   */
  target: UnitState | undefined;
  /** How the unit is kept in the playfield; every writer in the game sets one of the named modes. */
  boundaryMode: BoundaryMode;
  /** The side of the street the unit left through while off screen; undefined while it is on screen. */
  offscreenSide: OffscreenSide | undefined;
  /** The unit's horizontal motion; see `Motion`. */
  motion: Motion;
  /**
   * The pose the unit's script chose last; undefined for a unit that has chosen none, which is shown
   * in the first pose of its kind until it does (see `shownPose`).
   */
  selectedPose: Pose | undefined;
  /**
   * The selected pose changed since the shown one was taken. An update runs the actions, then shows
   * the selected pose of every changed unit and clears the marks (`showSelectedPoses`),
   * then chooses the next actions: a pose an action chose shows in that same update, a mark set later
   * (when the next actions are prepared, or from the height frame) waits for the following one.
   * A new pose, a new facing and a height-lane artwork set it.
   */
  poseChanged: boolean;
  /** The frame the unit shows; see `ShownFrame`. */
  shownFrame: ShownFrame;
  /**
   * The standing held before the last change of size; changeSize('previous') returns to it. It is
   * a field because actions that start after the borrowing one is gone read it, and after the fatty's
   * restore it names the held variant again.
   */
  previousStanding: Standing | undefined;
}
/** A side of the street. */
type OffscreenSide = 'left' | 'right';

/** The unit this one is partnered with, by its state; every unit has one from the moment it comes in. */
export function partnerOf(state: UnitState): UnitState {
  if (state.partner === undefined) {
    throw new Error('The unit has no partner');
  }

  return state.partner;
}

/** A unit with no health left (zero or below) has no stamina. */
export function isDepleted(health: number): boolean {
  return health <= 0;
}

/**
 * What a unit that comes into the street starts from: still, unstruck, free to be interrupted, and seen
 * in `pose` (the first of its kind). It takes nothing from whoever was in the street before it.
 */
export function newUnitState(pose: Pose | undefined): UnitState {
  return {
    doubledLines: true,
    blow: { by: undefined, anchorShift: 0, strikerAnchorX: 0, direction: UnitDirection.Right },
    role: undefined,
    timeout: { stepsLeft: 0, passed: false },
    health: 0,
    direction: UnitDirection.Right,
    horizontalDelta: 0,
    actionMode: Interruption.ByAnything,
    x: 0,
    y: 0,
    facing: Facing.Right,
    standing: undefined,
    onFloorRow: false,
    spawn: undefined,
    seen: { pose, facing: Facing.Right, projectedX: 0, groundRow: 0, height: 0 },
    shownPose: pose,
    partner: undefined,
    holdState: HoldState.Released,
    actionLockTicks: 0,
    target: undefined,
    boundaryMode: BoundaryMode.Free,
    offscreenSide: undefined,
    motion: { framesLeft: 0, speed: 0, fraction: 0 },
    selectedPose: undefined,
    poseChanged: false,
    shownFrame: { framesLeft: 0, justStarted: false },
    previousStanding: undefined,
  };
}

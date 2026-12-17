import type { Blow } from '../combat/index.js';
import type { HoldState } from '../combat/hold.js';
import type { ActorSpawn } from '../streets/entry.js';
import { SIZE_MEASURES, type Standing } from './actor-size.js';
import type { ActorKind } from './kinds.js';
import type { ActorDirection, BoundaryMode, Facing, MotionFrames } from './facing.js';
import type { Pose } from './shared/pose-sheet.js';

/**
 * What the player last saw of an actor: the values the last render step committed. They are written
 * together (the snapshot of the geometry and the projection of the positions) and read by the hits,
 * the placement and the drawing instead of the actor's fresh choice, so an actor that changes its
 * pose, facing or position during an update is judged by what was drawn until the next render step.
 * A launched actor has seen nothing yet, so it carries the last occupant of its slot.
 */
interface Seen {
  /** `shownPose` as it was at the start of the update. */
  pose: Pose | undefined;
  /**
   * The facing the last render step committed, which hit tests and the mirror shift read. A script
   * (or the turn at a street edge) changes `facing` at once; this follows at the next render step.
   */
  facing: Facing;
  /**
   * Where the actor's origin lies for the rules, in world units on the rule grid (0 to 511): x cut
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

/** An actor's horizontal motion: how long it goes on, how fast, and the part of a unit it has not yet moved. */
export interface Motion {
  /** How many more frames the actor keeps moving on its own, or `MotionFrames.Continuous`; undefined holds it still. */
  framesLeft: MotionFrames;
  /**
   * The horizontal motion in progress, in 256ths of a world unit per frame, negative to the left: the last speed
   * frame's speed turned to the direction presented, 0 at every selection, turned by a street-edge
   * turn. A launched actor copies it beside its creator's direction, so the two differ for such an
   * actor (a speech bubble).
   */
  speed: number;
  /** The fractional part of x, in 256ths of a world unit. */
  fraction: number;
}

/** The frame an actor shows: how long is left of it and whether it has had an update yet. */
interface ShownFrame {
  /** Frames left of the shown picture. */
  framesLeft: number;
  /**
   * Whether the shown frame is on its first update: set when a frame is presented, cleared by the
   * first countdown or a reset. Motion moves the actor by the whole frame's distance then.
   */
  justStarted: boolean;
}

/** An actor's timer. */
interface Timeout {
  /**
   * Countdown steps left before the actor times out; undefined for an actor without a timer. A timer
   * that reaches 0 sets `passed` and is disabled one countdown step later.
   */
  stepsLeft: number | undefined;
  /** The actor has timed out (its timer ran down, or its encounter ended): it leaves when it can. */
  passed: boolean;
}

/** The size and place an actor holds; an actor in a free slot has none and cannot be measured. */
export function heldStanding(slot: Slot): Standing {
  if (slot.standing === undefined) {
    throw new RangeError('The actor holds no size');
  }

  return slot.standing;
}

/**
 * How long a new actor waits before it acts, in frames (`Slot.actionLockTicks`, counted down once
 * a frame): a prop or a bubble waits one, so it anchors the street's first band of lines on its
 * first update; an actor another actor makes waits two, and while it waits it does nothing, not
 * even advance its animation (`isLocked`); every other actor acts at once.
 */
export const ActionLock = { None: 0, Prop: 1, MadeByActor: 2 } as const;

/** Whether the actor does nothing yet, not even advance its animation: another actor made it. */
export function isLocked(slot: Slot): boolean {
  return slot.actionLockTicks >= ActionLock.MadeByActor;
}

/**
 * Whether the actor has had its first update since it was made or placed: only then does a prop
 * anchor the first band of the street's lines (the renderer asks).
 */
export function hasActed(slot: Slot): boolean {
  return slot.actionLockTicks === ActionLock.None;
}

/** The width of the picture of the size an actor holds, in world units. */
export function heldWidth(slot: Slot): number {
  return SIZE_MEASURES[heldStanding(slot).size].width;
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
 * One of the five places an actor can take in the street, and everything the game knows of the actor in it:
 * the state a unit's class works on. The slot stays when its actor leaves: a free one keeps the last values, and whoever holds a slot as its
 * target or partner means the actor that stands there now.
 */
export interface Slot {
  /** The slot's place in `items`. */
  readonly index: number;
  /**
   * Whether a prop-sized actor's picture is drawn with each row on two lines. A prop's arrival
   * sets it; the actors that fly (bomb, heart, banana) clear it for themselves.
   */
  doubledLines: boolean;
  /** The blow that last struck this actor, and where its attacker stood; see `Blow`. */
  blow: Blow;
  /** An ActorKind or a kind registered beside the built-in ones; a free slot has none. */
  role: ActorKind | undefined;
  /** The actor's timer and whether it has run out; see `Timeout`. */
  timeout: Timeout;
  health: number;
  /**
   * The actor's heading: +1 right, -1 left. It follows `facing` when an action is selected, but a
   * blow, a launch and the bomb's bounce set it without turning the picture, so it is its own value.
   */
  direction: ActorDirection;
  horizontalDelta: number;
  actionMode: Interruption;
  x: number;
  /** The row the actor stands on (its feet), counted downward from the top of the page. */
  y: number;
  facing: Facing;
  /** The size the actor has and the place it stands in; undefined for a free slot. */
  standing: Standing | undefined;
  /**
   * Whether the player stands on the floor row. The original kept a height frame for every actor
   * (12 for the player on the floor row); only this is read (docs/evidence/removed-actor-routines.md). It is
   * not computed where it is read (the held size is the player's and the row is the floor row)
   * because it lags in one place: a freed slot keeps the value of its last standing, and the origin
   * correction of the player's slot reads it then (10 sightings over the gameplay replays, all with
   * no size held and the row at the floor; the freeing writes only the role and the standing).
   */
  onFloorRow: boolean;
  /** The spawn the actor came by: an enemy that enters from two edges has one for each. */
  spawn: ActorSpawn | undefined;
  /** What the last render step left of this actor: what the hits and placement read. */
  seen: Seen;
  /**
   * The pose the actor draws now, resolved from `selectedPose` when its frame phase is pending, or
   * undefined while nothing is selected. The drawing compares it by identity: a pose is one object.
   * A new actor wears the pose its slot's last occupant showed until its own first pose is shown, so
   * the change mark cannot be replaced by always copying the selected pose.
   */
  shownPose: Pose | undefined;
  /**
   * The actor this one is partnered with: its attacker, spawner or last broadcaster, or the player. Set
   * only through `Actor.takePartner`, which a scalper overrides to keep its encounter count as the original did.
   */
  partner: Slot | undefined;
  /** Where the attack that holds the partner stands (`HoldState`). */
  holdState: HoldState;
  /** Updates left before the actor counts as having acted, one of `ActionLock`; read through `hasActed` and `isLocked`. */
  actionLockTicks: number;
  /**
   * The record of the slot this actor last struck, whoever occupies that slot now (a reference to the
   * slot: if the struck actor leaves and another takes the slot, this is the other).
   * Every record starts on the player's record and a spawned actor has none until it strikes;
   * reading it then is an error.
   */
  target: Slot | undefined;
  /** How the actor is kept in the playfield; every writer in the game sets one of the named modes. */
  boundaryMode: BoundaryMode;
  /** The side of the street the actor left through while off screen; undefined while it is on screen. */
  offscreenSide: OffscreenSide | undefined;
  /** The actor's horizontal motion; see `Motion`. */
  motion: Motion;
  /**
   * The pose the actor's script chose last; undefined for an actor that has chosen none. It stays
   * undefined (not the sheet's first pose) because the game plays on it: giving every new actor its
   * first pose at the spawn changed 154 touched tests, among them the actor lifecycle from update 0 and
   * the Level 6 karate replay, since the geometry the hits read comes from the shown pose, which a
   * new actor takes from its slot's last occupant (see `shownPose`).
   */
  selectedPose: Pose | undefined;
  /**
   * The selected pose changed since the shown one was taken. An update runs the actions, then shows
   * the selected pose of every changed actor and clears the marks (`showSelectedPoses`),
   * then chooses the next actions: a pose an action chose shows in that same update, a mark set later
   * (when the next actions are prepared, or from the height frame) waits for the following one.
   * A new pose, a new facing and a height-lane artwork set it.
   */
  poseChanged: boolean;
  /** The frame the actor shows; see `ShownFrame`. */
  shownFrame: ShownFrame;
  /**
   * The standing held before the last change of size; changeSize('previous') returns to it. It is
   * a field because actions that start after the borrowing one is gone read it, and after the fatty's
   * restore it names the held variant again (the original's quirk).
   */
  previousStanding: Standing | undefined;
}
/** A side of the street. */
type OffscreenSide = 'left' | 'right';

/** The slot an actor is partnered with; every record has one from the pool's construction on. */
export function partnerOf(slot: Slot): Slot {
  if (slot.partner === undefined) {
    throw new Error('The slot has no partner');
  }

  return slot.partner;
}

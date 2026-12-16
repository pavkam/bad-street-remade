import type { ActorSpawn } from '../actors/entry.js';
import { ActorSize, SIZE_MEASURES, type Standing, standingOf } from './actor-size.js';
import { ActorKind } from '../actors/kinds.js';
import { ActorDirection, BoundaryMode, Facing, type MotionFrames } from './motion-rules.js';
import { requiredAt } from '../required.js';
import { GameParameters } from '../parameters.js';
import { standingRow } from './landmarks.js';
import type { InteractionDefinition } from '../actors/interactions.js';
import type { Pose } from '../actors/shared/pose-sheet.js';

/** How many actors the street holds at once: the player and four others. */
export const SLOT_COUNT = 5;

/**
 * The slot the player stands in. The player only ever stands in the first slot; between the player's
 * death and the restart another actor can stand there (level 10's final encounter, recorded on DOS).
 * Its spawn is the first of a stage and takes the first free slot of an emptied pool (traced over
 * 56 spawns of the test runs; the original writes its player-slot cell only there and when it
 * clears the pool).
 */
export const PLAYER_SLOT = 0;

/** The street has room for this many actors that use it; a spawn waits otherwise. */
export const MAX_ROOM_HOLDERS = 2;

/**
 * What the player last saw of an actor: the values the last render step committed. They are written
 * together (the snapshot of the geometry and the projection of the positions) and read by the hits,
 * the placement and the drawing instead of the actor's fresh choice, so an actor that changes its
 * pose, facing or position during an update is judged by what was drawn until the next render step.
 * A launched actor has seen nothing yet, so it carries the last occupant of its slot.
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

/** The blow that last struck an actor and where its attacker stood. A record starts with no hit. */
export interface Blow {
  /** The hit that struck the actor; undefined until one has. */
  by: InteractionDefinition | undefined;
  /**
   * How far from the attacker's anchor the struck actor lines its own up (world units); undefined
   * when the hit asks for no alignment. A new record shifts by 0.
   */
  anchorShift: number | undefined;
  /**
   * The attacker's place on its page when it struck, kept level with the street as it scrolls. Like
   * the pending step (`horizontalDelta`) it is one byte, as in the original: a blow struck from the
   * second page lines its victim up by the place on the page, and an anchor correction past 127
   * world units in either direction becomes a step the other way (a short walk, not a long one).
   */
  strikerAnchorX: number;
  /** The heading of the attacker that struck the actor (or, for the player, the side the opponent is on). */
  direction: ActorDirection;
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
export interface ShownFrame {
  /** Frames left of the shown picture. */
  framesLeft: number;
  /**
   * Whether the shown frame is on its first update: set when a frame is presented, cleared by the
   * first countdown or a reset. Motion moves the actor by the whole frame's distance then.
   */
  justStarted: boolean;
}

/** An actor's timer. */
export interface Timeout {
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
 * Where the attack that holds a partner stands. Every writer stores one of these four (the
 * original kept them as the bytes 0, 1, 254 and 255 and compared them by order).
 */
export const HoldState = {
  /**
   * The attacker has let go of its target. RULE (play reaches both: 40 against 8 tests
   * of a transformed victim over every tape): a transformed victim of a released attacker leaves its
   * fight cloud as it is; one whose attacker has gone on to a new action (Idle) first restores its artwork.
   */
  Released: 'released',
  /** Nothing in progress: the attacker started its next action. */
  Idle: 'idle',
  /** An attack has begun and no target has been chosen. */
  Active: 'active',
  /** The attack has chosen its target. */
  Selected: 'selected',
} as const;

export type HoldState = (typeof HoldState)[keyof typeof HoldState];

/**
 * One of the five places an actor can take in the street, and everything the game knows of the actor in it.
 * The slot stays when its actor leaves: a free one keeps the last values, and whoever holds a slot as its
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
export type OffscreenSide = 'left' | 'right';

/** The slot an actor is partnered with; every record has one from the pool's construction on. */
export function partnerOf(slot: Slot): Slot {
  if (slot.partner === undefined) {
    throw new Error('The slot has no partner');
  }

  return slot.partner;
}

/**
 * The five records in their starting state, which is also the state a session starts in: the session's
 * reset ran once, on a pool just built, and left every field as it stands here (traced over
 * 106 sessions); nothing read a record's role or artwork between the construction and that reset
 * or from it to the stage's first clearing of the slots. Each shows `startingPose`.
 */
function startingSlots(startingPose: Pose): Slot[] {
  return Array.from({ length: SLOT_COUNT }, (_, index) => ({
    index,
    doubledLines: true,
    blow: { by: undefined, anchorShift: 0, strikerAnchorX: 0, direction: ActorDirection.Right },
    role: ActorKind.Player,
    timeout: { stepsLeft: 0, passed: false },
    health: 0,
    direction: ActorDirection.Right,
    horizontalDelta: 0,
    actionMode: Interruption.ByAnything,
    x: 0,
    y: 0,
    facing: Facing.Right,
    standing: standingOf(ActorSize.Tall, 0),
    onFloorRow: false,
    spawn: undefined,
    seen: { pose: startingPose, facing: Facing.Right, projectedX: 0, groundRow: 0, height: 0 },
    // A new actor shows frame 0, the first pose, as the original's did.
    shownPose: startingPose,
    // Set to the first slot's record in the constructor, once all five exist.
    partner: undefined,
    holdState: HoldState.Released,
    actionLockTicks: 0,
    target: undefined,
    boundaryMode: BoundaryMode.Free,
    offscreenSide: undefined,
    motion: { framesLeft: 0, speed: 0, fraction: 0 },
    selectedPose: startingPose,
    poseChanged: true,
    shownFrame: { framesLeft: 0, justStarted: false },
    previousStanding: standingOf(ActorSize.Tall, 0),
  }));
}

/** The five slots, the allocation and timeout rules over them, and the values actors share. */
export class Slots {
  /** `startingPose` is the picture every record shows until an action selects its own. */
  constructor(startingPose: Pose) {
    this.items = startingSlots(startingPose);

    // Every record starts partnered with and targeting, the player's place: the first slot, where the
    // player always spawns in play (each stage resets the pool and spawns the player into it first).
    for (const slot of this.items) {
      slot.target = this.player;
      slot.partner = this.player;
    }
  }

  items: Slot[];

  /** Frames left until the next timeout step (`GameParameters.enemies.timeoutStepFrames`). */
  private timeoutPrescaler: number = GameParameters.enemies.timeoutStepFrames;

  /** The row an actor holding `standing` stands on: the street row less what its picture hangs above it, or the floor row. */
  groundRowOf(standing: Standing): number {
    return standingRow(SIZE_MEASURES[standing.size].hangsAbove);
  }

  /**
   * Whether actors moved since the last picture: set where the actions advance, cleared when the
   * picture's positions are prepared. A pending step is taken only while it is set.
   */
  actorsMovedSincePicture = false;
  /**
   * The player's anchor correction as the last snapshot of the pictures' geometry left it: 0 while
   * the player's record faces right, the street's left edge while it faces left. It is the
   * original's own, set only by the snapshot, so it is stale between the player's spawn (which
   * sets the record's facing too) and the next snapshot; the street-edge check reads it as it is.
   */
  playerAnchorAtSnapshot = 0;

  at(index: number): Slot {
    return requiredAt(this.items, index);
  }

  /**
   * The player's slot, the first (`PLAYER_SLOT`). Between the player's death and the restart
   * another actor can stand there, so a reader that needs a player tests the role first.
   */
  get player(): Slot {
    return this.at(PLAYER_SLOT);
  }

  /**
   * Every slot, free or not, in the original's order: the highest slot first. The one place that
   * states the order; every walk over the slots goes through it. A slot is looked at when the loop
   * reaches it, so one that a body of the loop frees or fills further down is seen as it then is.
   */
  *allSlots(): Generator<Slot> {
    for (let index = SLOT_COUNT - 1; index >= 0; index--) {
      yield this.at(index);
    }
  }

  /** The slots that hold an actor, in the same order. */
  *inUse(): Generator<Slot> {
    for (const slot of this.allSlots()) {
      if (slot.role !== undefined) {
        yield slot;
      }
    }
  }

  /** The actors in use that are not the player, in the same order. */
  *enemies(): Generator<Slot> {
    for (const slot of this.inUse()) {
      if (slot !== this.player) {
        yield slot;
      }
    }
  }

  /**
   * Shows the selected pose of every actor in use whose pose changed, then clears the change marks of
   * every slot.
   */
  showSelectedPoses(): void {
    for (const slot of this.inUse()) {
      if (slot.poseChanged) {
        slot.shownPose = slot.selectedPose;
      }
    }

    for (const slot of this.allSlots()) {
      slot.poseChanged = false;
    }
  }

  /**
   * Frees a slot: a free slot has no role and no size. The room it held is
   * given back by the caller first (`leaveRoom`), where the original did so.
   */
  free(slot: Slot): void {
    slot.role = undefined;
    slot.standing = undefined;
  }

  /**
   * The highest free slot, which an actor takes for what it launches (a thrown piece, an arm, a blade);
   * unlike the street's search it may take slot zero. The slots update from the highest down, so a piece
   * launched into a slot above its launcher's has had its turn of this update and first acts in the next.
   */
  highestFree(): Slot | undefined {
    for (const slot of this.allSlots()) {
      if (slot.role === undefined) {
        return slot;
      }
    }

    return undefined;
  }

  /** Decrement inactive-opponent timeouts every `timeoutStepFrames`th frame; a null timer is disabled. */
  advanceTimeouts(): void {
    this.timeoutPrescaler--;

    if (this.timeoutPrescaler !== 0) {
      return;
    }

    this.timeoutPrescaler = GameParameters.enemies.timeoutStepFrames;

    for (const slot of this.enemies()) {
      const stepsLeft = slot.timeout.stepsLeft;

      if (stepsLeft === undefined) {
        continue;
      }

      // A timer that has already run out counts down once more and from then on is disabled.
      const remaining = stepsLeft === 0 ? undefined : stepsLeft - 1;

      slot.timeout.stepsLeft = remaining;

      if (remaining === 0) {
        slot.timeout.passed = true;
      }
    }
  }

  countEnemies(): number {
    return [...this.enemies()].length;
  }

  /** Whether an actor that came by `spawn` is in the street. */
  hasAnyOf(spawn: ActorSpawn): boolean {
    return [...this.enemies()].some((slot) => slot.spawn === spawn);
  }

  /**
   * The lowest free slot, which the street's encounters take for the actors they spawn: the pool fills
   * from the front, and none is given while MAX_ROOM_HOLDERS actors already use the room of the street.
   * The two searches differ as the original's two do; the recorded plays pin each of them.
   */
  lowestFreeWithRoom(): Slot | undefined {
    let owners = 0;

    for (const slot of this.allSlots()) {
      if (slot.standing !== undefined && SIZE_MEASURES[slot.standing.size].usesRoom) {
        owners++;
      }
    }

    return owners >= MAX_ROOM_HOLDERS
      ? undefined
      : this.items.find((slot) => slot.role === undefined);
  }
}

import type { UnitPlaces } from '../../units/index.js';
import type { Pose } from '../../units/shared/pose-sheet.js';
import { Interruption, type Slot } from '../../units/state.js';
import { BoundaryMode, Facing, UnitDirection } from '../../units/facing.js';
import { UnitKind } from '../../units/kinds.js';
import {
  isSize,
  SIZE_MEASURES,
  type Standing,
  standingOf,
  UnitSize,
} from '../../units/unit-size.js';
import { HoldState } from '../../units/hold.js';
import { standingRow } from '../landmarks.js';
import { ok, requiredAt } from '../../utils.js';
import type { UnitSpawn } from '../entry.js';

/**
 * The enemies' timers all step together, once every this many frames, so a spawn's `timeoutFrames`
 * must be a multiple of it.
 */
export const TIMEOUT_STEP_FRAMES = 16;

/** Frames to wait before looking again after an opponent was found. */
const OPPONENT_SEARCH_DELAY = 9;

/** How many units the street holds at once: the player and four others. */
export const SLOT_COUNT = 5;

/**
 * The slot the player stands in. The player only ever stands in the first slot; between the player's
 * death and the restart another unit can stand there (level 10's final encounter).
 * Its spawn is the first of a stage and takes the first free slot of an emptied pool.
 */
export const PLAYER_SLOT = 0;

/** The street has room for this many units that use it; a spawn waits otherwise. */
export const MAX_ROOM_HOLDERS = 2;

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
    blow: { by: undefined, anchorShift: 0, strikerAnchorX: 0, direction: UnitDirection.Right },
    role: UnitKind.Player,
    timeout: { stepsLeft: 0, passed: false },
    health: 0,
    direction: UnitDirection.Right,
    horizontalDelta: 0,
    actionMode: Interruption.ByAnything,
    x: 0,
    y: 0,
    facing: Facing.Right,
    standing: standingOf(UnitSize.Tall, 0),
    onFloorRow: false,
    spawn: undefined,
    seen: { pose: startingPose, facing: Facing.Right, projectedX: 0, groundRow: 0, height: 0 },
    // A new unit shows frame 0, the first pose.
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
    previousStanding: standingOf(UnitSize.Tall, 0),
  }));
}

/** The five slots, the allocation and timeout rules over them, and the values units share. */
export class Slots implements UnitPlaces {
  /** `startingPose` is the picture every record shows until an action selects its own. */
  constructor(startingPose: Pose) {
    this.items = startingSlots(startingPose);
    this.opponent = this.player;

    // Every record starts partnered with and targeting, the player's place: the first slot, where the
    // player always spawns in play (each stage resets the pool and spawns the player into it first).
    for (const slot of this.items) {
      slot.target = this.player;
      slot.partner = this.player;
    }
  }

  items: Slot[];

  /** Follow the most recent target of a player hit, or find a fighter when no target remains. */
  opponent: Slot | undefined;
  /** Counts down only while searching. Losing a target or restarting play preserves this delay. */
  opponentCountdown = 0;

  /** Once a frame, keep the current opponent or look for the highest numbered live fighter. */
  updateOpponent(): Slot | undefined {
    if (this.opponent !== undefined) {
      // A disappearing opponent leaves the bar blank for at least this frame.
      if (this.opponent.role === undefined) {
        this.opponent = undefined;
      }

      return this.opponent;
    }

    ok(Number.isInteger(this.opponentCountdown) && this.opponentCountdown >= 0);

    if (this.opponentCountdown > 0) {
      this.opponentCountdown--;

      return undefined;
    }

    for (const slot of this.enemies()) {
      if (!isSize(slot.standing, UnitSize.Prop, UnitSize.Wide, UnitSize.Bubble)) {
        this.opponent = slot;
        this.opponentCountdown = OPPONENT_SEARCH_DELAY;
        break;
      }
    }

    return this.opponent;
  }

  /** Frames left until the next timeout step (`TIMEOUT_STEP_FRAMES`). */
  private timeoutPrescaler: number = TIMEOUT_STEP_FRAMES;

  /** The row a unit holding `standing` stands on: the street row less what its picture hangs above it, or the floor row. */
  groundRowOf(standing: Standing): number {
    return standingRow(SIZE_MEASURES[standing.size].hangsAbove);
  }

  /**
   * Whether units moved since the last picture: set where the actions advance, cleared when the
   * picture's positions are prepared. A pending step is taken only while it is set.
   */
  unitsMovedSincePicture = false;
  /**
   * The player's anchor correction as the last snapshot of the pictures' geometry left it: 0 while
   * the player's record faces right, the street's left edge while it faces left. It is set
   * only by the snapshot, so it is stale between the player's spawn (which
   * sets the record's facing too) and the next snapshot; the street-edge check reads it as it is.
   */
  playerAnchorAtSnapshot = 0;

  at(index: number): Slot {
    return requiredAt(this.items, index);
  }

  /**
   * The player's slot, the first (`PLAYER_SLOT`). Between the player's death and the restart
   * another unit can stand there, so a reader that needs a player tests the role first.
   */
  get player(): Slot {
    return this.at(PLAYER_SLOT);
  }

  /**
   * Every slot, free or not, in update order: the highest slot first. The one place that
   * states the order; every walk over the slots goes through it. A slot is looked at when the loop
   * reaches it, so one that a body of the loop frees or fills further down is seen as it then is.
   */
  *allSlots(): Generator<Slot> {
    for (let index = SLOT_COUNT - 1; index >= 0; index--) {
      yield this.at(index);
    }
  }

  /** The slots that hold a unit, in the same order. */
  *inUse(): Generator<Slot> {
    for (const slot of this.allSlots()) {
      if (slot.role !== undefined) {
        yield slot;
      }
    }
  }

  /** The units in use that are not the player, in the same order. */
  *enemies(): Generator<Slot> {
    for (const slot of this.inUse()) {
      if (slot !== this.player) {
        yield slot;
      }
    }
  }

  /**
   * Shows the selected pose of every unit in use whose pose changed, then clears the change marks of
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
   * given back by the caller first (`leaveRoom`).
   */
  free(slot: Slot): void {
    slot.role = undefined;
    slot.standing = undefined;
  }

  /**
   * The highest free slot, which a unit takes for what it launches (a thrown piece, an arm, a blade);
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

    this.timeoutPrescaler = TIMEOUT_STEP_FRAMES;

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

  /** Whether a unit that came by `spawn` is in the street. */
  hasAnyOf(spawn: UnitSpawn): boolean {
    return [...this.enemies()].some((slot) => slot.spawn === spawn);
  }

  /**
   * The lowest free slot, which the street's encounters take for the units they spawn: the pool fills
   * from the front, and none is given while MAX_ROOM_HOLDERS units already use the room of the street.
   * The two searches differ on purpose; play depends on each of them.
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

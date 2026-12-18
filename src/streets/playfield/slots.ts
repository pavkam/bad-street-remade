import type { UnitPlaces } from '../../units/index.js';
import type { Pose } from '../../units/shared/pose-sheet.js';
import { Interruption, type Slot } from '../../units/state.js';
import { BoundaryMode, Facing, UnitDirection } from '../../units/facing.js';
import {
  isSize,
  SIZE_MEASURES,
  type Standing,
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

/** The slot the player stands in: the first, which no other unit takes. */
export const PLAYER_SLOT = 0;

/** The street has room for this many units that use it; a spawn waits otherwise. */
export const MAX_ROOM_HOLDERS = 2;

/**
 * The record of a place nobody stands in yet, which is also what a unit that comes in starts from:
 * still, unstruck, free to be interrupted, and seen in `pose` (the first of its kind).
 */
function freshRecord(index: number, pose: Pose | undefined): Slot {
  return {
    index,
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
    // The player's record, once the place is taken (`renew`).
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

/** The five slots, the allocation and timeout rules over them, and the values units share. */
export class Slots implements UnitPlaces {
  constructor() {
    this.items = Array.from({ length: SLOT_COUNT }, (_, index) => freshRecord(index, undefined));

    for (const slot of this.items) {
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

  /** When each unit came in: one that came later counts higher. */
  private readonly arrivals = new WeakMap<Slot, number>();
  private arrived = 0;

  /**
   * A unit comes into a free place: it gets a record of its own, seen in `pose`, the first of its kind,
   * and partnered with the player. Whoever still holds the record of the unit that stood there before
   * (its partner, the gauge that followed it) keeps what that unit left.
   */
  renew(place: Slot, pose: Pose | undefined): Slot {
    const record = freshRecord(place.index, pose);

    this.items[place.index] = record;
    record.partner = this.player;
    this.arrivals.set(record, ++this.arrived);

    return record;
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
   * The player's record, in the first slot (`PLAYER_SLOT`). It stays when the player is gone: the
   * camera and the enemies still look where he was, and a reader that needs him there tests the role first.
   */
  get player(): Slot {
    return this.at(PLAYER_SLOT);
  }

  /** Every slot, free or not, from the highest down. */
  *allSlots(): Generator<Slot> {
    for (let index = SLOT_COUNT - 1; index >= 0; index--) {
      yield this.at(index);
    }
  }

  /** Everyone in the street, in the order they came in. */
  present(): Slot[] {
    const arrival = (slot: Slot): number => this.arrivals.get(slot) ?? 0;

    return this.items
      .filter((slot) => slot.role !== undefined)
      .sort((first, second) => arrival(first) - arrival(second) || first.index - second.index);
  }

  /**
   * Everyone in the street, in the order of play: the others from the newest to the oldest, then the
   * player. The one place that states the order; every walk over the units goes through it. It walks
   * those who are here when it starts: one that leaves before its turn is passed over, and one that
   * comes in during the walk (a thing another unit throws) waits for the next walk.
   */
  *inUse(): Generator<Slot> {
    const { player } = this;
    const others = this.present()
      .filter((slot) => slot !== player)
      .reverse();

    for (const slot of [...others, player]) {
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
   * Shows the selected pose of every unit whose pose changed, and clears its change mark.
   */
  showSelectedPoses(): void {
    for (const slot of this.inUse()) {
      if (slot.poseChanged) {
        slot.shownPose = slot.selectedPose;
      }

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

  /** The highest free slot, which a unit takes for what it launches (a thrown piece, an arm, a blade). */
  highestFree(): Slot | undefined {
    for (const slot of this.allSlots()) {
      if (slot.role === undefined && slot.index !== PLAYER_SLOT) {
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
   * The place a unit of the street's script takes: the player's own for the player, and for another the
   * lowest free slot (the pool fills from the front). None is given while MAX_ROOM_HOLDERS units
   * already use the room of the street. The two searches differ on purpose; play depends on each of them.
   */
  lowestFreeWithRoom(forPlayer: boolean): Slot | undefined {
    let owners = 0;

    for (const slot of this.allSlots()) {
      if (slot.standing !== undefined && SIZE_MEASURES[slot.standing.size].usesRoom) {
        owners++;
      }
    }

    return owners >= MAX_ROOM_HOLDERS
      ? undefined
      : this.items.find(
          (slot) => slot.role === undefined && (slot.index === PLAYER_SLOT) === forPlayer,
        );
  }
}

import { timeoutSteps, type UnitSpawn } from '../entry.js';
import { SpawnBehavior } from '../../units/action.js';
import type { RoomKeeper, SpawnResult } from '../../units/index.js';
import {
  isSize,
  type RoomRequest,
  SIZE_MEASURES,
  type Standing,
  UnitSize,
  type WhenDenied,
} from '../../units/unit-size.js';
import { bubbleGivesWayTo, StreetRoom } from './room.js';
import { BoundaryMode, headingOf, UnitDirection } from '../../units/facing.js';
import { ActionLock, type Slot } from '../../units/state.js';
import { PLAYER_SLOT, type Slots } from './slots.js';

import { requiredNamed } from '../../utils.js';

import type { Cast } from '../../units/cast.js';
import { firstPoseOf } from '../../units/shared/pose-sheet.js';
import type { UnitRoster } from './roster.js';
import { UnitKind } from '../../units/kinds.js';
import type { Unit } from '../../units/unit.js';

/** The street's answer to a request for room: the standing granted, or none and what a denied spawn does. */
interface RoomOutcome {
  readonly standing: Standing | undefined;
  /** The holders in the way when there is no room. */
  readonly blockers: Slot[];
  /** Whether a denied spawn is dropped from the encounter's schedule or waits for room (see `SIZE_MEASURES`). */
  readonly whenDenied: WhenDenied;
}

/** Lets a unit enter the street: it gives the unit its size and place in the street's room, spawns it into a free slot and releases it. */
export class UnitSpawner implements RoomKeeper {
  /** Who holds what in the street: the room reads the units' standings. */
  readonly room = new StreetRoom(() => this.slots.items);

  constructor(
    private readonly slots: Slots,
    private readonly units: UnitRoster,
    private readonly kinds: Pick<Cast, 'roles' | 'sheets'>,
  ) {}

  /** The unit leaves its place: it holds no standing from here on, so the street's room counts the place free. */
  leaveRoom(slot: Slot): void {
    const standing = slot.standing;

    if (standing === undefined) {
      throw new RangeError('The slot holds no standing');
    }

    // The street's room reads standings: the place is free once the unit holds none.
    slot.standing = undefined;
  }

  /** Gives the unit the requested size, if there is room for it beside the other units (itself aside). */
  changeSize(slot: Slot, request: RoomRequest | undefined): boolean {
    if (request === undefined) {
      throw new RangeError('No size was requested');
    }

    slot.previousStanding = slot.standing;
    const { standing } = this.askForRoom(request, slot);

    if (standing === undefined) {
      return false;
    }

    this.leaveRoom(slot);
    slot.standing = standing;

    if (SIZE_MEASURES[standing.size].hangsAbove === undefined) {
      throw new Error('A size in the street hangs a set height above the street row');
    }

    slot.y = this.slots.groundRowOf(standing);
    slot.poseChanged = true;
    slot.onFloorRow = false;

    return true;
  }

  /**
   * A speech bubble gives way to anything that needs the top row. Only the first such bubble is
   * cleared, and it is cleared before anyone knows whether the request will succeed.
   */
  bubbleGivesWay(size: UnitSize): void {
    if (!bubbleGivesWayTo(size)) {
      return;
    }

    for (const slot of this.slots.inUse()) {
      if (!isSize(slot.standing, UnitSize.Bubble)) {
        continue;
      }

      this.leaveRoom(slot);
      this.slots.free(slot);
      break;
    }
  }

  /**
   * Where the street has room for the requested size beside the units now (`StreetRoom.ask`), after a
   * speech bubble has given way. A spawn that finds no room is dropped when its size is a walker (an
   * ordinary or tall enemy: the encounter goes on without it) and waits for room when it is not (the
   * motorcyclist, a prop, a bubble); `SIZE_MEASURES` says which, with the reason. In practice
   * spawns are dropped only while the motorcyclist holds the street.
   */
  askForRoom(request: RoomRequest, replacing?: Slot): RoomOutcome {
    this.bubbleGivesWay(request.size);
    const { standing, blockers } = this.room.ask(request, replacing);

    return { standing, blockers, whenDenied: SIZE_MEASURES[request.size].whenDenied };
  }

  clearSlots(): void {
    this.units.clear();

    for (const slot of this.slots.allSlots()) {
      this.slots.free(slot);
      slot.motion.framesLeft = undefined;
      slot.motion.fraction = 0;
      slot.x = 0;
    }
  }

  startUnit(slot: Slot, behavior: SpawnBehavior): Unit {
    slot.direction = UnitDirection.Right;
    slot.timeout.passed = false;
    slot.shownFrame.framesLeft = 0;
    slot.shownFrame.justStarted = false;
    slot.selectedPose = undefined;
    slot.poseChanged = false;
    const created = this.units.of(slot);

    // A new unit starts with the player as its partner.
    created.takePartner(this.slots.player);
    created.initializeBehavior(behavior);

    return created;
  }

  /**
   * A unit makes another, which takes the highest free place; none when every place is taken or the
   * street has no room for it.
   */
  launch(spawn: UnitSpawn, behavior: SpawnBehavior): Unit | undefined {
    const place = this.slots.highestFree();

    if (place === undefined || this.spawn(place, spawn, behavior) !== 'spawned') {
      return undefined;
    }

    return this.units.of(this.slots.at(place.index));
  }

  /**
   * A unit comes into the free place `place`. It gets a record of its own there (`Slots.renew`):
   * what the unit before it left in the place is not its to take.
   */
  spawn(
    place: Slot,
    spawn: UnitSpawn,
    behavior: SpawnBehavior = SpawnBehavior.Default,
  ): SpawnResult {
    const { role } = spawn;

    if (place.standing !== undefined) {
      throw new RangeError(
        `Slot ${String(place.index)} holds a unit; a spawn takes a free slot (the pool's searches)`,
      );
    }

    // The first slot (PLAYER_SLOT) is the player's, and only his.
    if ((role === UnitKind.Player) !== (place.index === PLAYER_SLOT)) {
      throw new RangeError(
        `The player, and only the player, spawns into the first slot (slot ${String(PLAYER_SLOT)}): a ${role} cannot take slot ${String(place.index)}.`,
      );
    }

    const { size, sheet } = requiredNamed(this.kinds.roles, role);
    const { standing, whenDenied } = this.askForRoom({ size });

    if (standing === undefined) {
      return whenDenied === 'waits' ? 'retry' : 'dropped';
    }

    const slot = this.slots.renew(place, firstPoseOf(this.kinds.sheets.poses[sheet]));

    slot.health = spawn.health;
    slot.spawn = spawn;
    slot.role = role;

    slot.standing = standing;
    slot.previousStanding = standing;

    if (standing.size === UnitSize.Prop) {
      slot.doubledLines = true;
    }

    this.resetMotionAndFrames(slot, standing);
    this.placeAtEntry(this.startUnit(slot, behavior), spawn, standing);

    return 'spawned';
  }

  /** A new unit starts still, undrawn and without a target; props and bubbles act at once. */
  private resetMotionAndFrames(slot: Slot, standing: Standing): void {
    slot.onFloorRow = false;
    slot.horizontalDelta = 0;
    slot.offscreenSide = undefined;
    slot.boundaryMode = BoundaryMode.Returning;
    slot.poseChanged = false;
    slot.selectedPose = undefined;
    slot.motion.framesLeft = undefined;
    slot.target = undefined;
    slot.actionLockTicks = isSize(standing, UnitSize.Prop, UnitSize.Bubble)
      ? ActionLock.Prop
      : ActionLock.None;
  }

  /** Puts the unit at its entry point, facing the way it walks in, on the row of its lane. */
  private placeAtEntry(unit: Unit, spawn: UnitSpawn, standing: Standing): void {
    const { x, facing } = spawn.entry;
    const row = this.slots.groundRowOf(standing);
    const slot = unit.state;

    slot.timeout.stepsLeft =
      spawn.timeoutFrames === undefined ? undefined : timeoutSteps(spawn.timeoutFrames);
    slot.direction = headingOf(facing);
    slot.seen.groundRow = row;
    unit.appearAt({ x, y: row, facing });
  }
}

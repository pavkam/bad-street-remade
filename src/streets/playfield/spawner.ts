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
import { BoundaryMode, headingOf } from '../../units/facing.js';
import { ActionLock, newUnitState, type UnitState } from '../../units/state.js';
import { MAX_ROOM_HOLDERS, type StreetUnits } from './street-units.js';

import { requiredNamed } from '../../utils.js';

import type { Cast } from '../../units/cast.js';
import { firstPoseOf } from '../../units/shared/pose-sheet.js';
import { UnitKind } from '../../units/kinds.js';
import type { Unit } from '../../units/unit.js';

/** The street's answer to a request for room: the standing granted, or none and what a denied spawn does. */
interface RoomOutcome {
  readonly standing: Standing | undefined;
  /** The holders in the way when there is no room. */
  readonly blockers: UnitState[];
  /** Whether a denied spawn is dropped from the encounter's schedule or waits for room (see `SIZE_MEASURES`). */
  readonly whenDenied: WhenDenied;
}

/** Lets a unit come into the street: it gives the unit its size and place in the street's room, a state of its own and its first action. */
export class UnitSpawner implements RoomKeeper {
  /** Who holds what in the street: the room reads the units' standings. */
  readonly room = new StreetRoom(() => [...this.units.inPlay()].map(({ state }) => state));

  constructor(
    private readonly units: StreetUnits,
    private readonly kinds: Pick<Cast, 'roles' | 'sheets'>,
  ) {}

  /** The unit leaves its place: it holds no standing from here on, so the street's room counts the place free. */
  leaveRoom(state: UnitState): void {
    const standing = state.standing;

    if (standing === undefined) {
      throw new RangeError('The unit holds no standing');
    }

    // The street's room reads standings: the place is free once the unit holds none.
    state.standing = undefined;
  }

  /** Gives the unit the requested size, if there is room for it beside the other units (itself aside). */
  changeSize(state: UnitState, request: RoomRequest | undefined): boolean {
    if (request === undefined) {
      throw new RangeError('No size was requested');
    }

    state.previousStanding = state.standing;
    const { standing } = this.askForRoom(request, state);

    if (standing === undefined) {
      return false;
    }

    this.leaveRoom(state);
    state.standing = standing;

    if (SIZE_MEASURES[standing.size].hangsAbove === undefined) {
      throw new Error('A size in the street hangs a set height above the street row');
    }

    state.y = this.units.groundRowOf(standing);
    state.poseChanged = true;
    state.onFloorRow = false;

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

    for (const { state } of this.units.inPlay()) {
      if (!isSize(state.standing, UnitSize.Bubble)) {
        continue;
      }

      this.leaveRoom(state);
      this.units.leave(state);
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
  askForRoom(request: RoomRequest, replacing?: UnitState): RoomOutcome {
    this.bubbleGivesWay(request.size);
    const { standing, blockers } = this.room.ask(request, replacing);

    return { standing, blockers, whenDenied: SIZE_MEASURES[request.size].whenDenied };
  }

  /**
   * A unit of the street's script comes in. 'retry' while the street's room is all in use, while the
   * street is full, or when the unit's size waits for room.
   */
  enter(spawn: UnitSpawn, behavior: SpawnBehavior = SpawnBehavior.Default): SpawnResult {
    if (this.units.roomHolders() >= MAX_ROOM_HOLDERS || !this.units.hasPlaceFor(spawn.role)) {
      return 'retry';
    }

    return this.spawn(spawn, behavior);
  }

  /** A unit makes another; none when the street is full or has no room for it. */
  launch(spawn: UnitSpawn, behavior: SpawnBehavior): Unit | undefined {
    if (!this.units.hasPlaceFor(spawn.role)) {
      return undefined;
    }

    const made = this.bring(spawn, behavior);

    return typeof made === 'string' ? undefined : made;
  }

  /** A unit comes in, wherever the street has room for its size; the street must not be full. */
  spawn(spawn: UnitSpawn, behavior: SpawnBehavior = SpawnBehavior.Default): SpawnResult {
    if (!this.units.hasPlaceFor(spawn.role)) {
      throw new RangeError(`The street is full: a ${spawn.role} cannot come in`);
    }

    const made = this.bring(spawn, behavior);

    return typeof made === 'string' ? made : 'spawned';
  }

  /**
   * Brings a unit in if the street has room for its size. It starts from a state of its own, seen in
   * the first pose of its kind and partnered with the player; nothing of a unit that was here before
   * is its to take.
   */
  private bring(spawn: UnitSpawn, behavior: SpawnBehavior): Unit | 'dropped' | 'retry' {
    const { role } = spawn;
    const { size, sheet } = requiredNamed(this.kinds.roles, role);
    const { standing, whenDenied } = this.askForRoom({ size });

    if (standing === undefined) {
      return whenDenied === 'waits' ? 'retry' : 'dropped';
    }

    const state = newUnitState(firstPoseOf(this.kinds.sheets.poses[sheet]));

    state.health = spawn.health;
    state.spawn = spawn;
    state.role = role;
    state.standing = standing;
    state.previousStanding = standing;
    state.motion.framesLeft = undefined;
    state.boundaryMode = BoundaryMode.Returning;
    // Props and bubbles wait one update before they count as having acted.
    state.actionLockTicks = isSize(standing, UnitSize.Prop, UnitSize.Bubble)
      ? ActionLock.Prop
      : ActionLock.None;

    state.partner = role === UnitKind.Player ? state : this.units.player;

    const unit = this.units.admit(state);

    unit.takePartner(this.units.player);
    unit.initializeBehavior(behavior);
    this.placeAtEntry(unit, spawn, standing);

    return unit;
  }

  /** Puts the unit at its entry point, facing the way it walks in, on the row of its lane. */
  private placeAtEntry(unit: Unit, spawn: UnitSpawn, standing: Standing): void {
    const { x, facing } = spawn.entry;
    const row = this.units.groundRowOf(standing);
    const state = unit.state;

    state.timeout.stepsLeft =
      spawn.timeoutMilliseconds === undefined ? undefined : timeoutSteps(spawn.timeoutMilliseconds);
    state.direction = headingOf(facing);
    state.seen.groundRow = row;
    unit.appearAt({ x, y: row, facing });
  }
}

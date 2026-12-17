import { type ActorSpawn, timeoutSteps } from '../entry.js';
import { SpawnBehavior } from '../../units/action.js';
import {
  ActorSize,
  isSize,
  SIZE_MEASURES,
  type Standing,
  type WhenDenied,
} from '../../units/actor-size.js';
import { bubbleGivesWayTo, type RoomRequest, StreetRoom } from './room.js';
import { ActorDirection, BoundaryMode, headingOf } from '../../units/facing.js';
import { ActionLock, type Slot } from '../../units/state.js';
import { PLAYER_SLOT, type Slots } from './slots.js';

import { requiredNamed } from '../../utils.js';

import type { RoleDefinition } from '../../units/cast.js';
import type { ActorRoster } from './roster.js';
import { ActorKind } from '../../units/kinds.js';

/** The street's answer to a request for room: the standing granted, or none and what a denied spawn does. */
interface RoomOutcome {
  readonly standing: Standing | undefined;
  /** The holders in the way when there is no room. */
  readonly blockers: Slot[];
  /** Whether a denied spawn is dropped from the encounter's schedule or waits for room (see `SIZE_MEASURES`). */
  readonly whenDenied: WhenDenied;
}

/**
 * What a spawn did: 'spawned' an actor; 'dropped' the request (its size is one that is dropped when
 * there is no room: the street's script goes on); or must 'retry'
 * (there is no room yet and the size waits for it: the script waits).
 */
export type SpawnResult = 'spawned' | 'dropped' | 'retry';

/** Lets an actor enter the street: it gives the actor its size and place in the street's room, spawns it into a free slot and releases it. */
export class ActorSpawner {
  /** Who holds what in the street: the room reads the actors' standings. */
  readonly room = new StreetRoom(() => this.slots.items);

  constructor(
    private readonly slots: Slots,
    private readonly actors: ActorRoster,
    private readonly roles: Readonly<Record<ActorKind, RoleDefinition>>,
  ) {}

  /** The actor leaves its place: it holds no standing from here on, so the street's room counts the place free. */
  leaveRoom(slot: Slot): void {
    const standing = slot.standing;

    if (standing === undefined) {
      throw new RangeError('The slot holds no standing');
    }

    // The street's room reads standings: the place is free once the actor holds none.
    slot.standing = undefined;
  }

  /** Gives the actor the requested size, if there is room for it beside the other actors (itself aside). */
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
  bubbleGivesWay(size: ActorSize): void {
    if (!bubbleGivesWayTo(size)) {
      return;
    }

    for (const slot of this.slots.inUse()) {
      if (!isSize(slot.standing, ActorSize.Bubble)) {
        continue;
      }

      this.leaveRoom(slot);
      this.slots.free(slot);
      break;
    }
  }

  /**
   * Where the street has room for the requested size beside the actors now (`StreetRoom.ask`), after a
   * speech bubble has given way. A spawn that finds no room is dropped when its size is a walker (an
   * ordinary or tall enemy: the encounter goes on without it) and waits for room when it is not (the
   * motorcyclist, a prop, a bubble); `SIZE_MEASURES` says which, with the reason. Measured on the 88 recorded
   * plays: 36 spawns are dropped, every one while the motorcyclist holds the street (28 ordinary, 8 tall).
   */
  askForRoom(request: RoomRequest, replacing?: Slot): RoomOutcome {
    this.bubbleGivesWay(request.size);
    const { standing, blockers } = this.room.ask(request, replacing);

    return { standing, blockers, whenDenied: SIZE_MEASURES[request.size].whenDenied };
  }

  clearSlots(): void {
    this.actors.clear();

    for (const slot of this.slots.allSlots()) {
      this.slots.free(slot);
      slot.motion.framesLeft = undefined;
      slot.motion.fraction = 0;
      slot.x = 0;
    }
  }

  startActor(slot: Slot, behavior: SpawnBehavior): void {
    this.actors.release(slot.index);

    slot.direction = ActorDirection.Right;
    slot.timeout.passed = false;
    slot.shownFrame.framesLeft = 0;
    slot.shownFrame.justStarted = false;
    slot.selectedPose = undefined;
    slot.poseChanged = false;
    const created = this.actors.of(slot);

    // A new actor starts with the player as its partner.
    created.takePartner(this.slots.player);
    created.initializeBehavior(behavior);
  }

  spawn(
    slot: Slot,
    spawn: ActorSpawn,
    behavior: SpawnBehavior = SpawnBehavior.Default,
  ): SpawnResult {
    const { role } = spawn;

    if (slot.standing !== undefined) {
      throw new RangeError(
        `Slot ${String(slot.index)} holds an actor; a spawn takes a free slot (the pool's searches)`,
      );
    }

    slot.health = spawn.health;

    // The player only ever stands in the first slot (PLAYER_SLOT). Another actor may take that slot
    // while no player lives, so the reverse is not checked.
    if (role === ActorKind.Player && slot.index !== PLAYER_SLOT) {
      throw new RangeError(
        `The player spawns into the first slot (slot ${String(PLAYER_SLOT)}) only, not slot ${String(slot.index)}.`,
      );
    }

    const { standing, whenDenied } = this.askForRoom({
      size: requiredNamed(this.roles, role).size,
    });

    if (standing === undefined) {
      return whenDenied === 'waits' ? 'retry' : 'dropped';
    }

    slot.spawn = spawn;
    slot.role = role;

    slot.standing = standing;
    slot.previousStanding = standing;

    if (standing.size === ActorSize.Prop) {
      slot.doubledLines = true;
    }

    this.resetMotionAndFrames(slot, standing);
    this.startActor(slot, behavior);
    this.placeAtEntry(slot, spawn, standing);

    return 'spawned';
  }

  /** A new actor starts still, undrawn and without a target; props and bubbles act at once. */
  private resetMotionAndFrames(slot: Slot, standing: Standing): void {
    slot.onFloorRow = false;
    slot.horizontalDelta = 0;
    slot.offscreenSide = undefined;
    slot.boundaryMode = BoundaryMode.Returning;
    slot.poseChanged = false;
    slot.selectedPose = undefined;
    slot.motion.framesLeft = undefined;
    slot.target = undefined;
    slot.actionLockTicks = isSize(standing, ActorSize.Prop, ActorSize.Bubble)
      ? ActionLock.Prop
      : ActionLock.None;
  }

  /** Puts the actor at its entry point, facing the way it walks in, on the row of its lane. */
  private placeAtEntry(slot: Slot, spawn: ActorSpawn, standing: Standing): void {
    const { x, facing } = spawn.entry;
    const row = this.slots.groundRowOf(standing);

    slot.timeout.stepsLeft =
      spawn.timeoutFrames === undefined ? undefined : timeoutSteps(spawn.timeoutFrames);
    slot.x = x;
    slot.facing = facing;
    slot.seen.facing = facing;
    slot.direction = headingOf(facing);
    slot.y = row;
    slot.seen.groundRow = row;
  }
}

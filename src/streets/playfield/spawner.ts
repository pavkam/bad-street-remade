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

import type { RoleDefinition } from '../../units/cast.js';
import type { UnitRoster } from './roster.js';
import { UnitKind } from '../../units/kinds.js';
import {
  cut,
  lastOccupantOf,
  note,
  occupantOf,
  partnerOccupantOf,
  PLAYER_TOKEN,
  stampArrival,
  targetOccupantOf,
} from '../../spike.js';
import { HoldState } from '../../combat/hold.js';
import { Interruption } from '../../units/state.js';
import { Facing } from '../../units/facing.js';
import { geometryOf } from '../../units/geometry.js';
import { RULE_GRID_UNITS, worldCoordinate } from '../../units/world.js';

/** What a unit is seen as where it enters: its own place, not the last occupant's (spike). */
export function seeAtEntry(slot: Slot, how: string | undefined): void {
  const grid = RULE_GRID_UNITS;

  if (slot.standing === undefined) {
    return;
  }

  let x = grid * Math.floor(slot.x / grid);

  if (slot.seen.facing === Facing.Left) {
    x += SIZE_MEASURES[slot.standing.size].width - geometryOf(slot.seen.pose).anchor;
  }

  const projectedX = worldCoordinate(x);

  if (how !== undefined && slot.seen.projectedX !== projectedX) {
    note(how + ': is seen where the last occupant of its place was');
  }

  if (how !== undefined && slot.seen.height !== slot.y) {
    note(how + ': is seen at the height of the last occupant of its place');
  }

  if (cut('seen')) {
    slot.seen.projectedX = projectedX;
    slot.seen.height = slot.y;
  }
}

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
    private readonly roles: Readonly<Record<UnitKind, RoleDefinition>>,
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
   * motorcyclist, a prop, a bubble); `SIZE_MEASURES` says which, with the reason. Measured on the 88 recorded
   * plays: 36 spawns are dropped, every one while the motorcyclist holds the street (28 ordinary, 8 tall).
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

  startUnit(slot: Slot, behavior: SpawnBehavior): void {
    this.units.release(slot.index);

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
  }

  spawn(
    slot: Slot,
    spawn: UnitSpawn,
    behavior: SpawnBehavior = SpawnBehavior.Default,
  ): SpawnResult {
    const { role } = spawn;

    if (slot.standing !== undefined) {
      throw new RangeError(
        `Slot ${String(slot.index)} holds a unit; a spawn takes a free slot (the pool's searches)`,
      );
    }

    slot.health = spawn.health;

    // The player only ever stands in the first slot (PLAYER_SLOT). Another unit may take that slot
    // while no player lives, so the reverse is not checked.
    if (role === UnitKind.Player && slot.index !== PLAYER_SLOT) {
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

    this.spikeEntry(slot, role);
    slot.spawn = spawn;
    slot.role = role;

    slot.standing = standing;
    slot.previousStanding = standing;

    if (standing.size === UnitSize.Prop) {
      slot.doubledLines = true;
    }

    this.resetMotionAndFrames(slot, standing);
    this.startUnit(slot, behavior);
    this.placeAtEntry(slot, spawn, standing);
    seeAtEntry(slot, undefined);

    return 'spawned';
  }

  /** Spike: counts what a new unit would take from the last occupant, and cuts what is asked. */
  private spikeEntry(slot: Slot, role: UnitKind): void {
    note('entry');

    if (slot.index === PLAYER_SLOT && role !== UnitKind.Player) {
      note('entry: a unit that is not the player takes the first place');
    }

    if (slot.shownPose !== undefined) {
      note('entry: wears the last shown pose of its place');
    }

    if (slot.seen.pose !== undefined) {
      note('entry: is seen in the last seen pose of its place');
    }

    if (slot.motion.speed !== 0) {
      note('entry: takes over a speed');
    }

    if (slot.motion.fraction !== 0) {
      note('entry: takes over a fraction of x');
    }

    if (slot.holdState !== HoldState.Released) {
      note('entry: takes over a hold state');
    }

    if (slot.actionMode !== Interruption.ByAnything) {
      note('entry: takes over an action mode');
    }

    if (slot.blow.by !== undefined) {
      note('entry: takes over a blow');
    }

    if (!slot.doubledLines) {
      note('entry: takes over single lines');
    }

    const last = lastOccupantOf.get(slot);

    if (cut('links') && last !== undefined && last !== PLAYER_TOKEN) {
      // Whoever was linked to the unit that left keeps what it left, not the newcomer.
      const ghost: Slot = {
        ...slot,
        index: -1,
        role: undefined,
        standing: undefined,
        seen: { ...slot.seen },
        motion: { ...slot.motion },
        blow: { ...slot.blow },
        timeout: { ...slot.timeout },
        shownFrame: { ...slot.shownFrame },
      };

      for (const other of this.slots.items) {
        if (other.partner === slot && partnerOccupantOf.get(other) === last) {
          other.partner = ghost;
        }

        if (other.target === slot && targetOccupantOf.get(other) === last) {
          other.target = ghost;
        }
      }
    }

    const occupant = role === UnitKind.Player ? PLAYER_TOKEN : { role };

    occupantOf.set(slot, occupant);
    lastOccupantOf.set(slot, occupant);

    const enemy = role !== UnitKind.Player;

    if (enemy) {
      stampArrival(slot);
    }

    if (cut('shown-all')) {
      slot.shownPose = this.units.spikeFirstPose(requiredNamed(this.roles, role).sheet);
    }

    if (cut('seenpose-all')) {
      slot.seen.pose = this.units.spikeFirstPose(requiredNamed(this.roles, role).sheet);
    }

    if (cut('pose') || cut('shown') || (enemy && cut('shown-e'))) {
      slot.shownPose = undefined;
    }

    if (cut('pose') || cut('seenpose') || (enemy && cut('seenpose-e'))) {
      slot.seen.pose = undefined;
    }

    if (enemy && cut('seenpose-own')) {
      slot.seen.pose = this.units.spikeFirstPose(requiredNamed(this.roles, role).sheet);
    }

    if (enemy && cut('shown-own')) {
      slot.shownPose = this.units.spikeFirstPose(requiredNamed(this.roles, role).sheet);
    }

    if (cut('motion') || cut('speed')) {
      slot.motion.speed = 0;
    }

    if (cut('motion') || cut('fraction')) {
      slot.motion.fraction = 0;
    }

    if (cut('state')) {
      slot.holdState = HoldState.Released;
      slot.actionMode = Interruption.ByAnything;
      slot.blow = {
        by: undefined,
        anchorShift: 0,
        strikerAnchorX: 0,
        direction: UnitDirection.Right,
      };
      slot.doubledLines = true;
    }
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
  private placeAtEntry(slot: Slot, spawn: UnitSpawn, standing: Standing): void {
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

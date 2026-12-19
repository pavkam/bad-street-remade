import type { SpawnBehavior } from '../units/action.js';
import type { Cast } from './cast.js';
import { timeoutSteps } from './street-units.js';
import type { UnitSpawn } from '../units/entry.js';
import { BoundaryMode, Facing, headingOf } from '../units/facing.js';
import { UnitKind } from '../units/kinds.js';
import { firstPoseOf } from '../units/shared/pose-sheet.js';
import {
  ActionLock,
  heldWidth,
  Interruption,
  newUnitState,
  type UnitState,
} from '../units/state.js';
import type { Unit } from '../units/unit.js';
import {
  groundRowOf,
  isSize,
  type Place,
  sharesPlaces,
  SIZE_MEASURES,
  type SizeRequest,
  type Standing,
  standingOf,
  UnitSize,
  validateSize,
  type WhenDenied,
} from '../units/unit-size.js';
import { PLACES, validateWorldX, worldCoordinate, wrapPage } from '../geometry.js';
import {
  ok,
  requiredNamed,
  validateArray,
  validateInteger,
  validateMethods,
  validateObject,
} from '../utils.js';
import type { UnitPlay } from '../units/index.js';
import type { StreetUnits } from './index.js';

/** Try the preferred place first. Return the standing or the distinct holders blocking both attempts. */
export function findStanding<T extends { readonly standing: Standing | undefined }>(
  holders: readonly T[],
  request: SizeRequest,
  replacing?: T,
): { standing: Standing | undefined; blockers: T[] } {
  validateArray(holders, 'holders');
  validateRequest(request, replacing);

  for (const holder of holders) {
    validateObject(holder, 'holder');

    const { standing } = holder;

    if (standing !== undefined) {
      validateObject(standing, 'standing');
      validateSize(standing.size);

      if (standing.place !== undefined) {
        validateInteger(standing.place, 'standing.place', 0, PLACES.length - 1);
      }

      if ((SIZE_MEASURES[standing.size].places === 1) !== (standing.place !== undefined)) {
        throw new RangeError('The standing does not match the number of places this size occupies');
      }
    }
  }

  const { size, prefer = PLACES[0] } = request;
  const attempts: (Place | undefined)[] =
    SIZE_MEASURES[size].places === 1
      ? [prefer, ...PLACES.filter((place) => place !== prefer)]
      : [undefined];
  const blockers = new Set<T>();

  for (const place of attempts) {
    const wanted = standingOf(size, place);
    let free = true;

    for (const holder of holders) {
      if (holder !== replacing && holder.standing && overlap(wanted, holder.standing)) {
        blockers.add(holder);
        free = false;
      }
    }

    if (free) {
      return { standing: wanted, blockers: [] };
    }
  }

  return { standing: undefined, blockers: [...blockers] };
}

/**
 * Determine a unit's standing. The first bubble gives way to a tall or wide arrival
 * even if another unit ultimately blocks it.
 */
export function placeUnit(
  units: Pick<StreetUnits, 'inPlay' | 'leave'>,
  request: SizeRequest,
  replacing?: UnitState,
): { standing: Standing | undefined; blockers: UnitState[]; whenDenied: WhenDenied } {
  validateMethods(units, 'units', 'inPlay', 'leave');
  validateRequest(request, replacing);

  const { topRow, whenDenied } = SIZE_MEASURES[request.size];
  const active = [...units.inPlay()];

  if (request.size === UnitSize.Prop) {
    const owner = active.find((unit) => unit.weapon);

    if (owner) {
      return { standing: undefined, blockers: [owner.state], whenDenied };
    }
  }

  const holders = active.map(({ state }) => state);

  if (topRow !== 'none') {
    const bubble = holders.find(({ standing }) => isSize(standing, UnitSize.Bubble));

    if (bubble) {
      units.leave(bubble);
    }
  }

  return { ...findStanding(holders, request, replacing), whenDenied };
}

/** Claim the new space before changing size. Refused changes still remember the previous standing. */
export function changeSize(
  units: StreetUnits,
  state: UnitState,
  size: SizeRequest | 'previous',
): boolean {
  validateObject(state, 'state');

  const prior = state.previousStanding;
  const request = size === 'previous' ? prior && { size: prior.size, prefer: prior.place } : size;

  if (!request) {
    throw new RangeError('No size was requested');
  }

  const previous = currentStanding(state);
  const { standing } = placeUnit(units, request, state);

  // Even a refused change remembers which standing to restore.
  state.previousStanding = previous;

  if (!standing) {
    return false;
  }

  // A bubble may have surrendered its own standing during the request.
  currentStanding(state);
  state.standing = standing;
  ok(
    SIZE_MEASURES[standing.size].hangsAbove !== undefined,
    'A size in the street hangs a set height above the street row',
  );
  state.y = groundRowOf(standing);
  state.poseChanged = true;
  state.onFloorRow = false;

  return true;
}

/** Place an arrival and initialize its starting action. */
export function bring(
  units: StreetUnits,
  kinds: Cast['kinds'],
  spawn: UnitSpawn,
  behavior: SpawnBehavior,
): Unit | 'dropped' | 'retry' {
  const { role, entry, timeoutMilliseconds } = spawn;
  const {
    attributes: { size },
    poses,
  } = requiredNamed(kinds, role);
  const { standing, whenDenied } = placeUnit(units, { size });

  if (!standing) {
    return whenDenied === 'waits' ? 'retry' : 'dropped';
  }

  const state = newUnitState(firstPoseOf(poses));

  state.health = spawn.health;
  state.role = role;
  state.standing = standing;
  state.previousStanding = standing;
  state.motion.framesLeft = undefined;
  state.boundaryMode = BoundaryMode.Returning;
  // Props and bubbles wait one update before they count as having acted.
  state.actionLockTicks = isSize(standing, UnitSize.Prop, UnitSize.Bubble)
    ? ActionLock.Prop
    : ActionLock.None;
  state.partner = role === UnitKind.Player ? state : units.player;

  const unit = units.admit(state);

  units.origins.set(state, spawn);
  unit.takePartner(units.player);
  unit.initializeBehavior(behavior);
  state.timeout.stepsLeft =
    timeoutMilliseconds === undefined ? undefined : timeoutSteps(timeoutMilliseconds);
  state.direction = headingOf(entry.facing);
  state.seen.groundRow = groundRowOf(standing);
  unit.appearAt({ x: entry.x, y: state.seen.groundRow, facing: entry.facing });

  return unit;
}

/** Position a companion relative to the actor that requested the move. */
export function positionCompanion(
  actor: Unit,
  made: Unit,
  move: Parameters<UnitPlay['launch']>[1],
): void {
  const created = made.state;

  created.actionMode = Interruption.ByNothing;
  created.actionLockTicks = ActionLock.MadeByUnit;
  created.direction = actor.state.direction;
  actor.becomePartnerOf(made);
  created.motion.framesLeft = actor.state.motion.framesLeft;
  created.motion.speed = actor.state.motion.speed;
  const facing = move.inheritFacing ? actor.state.facing : Facing.Right;
  // Facing left, the thrown thing is placed from the thrower's far edge back to its own far edge.
  const offset =
    facing === Facing.Right
      ? move.xOffset
      : heldWidth(actor.state) - move.xOffset - heldWidth(created);

  made.appearAt({
    // The thrown thing appears across the world's seam when its thrower stands within reach of it.
    x: worldCoordinate(actor.state.x + offset),
    // Rows count down the page: one thrown from the bottom row appears at the top (as the ball does, below).
    y: wrapPage(actor.state.y - move.yOffset),
    facing,
  });
}

// Props and players each have their own place. Other sizes can conflict on the floor or above it.
function overlap(first: Standing, second: Standing): boolean {
  const a = SIZE_MEASURES[first.size];
  const b = SIZE_MEASURES[second.size];

  if (!sharesPlaces(first.size) || !sharesPlaces(second.size)) {
    return first.size === second.size;
  }

  const same = first.place === second.place;
  const floor =
    a.places > 0 &&
    b.places > 0 &&
    (same || a.places === PLACES.length || b.places === PLACES.length);
  const top =
    a.topRow !== 'none' &&
    b.topRow !== 'none' &&
    (same || a.topRow === 'both places' || b.topRow === 'both places');

  return floor || top;
}

function validateRequest(request: SizeRequest, replacing?: object): void {
  validateObject(request, 'request');

  if (replacing !== undefined) {
    validateObject(replacing, 'replacing');
  }

  validateSize(request.size);

  if (request.prefer !== undefined) {
    validateInteger(request.prefer, 'request.prefer', 0, PLACES.length - 1);
  }
}

/** Check an entrance before it changes the roster. */
export function validateSpawn(spawn: UnitSpawn, behavior: unknown): void {
  validateObject(spawn, 'spawn');
  const { health, entry, timeoutMilliseconds } = spawn;

  validateInteger(health, 'health');
  validateObject(entry, 'entry');
  validateWorldX(entry.x, 'entry.x');
  validateInteger(entry.facing, 'entry.facing', Facing.Right, Facing.Left);

  if (timeoutMilliseconds !== undefined) {
    validateInteger(timeoutMilliseconds, 'timeoutMilliseconds', 1);
  }

  if (typeof behavior !== 'string' || behavior.length === 0) {
    throw new TypeError('behavior must name a starting action');
  }
}

function currentStanding(state: UnitState): Standing {
  if (!state.standing) {
    throw new RangeError('The unit holds no standing');
  }

  return state.standing;
}

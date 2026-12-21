import {
  crossedEdge,
  fromFractions,
  isOffscreen,
  offscreenSide,
  pendingStepDistance,
  playerPosition,
  REENTRY_FROM_LEFT_X,
  REENTRY_FROM_RIGHT_X,
  type Side,
  toFractions,
  worldCoordinate,
  wrapPage,
} from '../geometry.js';
import { BoundaryMode, Facing, headingOf, MotionFrames } from './facing.js';
import { measureFarAnchor, measureNearAnchor } from './geometry.js';
import type { UnitState } from './state.js';
import { isSize, UnitSize } from './unit-size.js';

/** Nothing keeps the unit inside the field: it may go beyond its edges. */
export function roamFreely(state: UnitState): void {
  state.boundaryMode = BoundaryMode.Free;
}

/** The unit may go beyond the edges, and comes back turned round. Every action begins so. */
export function roamAndReturn(state: UnitState): void {
  state.boundaryMode = BoundaryMode.Returning;
}

/** The unit is kept between the edges of the field. */
export function keepInsideStreet(state: UnitState): void {
  state.boundaryMode = BoundaryMode.KeptInside;
}

/**
 * Carry a unit with the camera. The unit traverses the world, but its stored attack
 * anchor wraps within one page.
 */
export function scrollUnitLeft(state: UnitState, distance: number): void {
  state.blow.strikerAnchorX = wrapPage(state.blow.strikerAnchorX - distance);
  state.x = worldCoordinate(state.x - distance);
}

/** Apply a pending step or glide, then resolve street edges using the last displayed facing. */
export function moveUnit(
  state: UnitState,
  movedSincePicture: boolean,
  playerAnchor: number | undefined,
  camera: { requestShakeAtStreetEdge(): void },
): void {
  const previousX = state.x;
  const { horizontalDelta, motion, shownFrame } = state;

  // A nudge replaces one update without consuming any of the glide.
  if (movedSincePicture && horizontalDelta !== 0) {
    state.horizontalDelta = 0;
    state.x = worldCoordinate(state.x + pendingStepDistance(horizontalDelta));
  } else if (motion.framesLeft !== undefined) {
    if (motion.framesLeft !== MotionFrames.Continuous) {
      motion.framesLeft = motion.framesLeft === 0 ? undefined : motion.framesLeft - 1;
    }

    // A held pose covers its full horizontal distance on the first update.
    const delta = shownFrame.justStarted ? motion.speed * shownFrame.framesLeft : 0;
    const position = worldCoordinate(state.x + fromFractions(motion.fraction + delta));

    state.x = Math.floor(position);
    motion.fraction = toFractions(position - state.x);
  } else if (playerAnchor !== undefined) {
    // The player's locked motion also suppresses its boundary check.
    return;
  }

  // Crossing onto the first page defers edge responses until the next update.
  if (isOffscreen(previousX) && !isOffscreen(state.x)) {
    return;
  }

  if (playerAnchor !== undefined) {
    state.x = playerPosition(state.x, playerAnchor);

    return;
  }

  const edge = edgeMet(state);

  if (edge) {
    camera.requestShakeAtStreetEdge();
    face(state, edge === 'right' ? Facing.Left : Facing.Right);
  }

  trackOffscreen(state);
}

/** The edge of the street that stops the unit where it stands, if it is one that the edges keep inside. */
export function edgeMet(state: UnitState): Side | undefined {
  if (state.boundaryMode !== BoundaryMode.KeptInside || isSize(state.standing, UnitSize.Prop)) {
    return undefined;
  }

  return crossedEdge(
    state.x,
    measureNearAnchor(state, state.seen.pose),
    measureFarAnchor(state, state.seen.pose),
  );
}

function trackOffscreen(state: UnitState): void {
  const side = offscreenSide(state.x);

  // The departure side survives changes of boundary mode, until the unit returns.
  if (!side || !state.offscreenSide) {
    state.offscreenSide = side;
  } else if (side !== state.offscreenSide) {
    const fromRight = side === 'right';

    state.x = fromRight ? REENTRY_FROM_RIGHT_X : REENTRY_FROM_LEFT_X;
    face(state, fromRight ? Facing.Left : Facing.Right);

    if (state.boundaryMode === BoundaryMode.Free) {
      state.motion.framesLeft = 0;
      state.motion.fraction = 0;
      state.motion.speed = 0;
    } else if (fromRight) {
      state.offscreenSide = 'left';
    }
  }
}

function face(state: UnitState, facing: Facing): void {
  state.facing = facing;
  state.direction = headingOf(facing);
  state.motion.speed = Math.abs(state.motion.speed) * state.direction;
}

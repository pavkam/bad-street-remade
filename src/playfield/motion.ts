import { isSize, UnitSize } from '../units/unit-size.js';
import { BoundaryMode, Facing, headingOf, MotionFrames } from '../units/facing.js';

import type { StreetShake, StreetUnits, UnitMotion } from './index.js';
import { validateInteger, validateMethods } from '../utils.js';
import {
  fromFractions,
  PAGE_WIDTH,
  pendingStepDistance,
  toFractions,
  worldCoordinate,
  wrapPage,
} from '../units/world.js';

import type { Geometry } from '../units/geometry.js';
import { heldStanding, type UnitState } from '../units/state.js';
import {
  OFFSCREEN_SPLIT_X,
  OPPONENT_RIGHT_EDGE,
  OPPONENT_WRAPPED_LEFT_FROM,
  PLAYER_RIGHT_EDGE,
  PLAYER_WRAPPED_LEFT_FROM,
  REENTRY_FROM_LEFT_X,
  REENTRY_FROM_RIGHT_X,
  STREET_LEFT_EDGE,
} from '../units/landmarks.js';

/** The player's feet are 9 rows above its drawn row in every frame but the first (standing). */
const PLAYER_MOVING_GROUND_OFFSET = 9;

/** Moves every unit each update and keeps it inside the street. */
export function unitMotion(
  units: StreetUnits,
  geometry: Geometry,
  response: Pick<StreetShake, 'requestShakeAtStreetEdge'>,
): UnitMotion {
  validateMethods(units, 'units', 'inPlay');
  validateMethods(
    geometry,
    'geometry',
    'measureNearAnchor',
    'measureFarAnchor',
    'mirrorShift',
    'project',
  );
  validateMethods(response, 'response', 'requestShakeAtStreetEdge');

  return {
    update,
    scrollUnitsLeft,
    advanceHorizontalMotionAndFacing,
    snapshotGeometryAndFacing,
    projectPositions,
  };

  /** One frame's update of every unit: what is seen of it, its step across the street, its projected place. */
  function update(): void {
    if (units.unitsMovedSincePicture) {
      snapshotGeometryAndFacing();
    }

    advanceHorizontalMotionAndFacing();
    units.unitsMovedSincePicture = false;
    projectPositions();
  }

  function scrollUnitsLeft(distance: number): void {
    validateInteger(distance, 'distance');

    for (const { state } of units.inPlay()) {
      // The striker's anchor is a byte (see `Blow.strikerAnchorX`). The unit itself traverses the
      // whole ring: one at the world's left end is carried to the right end by the scroll.
      state.blow.strikerAnchorX = wrapPage(state.blow.strikerAnchorX - distance);
      state.x = worldCoordinate(state.x - distance);
    }
  }

  function setFacing(state: UnitState, mirrored: boolean): void {
    state.facing = mirrored ? Facing.Left : Facing.Right;
    state.direction = headingOf(state.facing);
    state.motion.speed = Math.abs(state.motion.speed) * state.direction;
  }

  /** The fixed-point movement and edge decisions retain their original order. */
  function advanceHorizontalMotionAndFacing(): void {
    for (const { state } of units.inPlay()) {
      const wasOffscreen = state.x >= PAGE_WIDTH;
      const isPlayer = state === units.player;

      // A locked player or a unit that just came on screen skips boundary checks.
      if (!advanceHorizontalPosition(state, isPlayer) || (wasOffscreen && state.x < PAGE_WIDTH)) {
        continue;
      }

      if (isPlayer) {
        keepPlayerInsideStreet(state);
      } else {
        turnOpponentAtStreetEdge(state);
        trackOpponentOffscreen(state);
      }
    }
  }

  function advanceHorizontalPosition(state: UnitState, isPlayer: boolean): boolean {
    const { horizontalDelta, motion, shownFrame } = state;

    // A nudge replaces one movement update without consuming any of the glide.
    if (units.unitsMovedSincePicture && horizontalDelta !== 0) {
      state.horizontalDelta = 0;
      state.x = worldCoordinate(state.x + pendingStepDistance(horizontalDelta));

      return true;
    }

    if (motion.framesLeft === undefined) {
      return !isPlayer;
    }

    if (motion.framesLeft !== MotionFrames.Continuous) {
      motion.framesLeft = motion.framesLeft === 0 ? undefined : motion.framesLeft - 1;
    }

    // The full distance of a held pose is covered on its first update.
    const delta = shownFrame.justStarted ? motion.speed * shownFrame.framesLeft : 0;
    const position = worldCoordinate(state.x + fromFractions(motion.fraction + delta));

    state.x = Math.floor(position);
    motion.fraction = toFractions(position - state.x);

    return true;
  }

  /** The player stays between the street's left limit and its right limit (or wraps back to the start). */
  function keepPlayerInsideStreet(state: UnitState): void {
    const anchor = units.playerAnchorAtSnapshot;
    // The player starts at 460 (past the wrap limit): its first step brings it to the street's left edge.
    const position = worldCoordinate(state.x + anchor);

    if (position < STREET_LEFT_EDGE || position > PLAYER_WRAPPED_LEFT_FROM) {
      state.x = anchor === 0 ? STREET_LEFT_EDGE : 0;
    } else if (position > PLAYER_RIGHT_EDGE) {
      state.x = PLAYER_RIGHT_EDGE - anchor;
    }
  }

  /** An edge-bound opponent whose picture crosses a street edge stops or turns around. */
  function turnOpponentAtStreetEdge(state: UnitState): void {
    const mode = state.boundaryMode;

    if (mode < BoundaryMode.KeptInside || isSize(state.standing, UnitSize.Prop)) {
      return;
    }

    const near = worldCoordinate(state.x + geometry.measureNearAnchor(state, state.seen.pose));

    const outsideLeft = near < STREET_LEFT_EDGE || near >= OPPONENT_WRAPPED_LEFT_FROM;
    const outsideRight =
      !outsideLeft &&
      worldCoordinate(state.x + geometry.measureFarAnchor(state, state.seen.pose)) >=
        OPPONENT_RIGHT_EDGE;

    if (outsideLeft || outsideRight) {
      response.requestShakeAtStreetEdge();
      setFacing(state, outsideRight);
    }
  }

  /**
   * An opponent in the off-screen half remembers which side it left by (`offscreenSide`) and
   * re-enters from the opposite side once it has come back through the far edge. The side is kept
   * apart from the boundary mode: it survives a change of mode while the unit stays off screen.
   */
  function trackOpponentOffscreen(state: UnitState): void {
    if (state.x < PAGE_WIDTH) {
      state.offscreenSide = undefined;

      return;
    }

    const right = state.x >= OFFSCREEN_SPLIT_X;
    const side = right ? 'right' : 'left';

    state.offscreenSide ??= side;

    if (state.offscreenSide === side) {
      return;
    }

    state.x = right ? REENTRY_FROM_RIGHT_X : REENTRY_FROM_LEFT_X;
    setFacing(state, right);

    if (state.boundaryMode === BoundaryMode.Free) {
      state.motion.framesLeft = 0;
      state.motion.fraction = 0;
      state.motion.speed = 0;
    } else if (right) {
      state.offscreenSide = 'left';
    }
  }

  /** First phase of render preparation: snapshot geometry and correct the sprite origin when facing changes. */
  function snapshotGeometryAndFacing(): void {
    for (const { state } of units.inPlay()) {
      const { facing, seen, y } = state;

      seen.height = y;
      // `onFloorRow` is set only for the player standing on the floor row (236), so the ground row is 227.
      seen.groundRow = y - (state.onFloorRow ? PLAYER_MOVING_GROUND_OFFSET : 0);
      seen.pose = state.shownPose;

      if (facing === seen.facing) {
        continue;
      }

      seen.facing = facing;
      // Turning around moves the origin to the other side of the picture.
      const correction = geometry.mirrorShift(heldStanding(state), seen.pose);

      // Turning around at the world's end carries the unit across the seam.
      state.x = worldCoordinate(state.x + (facing === Facing.Left ? -correction : correction));
    }

    units.playerAnchorAtSnapshot = units.player.seen.facing === Facing.Right ? 0 : STREET_LEFT_EDGE;
  }

  function projectPositions(): void {
    for (const { state } of units.inPlay()) {
      state.seen.projectedX = geometry.project(state);
    }
  }
}

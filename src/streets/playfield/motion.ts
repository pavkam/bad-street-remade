import { isSize, UnitSize } from '../../units/unit-size.js';
import { BoundaryMode, Facing, headingOf, MotionFrames } from '../../units/facing.js';

import type { StreetShake } from '../shake.js';
import {
  fromFractions,
  pendingStepDistance,
  toFractions,
  WORLD_WIDTH,
  worldCoordinate,
  wrapPage,
} from '../../units/world.js';

import type { Geometry } from '../../units/geometry.js';
import { heldStanding, type UnitState } from '../../units/state.js';
import type { StreetUnits } from './street-units.js';
import {
  OFFSCREEN_SPLIT_X,
  OPPONENT_RIGHT_EDGE,
  OPPONENT_WRAPPED_LEFT_FROM,
  PLAYER_RIGHT_EDGE,
  PLAYER_WRAPPED_LEFT_FROM,
  REENTRY_FROM_LEFT_X,
  REENTRY_FROM_RIGHT_X,
  STREET_LEFT_EDGE,
} from '../landmarks.js';

// Original motion data measures fractions in 1/256 of a scene coordinate.
const HALF_WORLD_WIDTH = WORLD_WIDTH / 2;
/** The player's feet are 9 rows above its drawn row in every frame but the first (standing). */
const PLAYER_MOVING_GROUND_OFFSET = 9;

/** Moves every unit each update and keeps it inside the street. */
export class UnitMotion {
  constructor(
    private readonly units: StreetUnits,
    private readonly geometry: Geometry,
    private readonly response: Pick<StreetShake, 'requestShakeAtStreetEdge'>,
  ) {}

  /** One frame's update of every unit: what is seen of it, its step across the street, its projected place. */
  update(): void {
    if (this.units.unitsMovedSincePicture) {
      this.snapshotGeometryAndFacing();
    }

    this.advanceHorizontalMotionAndFacing();
    this.units.unitsMovedSincePicture = false;
    this.projectPositions();
  }

  scrollUnitsLeft(distance: number): void {
    for (const { state } of this.units.inPlay()) {
      // The striker's anchor is a byte (see `Blow.strikerAnchorX`). The unit itself traverses the
      // whole ring: one at the world's left end is carried to the right end by the scroll.
      state.blow.strikerAnchorX = wrapPage(state.blow.strikerAnchorX - distance);
      state.x = worldCoordinate(state.x - distance);
    }
  }

  stopHorizontalMotion(state: UnitState): void {
    state.motion.framesLeft = 0;
    state.motion.fraction = 0;
    state.motion.speed = 0;
  }

  setFacing(state: UnitState, mirrored: boolean): void {
    state.facing = mirrored ? Facing.Left : Facing.Right;
    state.direction = headingOf(state.facing);
    state.motion.speed = Math.abs(state.motion.speed) * state.direction;
  }

  /** The fixed-point movement and edge decisions retain their original order. */
  advanceHorizontalMotionAndFacing(): void {
    for (const { state } of this.units.inPlay()) {
      const previousHalf = Math.floor(state.x / HALF_WORLD_WIDTH);
      const isPlayer = state === this.units.player;

      if (!this.advanceHorizontalPosition(state, isPlayer)) {
        continue;
      }

      // Entering the visible half defers boundary responses until the next update.
      if (Math.floor(state.x / HALF_WORLD_WIDTH) !== previousHalf && state.x < HALF_WORLD_WIDTH) {
        continue;
      }

      if (isPlayer) {
        this.keepPlayerInsideStreet(state);
      } else {
        this.turnOpponentAtStreetEdge(state);
        this.trackOpponentOffscreen(state);
      }
    }
  }

  /**
   * Moves the unit by its pending step or by its fixed-point speed. Returns false when the
   * player is mid-way through a locked motion phase, which also skips its boundary checks.
   */
  private advanceHorizontalPosition(state: UnitState, isPlayer: boolean): boolean {
    const delta = state.horizontalDelta;
    const framesLeft = state.motion.framesLeft;

    // A pending step (a nudge from an action or an anchor correction) takes the place of the update's
    // own motion: while units have moved since the last picture and a step is pending, the unit
    // takes the step and its fixed-point motion does not run that update, nor does its motion count
    // down. The step is taken once and cleared.
    if (this.units.unitsMovedSincePicture && delta !== 0) {
      state.horizontalDelta = 0;
      // A unit taking a step at the world's end comes out at the other end of the ring.
      state.x = worldCoordinate(state.x + pendingStepDistance(delta));
    } else if (framesLeft !== undefined) {
      if (framesLeft !== MotionFrames.Continuous) {
        state.motion.framesLeft = framesLeft === 0 ? undefined : framesLeft - 1;
      }

      // RULE: a frame moves its whole distance (speed times hold) in its first update and stands
      // for the rest. No frame of any move table goes as far as half the world (the longest, 45
      // units, is the transformed hit's first spin), so the distance never needs to
      // wrap at half the world.
      const distance = state.shownFrame.justStarted
        ? fromFractions(state.motion.speed * state.shownFrame.framesLeft)
        : 0;
      // An opponent that walks out of the street and round the ring reaches the far side by this wrap.
      const position = worldCoordinate(state.x + fromFractions(state.motion.fraction) + distance);

      state.x = Math.floor(position);
      state.motion.fraction = toFractions(position - state.x);
    } else if (isPlayer) {
      return false;
    }

    return true;
  }

  /** The player stays between the street's left limit and its right limit (or wraps back to the start). */
  private keepPlayerInsideStreet(state: UnitState): void {
    const anchor = this.units.playerAnchorAtSnapshot;
    // The player starts at 460 (past the wrap limit): its first step brings it to the street's left edge.
    const position = worldCoordinate(state.x + anchor);

    if (position < STREET_LEFT_EDGE || position > PLAYER_WRAPPED_LEFT_FROM) {
      state.x = anchor === 0 ? STREET_LEFT_EDGE : 0;
    } else if (position > PLAYER_RIGHT_EDGE) {
      state.x = anchor === 0 ? PLAYER_RIGHT_EDGE : PLAYER_RIGHT_EDGE - anchor;
    }
  }

  /** An edge-bound opponent whose picture crosses a street edge stops or turns around. */
  private turnOpponentAtStreetEdge(state: UnitState): void {
    const mode = state.boundaryMode;

    if (mode < BoundaryMode.KeptInside || isSize(state.standing, UnitSize.Prop)) {
      return;
    }

    const near = worldCoordinate(state.x + this.geometry.measureNearAnchor(state, state.seen.pose));

    const outsideLeft = near < STREET_LEFT_EDGE || near >= OPPONENT_WRAPPED_LEFT_FROM;
    let outsideRight = false;

    if (!outsideLeft) {
      const far = worldCoordinate(state.x + this.geometry.measureFarAnchor(state, state.seen.pose));

      outsideRight = far >= OPPONENT_RIGHT_EDGE;
    }

    if (!outsideLeft && !outsideRight) {
      return;
    }

    this.response.requestShakeAtStreetEdge();
    this.setFacing(state, outsideRight);
  }

  /**
   * An opponent in the off-screen half remembers which side it left by (`offscreenSide`) and
   * re-enters from the opposite side once it has come back through the far edge. The side is kept
   * apart from the boundary mode: it survives a change of mode while the unit stays off screen.
   */
  private trackOpponentOffscreen(state: UnitState): void {
    if (state.x < HALF_WORLD_WIDTH) {
      state.offscreenSide = undefined;

      return;
    }

    const right = state.x >= OFFSCREEN_SPLIT_X;
    const side = right ? 'right' : 'left';

    if (state.offscreenSide === undefined) {
      state.offscreenSide = side;

      return;
    }

    if (state.offscreenSide === side) {
      return;
    }

    state.x = right ? REENTRY_FROM_RIGHT_X : REENTRY_FROM_LEFT_X;
    this.setFacing(state, right);

    if (state.boundaryMode === BoundaryMode.Free) {
      this.stopHorizontalMotion(state);
    }

    if (right && state.boundaryMode !== BoundaryMode.Free) {
      state.offscreenSide = 'left';
    }
  }

  /** First phase of render preparation: snapshot geometry and correct the sprite origin when facing changes. */
  snapshotGeometryAndFacing(): void {
    for (const { state } of this.units.inPlay()) {
      const height = state.y;

      state.seen.height = height;
      // `onFloorRow` is set only for the player standing on the floor row (236), so the ground row is 227.
      state.seen.groundRow = height - (state.onFloorRow ? PLAYER_MOVING_GROUND_OFFSET : 0);
      state.seen.pose = state.shownPose;
      const facing = state.facing;

      if (facing === state.seen.facing) {
        continue;
      }

      state.seen.facing = facing;
      // Turning around moves the origin to the other side of the picture.
      const correction = this.geometry.mirrorShift(heldStanding(state), state.seen.pose);

      // Turning around at the world's end carries the unit across the seam.
      state.x = worldCoordinate(state.x + (facing === Facing.Left ? -correction : correction));
    }

    this.units.playerAnchorAtSnapshot =
      this.units.player.seen.facing === Facing.Right ? 0 : STREET_LEFT_EDGE;
  }

  projectPositions(): void {
    for (const { state } of this.units.inPlay()) {
      state.seen.projectedX = this.geometry.project(state);
    }
  }
}

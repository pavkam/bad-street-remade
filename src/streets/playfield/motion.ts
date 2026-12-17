import { ActorSize, isSize } from '../../units/actor-size.js';
import { BoundaryMode, Facing, headingOf, MotionFrames } from '../../units/facing.js';

import type { StreetShake } from '../shake.js';
import {
  fromFractions,
  pendingStepDistance,
  RULE_GRID_UNITS,
  toFractions,
  WORLD_WIDTH,
  worldCoordinate,
  wrapPage,
} from '../../units/world.js';

import type { Geometry } from '../../units/geometry.js';
import { heldStanding, type Slot } from '../../units/state.js';
import type { Slots } from './slots.js';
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

/** Moves every actor each update and keeps it inside the street. */
export class SlotMotion {
  constructor(
    private readonly slots: Slots,
    private readonly geometry: Geometry,
    private readonly response: Pick<StreetShake, 'requestShakeAtStreetEdge'>,
  ) {}

  /** One frame's update of every actor: what is seen of it, its step across the street, its projected place. */
  update(): void {
    if (this.slots.actorsMovedSincePicture) {
      this.snapshotGeometryAndFacing();
    }

    this.advanceHorizontalMotionAndFacing();
    this.slots.actorsMovedSincePicture = false;
    this.projectPositions();
  }

  scrollActorsLeft(distance: number): void {
    for (const slot of this.slots.inUse()) {
      // The striker's anchor is a byte (see `Blow.strikerAnchorX`). The actor itself traverses the
      // whole ring: one at the world's left end is carried to the right end by the scroll.
      slot.blow.strikerAnchorX = wrapPage(slot.blow.strikerAnchorX - distance);
      slot.x = worldCoordinate(slot.x - distance);
    }
  }

  stopHorizontalMotion(slot: Slot): void {
    slot.motion.framesLeft = 0;
    slot.motion.fraction = 0;
    slot.motion.speed = 0;
  }

  setFacing(slot: Slot, mirrored: boolean): void {
    slot.facing = mirrored ? Facing.Left : Facing.Right;
    slot.direction = headingOf(slot.facing);
    slot.motion.speed = Math.abs(slot.motion.speed) * slot.direction;
  }

  /** The fixed-point movement and edge decisions retain their original order. */
  advanceHorizontalMotionAndFacing(): void {
    for (const slot of this.slots.inUse()) {
      const previousHalf = Math.floor(slot.x / HALF_WORLD_WIDTH);
      const isPlayer = slot === this.slots.player;

      if (!this.advanceHorizontalPosition(slot, isPlayer)) {
        continue;
      }

      // Entering the visible half defers boundary responses until the next update.
      if (Math.floor(slot.x / HALF_WORLD_WIDTH) !== previousHalf && slot.x < HALF_WORLD_WIDTH) {
        continue;
      }

      if (isPlayer) {
        this.keepPlayerInsideStreet(slot);
      } else {
        this.turnOpponentAtStreetEdge(slot);
        this.trackOpponentOffscreen(slot);
      }
    }
  }

  /**
   * Moves the actor by its pending step or by its fixed-point speed. Returns false when the
   * player is mid-way through a locked motion phase, which also skips its boundary checks.
   */
  private advanceHorizontalPosition(slot: Slot, isPlayer: boolean): boolean {
    const delta = slot.horizontalDelta;
    const framesLeft = slot.motion.framesLeft;

    // A pending step (a nudge from an action or an anchor correction) takes the place of the update's
    // own motion: while actors have moved since the last picture and a step is pending, the actor
    // takes the step and its fixed-point motion does not run that update, nor does its motion count
    // down. The step is taken once and cleared.
    if (this.slots.actorsMovedSincePicture && delta !== 0) {
      slot.horizontalDelta = 0;
      // An actor taking a step at the world's end comes out at the other end of the ring.
      slot.x = worldCoordinate(slot.x + pendingStepDistance(delta));
    } else if (framesLeft !== undefined) {
      if (framesLeft !== MotionFrames.Continuous) {
        slot.motion.framesLeft = framesLeft === 0 ? undefined : framesLeft - 1;
      }

      // RULE: a frame moves its whole distance (speed times hold) in its first update and stands
      // for the rest. No frame of any move table goes as far as half the world (the longest, 45
      // units, is the transformed hit's first spin), so the original's wrap of that distance at
      // half the world never applies; scanned over every frame with a motion (docs/evidence/removed-actor-routines.md).
      const distance = slot.shownFrame.justStarted
        ? fromFractions(slot.motion.speed * slot.shownFrame.framesLeft)
        : 0;
      // An opponent that walks out of the street and round the ring reaches the far side by this wrap.
      const position = worldCoordinate(slot.x + fromFractions(slot.motion.fraction) + distance);

      slot.x = Math.floor(position);
      slot.motion.fraction = toFractions(position - slot.x);
    } else if (isPlayer) {
      return false;
    }

    return true;
  }

  /** The player stays between the street's left limit and its right limit (or wraps back to the start). */
  private keepPlayerInsideStreet(slot: Slot): void {
    const anchor = this.slots.playerAnchorAtSnapshot;
    // The player starts at 460 (past the wrap limit): its first step brings it to the street's left edge.
    const position = worldCoordinate(slot.x + anchor);

    if (position < STREET_LEFT_EDGE || position > PLAYER_WRAPPED_LEFT_FROM) {
      slot.x = anchor === 0 ? STREET_LEFT_EDGE : 0;
    } else if (position > PLAYER_RIGHT_EDGE) {
      slot.x = anchor === 0 ? PLAYER_RIGHT_EDGE : PLAYER_RIGHT_EDGE - anchor;
    }
  }

  /** An edge-bound opponent whose picture crosses a street edge stops or turns around. */
  private turnOpponentAtStreetEdge(slot: Slot): void {
    const mode = slot.boundaryMode;

    if (mode < BoundaryMode.KeptInside || isSize(slot.standing, ActorSize.Prop)) {
      return;
    }

    const near = worldCoordinate(slot.x + this.geometry.measureNearAnchor(slot, slot.seen.pose));

    const outsideLeft = near < STREET_LEFT_EDGE || near >= OPPONENT_WRAPPED_LEFT_FROM;
    let outsideRight = false;

    if (!outsideLeft) {
      const far = worldCoordinate(slot.x + this.geometry.measureFarAnchor(slot, slot.seen.pose));

      outsideRight = far >= OPPONENT_RIGHT_EDGE;
    }

    if (!outsideLeft && !outsideRight) {
      return;
    }

    this.response.requestShakeAtStreetEdge();
    this.setFacing(slot, outsideRight);
  }

  /**
   * An opponent in the off-screen half remembers which side it left by (`offscreenSide`) and
   * re-enters from the opposite side once it has come back through the far edge. The side is kept
   * apart from the boundary mode: it survives a change of mode while the actor stays off screen.
   */
  private trackOpponentOffscreen(slot: Slot): void {
    if (slot.x < HALF_WORLD_WIDTH) {
      slot.offscreenSide = undefined;

      return;
    }

    const right = slot.x >= OFFSCREEN_SPLIT_X;
    const side = right ? 'right' : 'left';

    if (slot.offscreenSide === undefined) {
      slot.offscreenSide = side;

      return;
    }

    if (slot.offscreenSide === side) {
      return;
    }

    slot.x = right ? REENTRY_FROM_RIGHT_X : REENTRY_FROM_LEFT_X;
    this.setFacing(slot, right);

    if (slot.boundaryMode === BoundaryMode.Free) {
      this.stopHorizontalMotion(slot);
    }

    if (right && slot.boundaryMode !== BoundaryMode.Free) {
      slot.offscreenSide = 'left';
    }
  }

  /** First phase of render preparation: snapshot geometry and correct the sprite origin when facing changes. */
  snapshotGeometryAndFacing(): void {
    for (const slot of this.slots.inUse()) {
      const height = slot.y;

      slot.seen.height = height;
      // `onFloorRow` is set only for the player standing on the floor row (236), so the ground row is 227.
      slot.seen.groundRow = height - (slot.onFloorRow ? PLAYER_MOVING_GROUND_OFFSET : 0);
      slot.seen.pose = slot.shownPose;
      const facing = slot.facing;

      if (facing === slot.seen.facing) {
        continue;
      }

      slot.seen.facing = facing;
      // Turning around moves the origin to the other side of the picture.
      const correction = this.geometry.mirrorShift(heldStanding(slot), slot.seen.pose);

      // Turning around at the world's end carries the actor across the seam.
      slot.x = worldCoordinate(slot.x + (facing === Facing.Left ? -correction : correction));
    }

    this.slots.playerAnchorAtSnapshot =
      this.slots.player.seen.facing === Facing.Right ? 0 : STREET_LEFT_EDGE;
  }

  projectPositions(): void {
    for (const slot of this.slots.inUse()) {
      let x = RULE_GRID_UNITS * Math.floor(slot.x / RULE_GRID_UNITS);

      if (slot.seen.facing === Facing.Left) {
        x += this.geometry.mirrorOffset(heldStanding(slot), slot.seen.pose);
      }

      // Every picture is placed on the ring: one that starts left of the world's start appears at its far end.
      slot.seen.projectedX = worldCoordinate(x);
    }
  }
}

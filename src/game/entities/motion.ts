import { ActorSize, isSize } from './street-room.js';
import { BoundaryMode, Facing, headingOf, MotionUpdates } from './motion-rules.js';

import type { HitResponse } from './hit-response.js';
import { fromFractions, pendingStepDistance, toFractions } from './coordinates.js';
import { RULE_GRID_UNITS, WORLD_WIDTH, worldCoordinate, wrapPage } from '../world/projection.js';

import type { EntityGeometry } from './geometry.js';
import { type Entity, type EntityPool, heldStanding } from './pool.js';
import {
  OFFSCREEN_SPLIT_X,
  OPPONENT_RIGHT_EDGE,
  OPPONENT_WRAPPED_LEFT_FROM,
  PLAYER_RIGHT_EDGE,
  PLAYER_WRAPPED_LEFT_FROM,
  REENTRY_FROM_LEFT_X,
  REENTRY_FROM_RIGHT_X,
  STREET_LEFT_EDGE,
} from '../world/playfield.js';

// Original motion data measures fractions in 1/256 of a scene coordinate.
const HALF_WORLD_WIDTH = WORLD_WIDTH / 2;
/** The player's feet are 9 rows above its drawn row in every frame but the first (standing). */
const PLAYER_MOVING_GROUND_OFFSET = 9;

/** Moves every entity each update and keeps it inside the street. */
export class EntityMotion {
  constructor(
    private readonly entities: EntityPool,
    private readonly geometry: EntityGeometry,
    private readonly response: Pick<HitResponse, 'requestShakeAtStreetEdge'>,
  ) {}

  /** One frame's update of every entity: what is seen of it, its step across the street, its projected place. */
  update(): void {
    if (this.entities.actorsMovedSincePicture) {
      this.snapshotEntityGeometryAndFacing();
    }

    this.advanceEntityHorizontalMotionAndFacing();
    this.entities.actorsMovedSincePicture = false;
    this.updateProjectedEntityPositions();
  }

  scrollActorsLeft(distance: number): void {
    for (const actor of this.entities.inUse()) {
      // The striker's anchor is a byte (see `Blow.strikerAnchorX`). The actor itself traverses the
      // whole ring: one at the world's left end is carried to the right end by the scroll.
      actor.blow.strikerAnchorX = wrapPage(actor.blow.strikerAnchorX - distance);
      actor.x = worldCoordinate(actor.x - distance);
    }
  }

  stopEntityHorizontalMotion(actor: Entity): void {
    actor.motion.updatesLeft = 0;
    actor.motion.fraction = 0;
    actor.motion.speed = 0;
  }

  setFacing(actor: Entity, mirrored: boolean): void {
    actor.facing = mirrored ? Facing.Left : Facing.Right;
    actor.direction = headingOf(actor.facing);
    actor.motion.speed = Math.abs(actor.motion.speed) * actor.direction;
  }

  /** The fixed-point movement and edge decisions retain their original order. */
  advanceEntityHorizontalMotionAndFacing(): void {
    for (const actor of this.entities.inUse()) {
      const previousHalf = Math.floor(actor.x / HALF_WORLD_WIDTH);
      const isPlayer = actor === this.entities.player;

      if (!this.advanceHorizontalPosition(actor, isPlayer)) {
        continue;
      }

      // Entering the visible half defers boundary responses until the next update.
      if (Math.floor(actor.x / HALF_WORLD_WIDTH) !== previousHalf && actor.x < HALF_WORLD_WIDTH) {
        continue;
      }

      if (isPlayer) {
        this.keepPlayerInsideStreet(actor);
      } else {
        this.turnOpponentAtStreetEdge(actor);
        this.trackOpponentOffscreen(actor);
      }
    }
  }

  /**
   * Moves the actor by its pending step or by its fixed-point speed. Returns false when the
   * player is mid-way through a locked motion phase, which also skips its boundary checks.
   */
  private advanceHorizontalPosition(actor: Entity, isPlayer: boolean): boolean {
    const delta = actor.horizontalDelta;
    const updatesLeft = actor.motion.updatesLeft;

    // A pending step (a nudge from an action or an anchor correction) takes the place of the update's
    // own motion: while actors have moved since the last picture and a step is pending, the actor
    // takes the step and its fixed-point motion does not run that update, nor does its motion count
    // down. The step is taken once and cleared.
    if (this.entities.actorsMovedSincePicture && delta !== 0) {
      actor.horizontalDelta = 0;
      // An actor taking a step at the world's end comes out at the other end of the ring.
      actor.x = worldCoordinate(actor.x + pendingStepDistance(delta));
    } else if (updatesLeft !== undefined) {
      if (updatesLeft !== MotionUpdates.Continuous) {
        actor.motion.updatesLeft = updatesLeft === 0 ? undefined : updatesLeft - 1;
      }

      // RULE: a frame moves its whole distance (speed times hold) in its first update and stands
      // for the rest. No frame of any move table goes as far as half the world (the longest, 45
      // units, is the transformed hit's first spin), so the original's wrap of that distance at
      // half the world never applies; scanned over every frame with a motion (docs/evidence/removed-actor-routines.md).
      const distance = actor.shownFrame.justStarted
        ? fromFractions(actor.motion.speed * actor.shownFrame.updatesLeft)
        : 0;
      // An opponent that walks out of the street and round the ring reaches the far side by this wrap.
      const position = worldCoordinate(actor.x + fromFractions(actor.motion.fraction) + distance);

      actor.x = Math.floor(position);
      actor.motion.fraction = toFractions(position - actor.x);
    } else if (isPlayer) {
      return false;
    }

    return true;
  }

  /** The player stays between the street's left limit and its right limit (or wraps back to the start). */
  private keepPlayerInsideStreet(actor: Entity): void {
    const anchor = this.entities.playerAnchorAtSnapshot;
    // The player starts at 460 (past the wrap limit): its first step brings it to the street's left edge.
    const position = worldCoordinate(actor.x + anchor);

    if (position < STREET_LEFT_EDGE || position > PLAYER_WRAPPED_LEFT_FROM) {
      actor.x = anchor === 0 ? STREET_LEFT_EDGE : 0;
    } else if (position > PLAYER_RIGHT_EDGE) {
      actor.x = anchor === 0 ? PLAYER_RIGHT_EDGE : PLAYER_RIGHT_EDGE - anchor;
    }
  }

  /** An edge-bound opponent whose picture crosses a street edge stops or turns around. */
  private turnOpponentAtStreetEdge(actor: Entity): void {
    const mode = actor.boundaryMode;

    if (mode < BoundaryMode.KeptInside || isSize(actor.standing, ActorSize.Prop)) {
      return;
    }

    const near = worldCoordinate(actor.x + this.geometry.measureNearAnchor(actor, actor.seen.pose));

    const outsideLeft = near < STREET_LEFT_EDGE || near >= OPPONENT_WRAPPED_LEFT_FROM;
    let outsideRight = false;

    if (!outsideLeft) {
      const far = worldCoordinate(actor.x + this.geometry.measureFarAnchor(actor, actor.seen.pose));

      outsideRight = far >= OPPONENT_RIGHT_EDGE;
    }

    if (!outsideLeft && !outsideRight) {
      return;
    }

    this.response.requestShakeAtStreetEdge();
    this.setFacing(actor, outsideRight);
  }

  /**
   * An opponent in the off-screen half remembers which side it left by (`offscreenSide`) and
   * re-enters from the opposite side once it has come back through the far edge. The side is kept
   * apart from the boundary mode: it survives a change of mode while the actor stays off screen.
   */
  private trackOpponentOffscreen(actor: Entity): void {
    if (actor.x < HALF_WORLD_WIDTH) {
      actor.offscreenSide = undefined;

      return;
    }

    const right = actor.x >= OFFSCREEN_SPLIT_X;
    const side = right ? 'right' : 'left';

    if (actor.offscreenSide === undefined) {
      actor.offscreenSide = side;

      return;
    }

    if (actor.offscreenSide === side) {
      return;
    }

    actor.x = right ? REENTRY_FROM_RIGHT_X : REENTRY_FROM_LEFT_X;
    this.setFacing(actor, right);

    if (actor.boundaryMode === BoundaryMode.Free) {
      this.stopEntityHorizontalMotion(actor);
    }

    if (right && actor.boundaryMode !== BoundaryMode.Free) {
      actor.offscreenSide = 'left';
    }
  }

  /** First phase of render preparation: snapshot geometry and correct the sprite origin when facing changes. */
  snapshotEntityGeometryAndFacing(): void {
    for (const actor of this.entities.inUse()) {
      const height = actor.y;

      actor.seen.height = height;
      // `onFloorRow` is set only for the player standing on the floor row (236), so the ground row is 227.
      actor.seen.groundRow = height - (actor.onFloorRow ? PLAYER_MOVING_GROUND_OFFSET : 0);
      actor.seen.pose = actor.shownPose;
      const facing = actor.facing;

      if (facing === actor.seen.facing) {
        continue;
      }

      actor.seen.facing = facing;
      // Turning around moves the origin to the other side of the picture.
      const correction = this.geometry.mirrorShift(heldStanding(actor), actor.seen.pose);

      // Turning around at the world's end carries the actor across the seam.
      actor.x = worldCoordinate(actor.x + (facing === Facing.Left ? -correction : correction));
    }

    this.entities.playerAnchorAtSnapshot =
      this.entities.player.seen.facing === Facing.Right ? 0 : STREET_LEFT_EDGE;
  }

  updateProjectedEntityPositions(): void {
    for (const actor of this.entities.inUse()) {
      let x = RULE_GRID_UNITS * Math.floor(actor.x / RULE_GRID_UNITS);

      if (actor.seen.facing === Facing.Left) {
        x += this.geometry.mirrorOffset(heldStanding(actor), actor.seen.pose);
      }

      // Every picture is placed on the ring: one that starts left of the world's start appears at its far end.
      actor.seen.projectedX = worldCoordinate(x);
    }
  }
}

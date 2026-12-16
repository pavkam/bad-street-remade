import { ArtworkVariant } from './artwork-rules.js';
import { BoundaryMode, Facing, headingOf, MotionUpdates } from './motion-rules.js';

import type { HitResponse } from '../rendering/scene/hit-response.js';
import { fromSubpixels, pendingStepDistance, toSubpixels } from './coordinates.js';
import { RULE_GRID_UNITS, WORLD_WIDTH, worldCoordinate, wrapPage } from '../world/projection.js';

import type { EntityGeometry } from './geometry.js';
import { type Entity, type EntityPool, heldArtwork } from './pool.js';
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
    private readonly screen: { readonly response: Pick<HitResponse, 'requestShakeAtStreetEdge'> },
  ) {}

  scrollActorsLeft(distance: number): void {
    for (const { entity: actor } of this.entities.inUse()) {
      // Linked anchors repeat every 256 scene units. The actor itself traverses both halves.
      actor.strikerAnchorX =
        (actor.strikerAnchorX - distance + HALF_WORLD_WIDTH) % HALF_WORLD_WIDTH;
      actor.x = worldCoordinate(actor.x - distance);
    }
  }

  stopEntityHorizontalMotion(entity: number): void {
    const actor = this.entities.slot(entity);

    actor.motionUpdatesLeft = 0;
    actor.xFraction = 0;
    actor.motionSpeed = 0;
  }

  setFacing(entity: number, mirrored: boolean): void {
    const actor = this.entities.slot(entity);

    actor.facing = mirrored ? Facing.Left : Facing.Right;
    actor.direction = headingOf(actor.facing);
    actor.motionSpeed = Math.abs(actor.motionSpeed) * actor.direction;
  }

  /** The fixed-point movement and edge decisions retain their original order. */
  advanceEntityHorizontalMotionAndFacing(): void {
    for (const { slot: entity, entity: actor } of this.entities.inUse()) {
      const previousHalf = Math.floor(actor.x / HALF_WORLD_WIDTH);
      const isPlayer = entity === this.entities.playerEntitySlot;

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
        this.turnOpponentAtStreetEdge(entity, actor);
        this.trackOpponentOffscreen(entity, actor);
      }
    }
  }

  /**
   * Moves the actor by its pending step or by its fixed-point speed. Returns false when the
   * player is mid-way through a locked motion phase, which also skips its boundary checks.
   */
  private advanceHorizontalPosition(actor: Entity, isPlayer: boolean): boolean {
    const delta = actor.horizontalDelta;
    const updatesLeft = actor.motionUpdatesLeft;

    // A pending step (a nudge from an action or an anchor correction) takes the place of the update's
    // own motion: while actors have moved since the last picture and a step is pending, the actor
    // takes the step and its fixed-point motion does not run that update, nor does its motion count
    // down. The step is taken once and cleared.
    if (this.entities.actorsMovedSincePicture && delta !== 0) {
      actor.horizontalDelta = 0;
      actor.x = worldCoordinate(actor.x + pendingStepDistance(delta));
    } else if (updatesLeft !== undefined) {
      if (updatesLeft !== MotionUpdates.Continuous) {
        actor.motionUpdatesLeft = updatesLeft === 0 ? undefined : updatesLeft - 1;
      }

      // RULE: a frame moves its whole distance (speed times hold) in its first update and stands
      // for the rest. No frame of any move table goes as far as half the world (the longest, 45
      // units, is the transformed hit's first spin), so the original's wrap of that distance at
      // half the world never applies; scanned over every frame with a motion (docs/removed-actor-routines.md).
      const distance = actor.frameStarted
        ? fromSubpixels(actor.motionSpeed * actor.frameDuration)
        : 0;
      const position = worldCoordinate(actor.x + fromSubpixels(actor.xFraction) + distance);

      actor.x = Math.floor(position);
      actor.xFraction = toSubpixels(position - actor.x);
    } else if (isPlayer) {
      return false;
    }

    return true;
  }

  /** The player stays between the street's left limit and its right limit (or wraps back to the start). */
  private keepPlayerInsideStreet(actor: Entity): void {
    const anchor = this.entities.playerAnchorAtSnapshot;
    const position = worldCoordinate(actor.x + anchor);

    if (position < STREET_LEFT_EDGE || position > PLAYER_WRAPPED_LEFT_FROM) {
      actor.x = anchor === 0 ? STREET_LEFT_EDGE : 0;
    } else if (position > PLAYER_RIGHT_EDGE) {
      actor.x = anchor === 0 ? PLAYER_RIGHT_EDGE : PLAYER_RIGHT_EDGE - anchor;
    }
  }

  /** An edge-bound opponent whose picture crosses a street edge stops or turns around. */
  private turnOpponentAtStreetEdge(entity: number, actor: Entity): void {
    const mode = actor.boundaryMode;

    if (mode < BoundaryMode.EdgeBound || actor.artwork === ArtworkVariant.Prop) {
      return;
    }

    const near = worldCoordinate(
      actor.x + this.geometry.measureNearAnchor(entity, actor.seen.pose),
    );

    const outsideLeft = near < STREET_LEFT_EDGE || near >= OPPONENT_WRAPPED_LEFT_FROM;
    let outsideRight = false;

    if (!outsideLeft) {
      const far = worldCoordinate(
        actor.x + this.geometry.measureFarAnchor(entity, actor.seen.pose),
      );

      outsideRight = far >= OPPONENT_RIGHT_EDGE;
    }

    if (!outsideLeft && !outsideRight) {
      return;
    }

    this.screen.response.requestShakeAtStreetEdge();
    this.setFacing(entity, outsideRight);
  }

  /**
   * An opponent in the off-screen half remembers which side it left by (`offscreenSide`) and
   * re-enters from the opposite side once it has come back through the far edge. The side is kept
   * apart from the boundary mode: it survives a change of mode while the actor stays off screen.
   */
  private trackOpponentOffscreen(entity: number, actor: Entity): void {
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
    this.setFacing(entity, right);

    if (actor.boundaryMode === BoundaryMode.None) {
      this.stopEntityHorizontalMotion(entity);
    }

    if (right && actor.boundaryMode !== BoundaryMode.None) {
      actor.offscreenSide = 'left';
    }
  }

  /** First phase of render preparation: snapshot geometry and correct the sprite origin when facing changes. */
  snapshotEntityGeometryAndFacing(): void {
    for (const { entity: actor } of this.entities.inUse()) {
      const height = actor.y;

      actor.seen.height = height;
      actor.seen.groundRow = wrapPage(
        height -
          (actor.artwork === ArtworkVariant.Player && actor.animationFrame !== 0
            ? PLAYER_MOVING_GROUND_OFFSET
            : 0),
      );
      actor.seen.pose = actor.shownPose;
      const facing = actor.facing;

      if (facing === actor.seen.facing) {
        continue;
      }

      actor.seen.facing = facing;
      // Turning around moves the origin to the other side of the picture.
      const correction = this.geometry.mirrorShift(heldArtwork(actor), actor.seen.pose);

      actor.x = worldCoordinate(actor.x + (facing === Facing.Left ? -correction : correction));
    }

    this.entities.playerAnchorAtSnapshot =
      this.entities.slot(this.entities.playerEntitySlot).seen.facing === Facing.Right
        ? 0
        : STREET_LEFT_EDGE;
  }

  updateProjectedEntityPositions(): void {
    for (const { entity: actor } of this.entities.inUse()) {
      let x = RULE_GRID_UNITS * Math.floor(actor.x / RULE_GRID_UNITS);

      if (actor.seen.facing === Facing.Left) {
        x += this.geometry.mirrorOffset(heldArtwork(actor), actor.seen.pose);
      }

      actor.seen.projectedX = worldCoordinate(x);
    }
  }
}

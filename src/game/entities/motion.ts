import { ArtworkVariant } from './artwork-rules.js';
import { ActorDirection, BoundaryMode, Facing, headingOf, MotionPhase } from './motion-rules.js';

import type { HitResponse } from '../rendering/scene/hit-response.js';
import { fromSubpixels, pendingStepDistance, toSubpixels } from './coordinates.js';
import { RULE_GRID_UNITS, WORLD_WIDTH, worldCoordinate, wrapPage } from '../world/projection.js';

import type { EntityGeometry } from './geometry.js';
import { type Entity, type EntityPool, heldArtwork } from './pool.js';

// Original motion data measures fractions in 1/256 of a scene coordinate.
const HALF_WORLD_WIDTH = WORLD_WIDTH / 2;
/*
 * Where the street ends, in world units along x (the world is 512 wide and wraps; the street is on
 * its first page, the second page is off-screen). An actor's x runs 24 to 335 across the street;
 * the numbers past it are the off-screen stretch an actor crosses to leave and re-enter, and the
 * ones at the top of the world (432 and up) are positions that wrapped below zero.
 */
/** The street's left edge: nothing stands to the left of it (an opponent's near edge, the player's x). */
const STREET_LEFT_EDGE = 24;
/** The farthest right the player may stand. */
const PLAYER_RIGHT_EDGE = 292;
/** A player x above this has wrapped below zero (well left of the street), and is put back at the left edge. */
const PLAYER_WRAPPED_LEFT_FROM = 364;
/** An opponent's far edge from this x on is past the street's right edge. */
const OPPONENT_RIGHT_EDGE = 336;
/** An opponent's near edge from this x on has wrapped below zero: it is past the street's left edge. */
const OPPONENT_WRAPPED_LEFT_FROM = 432;
/** The off-screen stretch is split here: from this x on is its left side (positions wrapped below zero), below it its right side. */
const OFFSCREEN_LEFT_SIDE_FROM = 390;
/** An actor that has crossed the off-screen stretch to its left side is put here, past the street's right edge, facing left, to re-enter from the right. */
const REENTRY_FROM_RIGHT_X = 346;
/** An actor that has crossed it to its right side is put here, past the street's left edge (wrapped), facing right, to re-enter from the left. */
const REENTRY_FROM_LEFT_X = 434;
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
      actor.linkedAnchorX = (actor.linkedAnchorX - distance + HALF_WORLD_WIDTH) % HALF_WORLD_WIDTH;
      actor.x = worldCoordinate(actor.x - distance);
    }
  }

  stopEntityHorizontalMotion(entity: number): void {
    const actor = this.entities.slot(entity);

    actor.motionPhase = 0;
    actor.xFraction = 0;
    actor.motionRate = 0;
  }

  setFacing(entity: number, mirrored: boolean): void {
    const actor = this.entities.slot(entity);

    actor.facing = mirrored ? Facing.Left : Facing.Right;
    actor.direction = headingOf(actor.facing);
    actor.motionHeading = actor.direction;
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
    const phase = actor.motionPhase;

    if (this.entities.framesPending !== 0 && delta !== 0) {
      actor.horizontalDelta = 0;
      actor.x = worldCoordinate(actor.x + pendingStepDistance(delta));
    } else if (phase !== undefined) {
      if (phase !== MotionPhase.Continuous) {
        actor.motionPhase = phase === 0 ? undefined : phase - 1;
      }

      const displacement = actor.frameStarted
        ? (actor.motionRate * actor.frameDuration) % toSubpixels(HALF_WORLD_WIDTH)
        : 0;
      const distance = fromSubpixels(displacement);
      const position = worldCoordinate(
        actor.x +
          fromSubpixels(actor.xFraction) +
          (actor.motionHeading === ActorDirection.Left ? -distance : distance),
      );

      actor.x = Math.floor(position);
      actor.xFraction = toSubpixels(position - actor.x);
    } else if (isPlayer) {
      return false;
    }

    return true;
  }

  /** The player stays between the street's left limit and its right limit (or wraps back to the start). */
  private keepPlayerInsideStreet(actor: Entity): void {
    const anchor = this.entities.playerAnchorCorrection;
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
      actor.x + this.geometry.measureNearAnchor(entity, actor.committedPose),
    );

    const outsideLeft = near < STREET_LEFT_EDGE || near >= OPPONENT_WRAPPED_LEFT_FROM;
    let outsideRight = false;

    if (!outsideLeft) {
      const far = worldCoordinate(
        actor.x + this.geometry.measureFarAnchor(entity, actor.committedPose),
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
   * An opponent in the off-screen half remembers which side it left by (`boundaryState`) and
   * re-enters from the opposite side once it has come back through the far edge.
   */
  private trackOpponentOffscreen(entity: number, actor: Entity): void {
    if (actor.x < HALF_WORLD_WIDTH) {
      actor.boundaryState = 'unset';

      return;
    }

    const right = actor.x >= OFFSCREEN_LEFT_SIDE_FROM;
    const side = right ? 'right' : 'left';

    if (actor.boundaryState === 'unset') {
      actor.boundaryState = side;

      return;
    }

    if (actor.boundaryState === side) {
      return;
    }

    actor.x = right ? REENTRY_FROM_RIGHT_X : REENTRY_FROM_LEFT_X;
    this.setFacing(entity, right);

    if (actor.boundaryMode === BoundaryMode.None) {
      this.stopEntityHorizontalMotion(entity);
    }

    if (right && actor.boundaryMode !== BoundaryMode.None) {
      actor.boundaryState = 'left';
    }
  }

  /** First phase of render preparation: snapshot geometry and correct the sprite origin when facing changes. */
  snapshotEntityGeometryAndFacing(): void {
    for (const { entity: actor } of this.entities.inUse()) {
      const height = actor.y;

      actor.heightSnapshot = height;
      actor.groundRow = wrapPage(
        height -
          (actor.artwork === ArtworkVariant.Player && actor.animationFrame !== 0
            ? PLAYER_MOVING_GROUND_OFFSET
            : 0),
      );
      actor.committedPose = actor.shownPose;
      const facing = actor.facing;

      if (facing === actor.committedFacing) {
        continue;
      }

      actor.committedFacing = facing;
      // Turning around moves the origin to the other side of the picture.
      const correction = this.geometry.mirrorShift(heldArtwork(actor), actor.committedPose);

      actor.x = worldCoordinate(actor.x + (facing === Facing.Left ? -correction : correction));
    }

    this.entities.playerAnchorCorrection =
      this.entities.slot(this.entities.playerEntitySlot).committedFacing === Facing.Right
        ? 0
        : STREET_LEFT_EDGE;
  }

  updateProjectedEntityPositions(): void {
    for (const { entity: actor } of this.entities.inUse()) {
      let x = RULE_GRID_UNITS * Math.floor(actor.x / RULE_GRID_UNITS);

      if (actor.committedFacing === Facing.Left) {
        x += this.geometry.mirrorOffset(heldArtwork(actor), actor.committedPose);
      }

      actor.projectedX = worldCoordinate(x);
    }
  }
}

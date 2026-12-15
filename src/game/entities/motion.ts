import { ArtworkVariant } from './artwork-rules.js';
import {
  ActorDirection,
  BoundaryMode,
  Facing,
  isMotionRunning,
  MotionPhase,
} from './motion-rules.js';
import { ENTITY_CAPACITY, isUnusedEntityRole } from './entity-slots.js';

import { BYTE_HIGH_BIT } from '../encoding.js';
import {
  fromSubpixels,
  pendingStepDistance,
  toSubpixels,
  wrapPixels,
  wrapRows,
} from './coordinates.js';
import { SCENE_UNITS_PER_PIXEL, WORLD_WIDTH, worldCoordinate } from '../world/projection.js';

import type { EntityGeometry } from './geometry.js';
import { type Entity, type EntityPool, heldArtwork } from './pool.js';

// Original motion data measures fractions in 1/256 of a scene coordinate.
const HALF_WORLD_WIDTH = WORLD_WIDTH / 2;
const PLAYER_LEFT_LIMIT = 24;
const PLAYER_RIGHT_LIMIT = 292;
const PLAYER_WRAP_LIMIT = 364;
const OPPONENT_LEFT_LIMIT = 432;
const OPPONENT_RIGHT_LIMIT = 336;
const OFFSCREEN_TURN_THRESHOLD = 390;
const OFFSCREEN_REENTRY_FROM_RIGHT = 346;
const OFFSCREEN_REENTRY_FROM_LEFT = 434;
/** The player's feet are 9 rows above its drawn row in every frame but the first (standing). */
const PLAYER_MOVING_GROUND_OFFSET = 9;

/** Moves every entity each update and keeps it inside the street. */
export class EntityMotion {
  constructor(
    private readonly entities: EntityPool,
    private readonly geometry: EntityGeometry,
    private readonly boundary: { requestBoundaryResponse(): void },
  ) {}

  scrollActorsLeft(distancePixels: number): void {
    for (let slot = ENTITY_CAPACITY - 1; slot >= 0; slot--) {
      const actor = this.entities.slot(slot);

      if (isUnusedEntityRole(actor.role)) {
        continue;
      }

      // Linked anchors repeat every 256 scene units. The actor itself traverses both halves.
      actor.linkedAnchorX =
        (actor.linkedAnchorX - distancePixels + HALF_WORLD_WIDTH) % HALF_WORLD_WIDTH;
      actor.x = worldCoordinate(actor.x - distancePixels);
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
    actor.direction = mirrored ? ActorDirection.Left : ActorDirection.Right;
    actor.movingLeft = mirrored;
  }

  /** The fixed-point movement and edge decisions retain their original order. */
  advanceEntityHorizontalMotionAndFacing(): void {
    for (let entity = ENTITY_CAPACITY - 1; entity >= 0; entity--) {
      const actor = this.entities.slot(entity);

      if (isUnusedEntityRole(actor.role)) {
        continue;
      }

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
    } else if (isMotionRunning(phase)) {
      if (phase !== MotionPhase.Continuous) {
        actor.motionPhase = phase === 0 ? MotionPhase.Inactive : phase - 1;
      }

      const displacement =
        actor.frameDurationCopy === actor.frameDuration
          ? (actor.motionRate * actor.frameDurationCopy) % toSubpixels(HALF_WORLD_WIDTH)
          : 0;
      const distance = fromSubpixels(displacement);
      const position = worldCoordinate(
        actor.x + fromSubpixels(actor.xFraction) + (actor.movingLeft ? -distance : distance),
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

    if (position < PLAYER_LEFT_LIMIT || position > PLAYER_WRAP_LIMIT) {
      actor.x = anchor === 0 ? PLAYER_LEFT_LIMIT : 0;
    } else if (position > PLAYER_RIGHT_LIMIT) {
      actor.x = anchor === 0 ? PLAYER_RIGHT_LIMIT : PLAYER_RIGHT_LIMIT - anchor;
    }
  }

  /** An edge-bound opponent whose picture crosses a street edge stops or turns around. */
  private turnOpponentAtStreetEdge(entity: number, actor: Entity): void {
    const mode = actor.boundaryMode;

    // The high bit is never set by the game (every writer sets a named BoundaryMode); the geometry
    // pin draws modes 128 and 255, so the checks stay until that pin may change.

    if (
      mode & BYTE_HIGH_BIT ||
      mode < BoundaryMode.EdgeBound ||
      actor.artwork === ArtworkVariant.Prop
    ) {
      return;
    }

    const near = worldCoordinate(
      actor.x + this.geometry.measureNearAnchor(entity, actor.geometryFrame),
    );

    const outsideLeft = near < PLAYER_LEFT_LIMIT || near >= OPPONENT_LEFT_LIMIT;
    let outsideRight = false;

    if (!outsideLeft) {
      const far = worldCoordinate(
        actor.x + this.geometry.measureFarAnchor(entity, actor.geometryFrame),
      );

      outsideRight = far >= OPPONENT_RIGHT_LIMIT;
    }

    if (!outsideLeft && !outsideRight) {
      return;
    }

    if (mode === BoundaryMode.StopAtEdge) {
      this.stopEntityHorizontalMotion(entity);
    } else {
      this.boundary.requestBoundaryResponse();
      this.setFacing(entity, outsideRight);
    }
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

    if (actor.boundaryMode & BYTE_HIGH_BIT) {
      return;
    }

    const right = actor.x >= OFFSCREEN_TURN_THRESHOLD;
    const side = right ? 'right' : 'left';

    if (actor.boundaryState === 'unset') {
      actor.boundaryState = side;

      return;
    }

    if (actor.boundaryState === side) {
      return;
    }

    actor.x = right ? OFFSCREEN_REENTRY_FROM_RIGHT : OFFSCREEN_REENTRY_FROM_LEFT;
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
    for (let entity = ENTITY_CAPACITY - 1; entity >= 0; entity--) {
      const actor = this.entities.slot(entity);

      if (isUnusedEntityRole(actor.role)) {
        continue;
      }

      const height = actor.y;

      actor.heightSnapshot = height;
      actor.groundRow = wrapRows(
        height -
          (actor.artwork === ArtworkVariant.Player && actor.animationFrame !== 0
            ? PLAYER_MOVING_GROUND_OFFSET
            : 0),
      );
      actor.geometryFrame = actor.renderedFrame;
      const facing = actor.facing;

      if (facing === actor.geometryFacing) {
        continue;
      }

      actor.geometryFacing = facing;
      // Turning around moves the origin to the other side of the picture.
      const correction = this.geometry.mirrorShift(heldArtwork(actor), actor.geometryFrame);

      actor.x = worldCoordinate(actor.x + (facing === Facing.Left ? -correction : correction));
    }

    this.entities.playerAnchorCorrection =
      this.entities.slot(this.entities.playerEntitySlot).geometryFacing === Facing.Right
        ? 0
        : PLAYER_LEFT_LIMIT;
  }

  updateProjectedEntityPositions(): void {
    for (let entity = ENTITY_CAPACITY - 1; entity >= 0; entity--) {
      const actor = this.entities.slot(entity);

      if (isUnusedEntityRole(actor.role)) {
        continue;
      }

      let x = Math.floor(actor.x / SCENE_UNITS_PER_PIXEL);

      if (actor.geometryFacing === Facing.Left) {
        x += this.geometry.mirrorOffsetPixels(heldArtwork(actor), actor.geometryFrame);
      }

      actor.projectedX = wrapPixels(x);
    }
  }
}

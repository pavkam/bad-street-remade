import type { Impact } from '../actors/action.js';
import { ArtworkVariant } from '../../data/artwork-rules.js';
import { type PoseGeometry, UNINITIALIZED_POSE_GEOMETRY } from '../../data/actor-poses.js';
import { ActionMode, Facing, isUnusedEntityRole } from '../game-rules.js';
import { BYTE_HIGH_BIT, BYTE_MASK, requiredAt } from '../encoding.js';

import type { GameComponents } from '../components.js';
import type { SlotSearch } from './pool.js';

/*
 * Coordinate spaces used here.
 *
 * Scene units: an actor's `x` and its linked anchors. The world is 512 units wide and wraps, and
 * one screen pixel is two scene units. Distances along x that come from pose geometry or
 * from the artwork width are in pixels and are doubled to reach scene units.
 *
 * Interaction pixels: `projectedX` is the actor's origin in pixels. Interaction tests add a
 * margin so that the one-byte arithmetic of the original never goes below zero, and every sum
 * wraps at 256.
 *
 * Heights: `y` counts scene lines downward from the top of the playfield. Pose `floor` and
 * `ceiling` and an interaction's `height` count upward from an actor's ground line, in the same
 * lines.
 */

/** Added to `projectedX` before interaction extents are compared. */
const INTERACTION_X_MARGIN = 64;
const SCENE_UNITS_PER_PIXEL = 2;
/** Height steps between a lane's baseline and the lowest point of a jump arc. */
const LANE_BAND_HEIGHT = 42;
const MAX_JUMP_HEIGHT_STEP = 41;
/** Animation frames the height-driven frame advances for every two lines of height. */
const HEIGHT_FRAMES_PER_STEP = 3;
/** Ground line of the lowest lane; the player's crouch-to-floor frame applies exactly here. */
const FLOOR_LINE = 236;
const PLAYER_FLOOR_ANIMATION_FRAME = 12;

/**
 * The original doubles a frame or descriptor number in one byte before using it as a table
 * index, so numbers from 128 up wrap onto the lower half of the table. Interaction extents
 * therefore use pose 0 for frame 128, pose 13 for frame 141 and pose 127 for the pending frame
 * 255. Drawing and mirroring still use the full frame number.
 */
function interactionIndex(number: number): number {
  return ((number * SCENE_UNITS_PER_PIXEL) & BYTE_MASK) / SCENE_UNITS_PER_PIXEL;
}

interface HorizontalExtent {
  /** Lower pixel bound of the extent, wrapped to a byte. */
  readonly low: number;
  /** Upper pixel bound of the extent, wrapped to a byte. */
  readonly high: number;
}

/**
 * The span an extent covers along x. `near` and `far` are distances from the actor's origin in
 * the direction it faces. A mirrored actor first moves its origin by the pose anchor to the other
 * side of its picture, then measures the same distances to the left.
 */
function horizontalExtent(
  projectedX: number,
  mirrored: boolean,
  anchor: number,
  near: number,
  far: number,
): HorizontalExtent {
  let origin = (projectedX + INTERACTION_X_MARGIN) & BYTE_MASK;

  if (mirrored) {
    origin = (origin + anchor) & BYTE_MASK;
  }

  return mirrored
    ? { low: (origin - far) & BYTE_MASK, high: (origin - near) & BYTE_MASK }
    : { low: (origin + near) & BYTE_MASK, high: (origin + far) & BYTE_MASK };
}

/** EntityGeometry owns this subsystem's values and operations. */
export class EntityGeometry {
  constructor(readonly game: GameComponents) {}
  /** Frame FF is a real original overread used while changing an entity's asset. */
  frameAnchor(frame: number): number {
    return this.frameDefinition(frame).anchor;
  }

  frameDefinition(frame: number): PoseGeometry {
    return frame === 255
      ? UNINITIALIZED_POSE_GEOMETRY
      : requiredAt(this.game.definitions.frames, frame);
  }

  /** Pixels between a pose's two origins: facing right at its anchor, facing left at the far edge. */
  mirrorOffsetPixels(variant: number, frame: number): number {
    return requiredAt(this.game.definitions.variants, variant).width - this.frameAnchor(frame);
  }

  /** The same offset in scene units, wrapped to a byte as the original stores it. */
  mirrorShift(variant: number, frame: number): number {
    return (this.mirrorOffsetPixels(variant, frame) * SCENE_UNITS_PER_PIXEL) & BYTE_MASK;
  }

  measureNearAnchor(entity: number, selector: number): number {
    const actor = requiredAt(this.game.entities.items, entity);

    if (actor.geometryFacing === Facing.Right) {
      return 0;
    }

    return this.mirrorShift(actor.assetVariant, selector);
  }

  measureFarAnchor(entity: number, selector: number): number {
    const actor = requiredAt(this.game.entities.items, entity);
    const width = actor.geometryFacing
      ? requiredAt(this.game.definitions.variants, actor.assetVariant).width
      : this.frameAnchor(selector);

    return (width * SCENE_UNITS_PER_PIXEL) & BYTE_MASK;
  }

  /**
   * 351D: does the interaction's horizontal reach touch the candidate's hurt span? The edge that
   * faces the actor is the one tested: the far edge when the candidate is left of the actor.
   */
  overlapsEntityInteractionHorizontally(
    entity: number,
    candidate: number,
    descriptor: number,
  ): boolean {
    const actor = requiredAt(this.game.entities.items, entity);
    const target = requiredAt(this.game.entities.items, candidate);
    const reach = requiredAt(this.game.definitions.interactions, interactionIndex(descriptor));
    const reachExtent = horizontalExtent(
      actor.projectedX,
      actor.geometryFacing !== Facing.Right,
      this.frameAnchor(actor.geometryFrame),
      reach.near,
      reach.far,
    );
    const hurt = this.frameDefinition(interactionIndex(target.geometryFrame)).hurt;
    const hurtExtent = horizontalExtent(
      target.projectedX,
      target.geometryFacing !== Facing.Right,
      this.frameAnchor(target.geometryFrame),
      hurt.near,
      hurt.far,
    );

    this.game.entities.interactionNear = hurtExtent.low;
    this.game.entities.interactionFar = hurtExtent.high;
    const edge = target.projectedX < actor.projectedX ? hurtExtent.high : hurtExtent.low;

    return edge >= reachExtent.low && edge < reachExtent.high;
  }

  /** 3610: height bounds include the original extra lower-edge subtraction. */
  overlapsEntityInteractionVertically(
    entity: number,
    candidate: number,
    descriptor: number,
  ): boolean {
    const target = requiredAt(this.game.entities.items, candidate);
    const hurt = this.frameDefinition(interactionIndex(target.geometryFrame)).hurt;
    const floorDistance = (hurt.floor * SCENE_UNITS_PER_PIXEL) & BYTE_MASK;
    const ceilingDistance = (hurt.ceiling * SCENE_UNITS_PER_PIXEL) & BYTE_MASK;
    const ground = target.initialYOrYCopy;
    const lowEdge = (ground - floorDistance) & BYTE_MASK;
    const highEdge = (ground - ceilingDistance - (ground >= floorDistance ? 1 : 0)) & BYTE_MASK;
    const reachHeight =
      (((requiredAt(this.game.definitions.interactions, descriptor).height *
        SCENE_UNITS_PER_PIXEL) &
        BYTE_MASK) +
        requiredAt(this.game.entities.items, entity).initialYOrYCopy) &
      BYTE_MASK;

    return reachHeight >= highEdge && reachHeight <= lowEdge;
  }

  candidateAcceptsInteractionAction(candidate: number, interactionAction: Impact): boolean {
    if (requiredAt(this.game.entities.items, candidate).actionMode >= ActionMode.Locked) {
      return false;
    }

    return this.game.actors.create(candidate).impactResponse(interactionAction).behavior
      .acceptsRequest;
  }

  findEntityForDescriptor(
    entity: number,
    descriptor: number,
    interactionAction: Impact,
  ): SlotSearch {
    const player = this.game.entities.playerEntitySlot;

    if (entity !== player) {
      if (requiredAt(this.game.entities.items, player).actionMode >= ActionMode.Locked) {
        return { found: false };
      }

      return this.overlapsEntityInteractionHorizontally(entity, player, descriptor) &&
        this.overlapsEntityInteractionVertically(entity, player, descriptor)
        ? { found: true, slot: player, status: requiredAt(this.game.entities.items, player).role }
        : { found: false };
    }

    for (let candidate = 4; candidate >= 0; candidate--) {
      if (
        isUnusedEntityRole(requiredAt(this.game.entities.items, candidate).role) ||
        candidate === player ||
        !this.candidateAcceptsInteractionAction(candidate, interactionAction)
      ) {
        continue;
      }

      if (
        this.overlapsEntityInteractionHorizontally(entity, candidate, descriptor) &&
        this.overlapsEntityInteractionVertically(entity, candidate, descriptor)
      ) {
        return {
          found: true,
          slot: candidate,
          status: requiredAt(this.game.entities.items, candidate).role,
        };
      }
    }

    return { found: false };
  }

  /** 36BA: discrete body/frame offset follows the lane's original 42-unit interval. */
  updateEntityFrameFromHeight(entity: number): void {
    const actor = requiredAt(this.game.entities.items, entity);

    const variant = actor.assetVariant;
    const lane = requiredAt(this.game.definitions.variants, variant).heightLane;

    if (!(lane & BYTE_HIGH_BIT)) {
      actor.framePhase = 0;
      const baseline =
        (requiredAt(this.game.entities.laneBaselines, lane) + LANE_BAND_HEIGHT) & BYTE_MASK;
      const y = actor.y;

      if (baseline >= y) {
        const halfDistance = Math.min(baseline - y, MAX_JUMP_HEIGHT_STEP) >>> 1;

        actor.animationFrame = (halfDistance * HEIGHT_FRAMES_PER_STEP) & 255;

        return;
      }
    }

    // Variants without a lane use their own number in its place.
    actor.animationFrame =
      ((lane & BYTE_HIGH_BIT ? variant : lane) === ArtworkVariant.Player && actor.y === FLOOR_LINE
        ? PLAYER_FLOOR_ANIMATION_FRAME
        : 0) & 255;
  }
}

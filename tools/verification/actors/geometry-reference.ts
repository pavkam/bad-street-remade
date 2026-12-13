import { ActionMode, Facing, isUnusedEntityRole } from '../game-rules.js';

import type { FrameGeometryDefinition } from '../../data/types.js';
import { UNINITIALIZED_FRAME_GEOMETRY } from '../../data/entities.js';
import { BYTE_HIGH_BIT, BYTE_MASK, requiredAt } from '../encoding.js';

import type { GameComponents } from '../components.js';
import type { SlotSearch } from './pool.js';

/** EntityGeometry owns this subsystem's values and operations. */
export class EntityGeometry {
  constructor(readonly game: GameComponents) {}
  /** Frame FF is a real original overread used while changing an entity's asset. */
  frameAnchor(frame: number): number {
    return this.frameDefinition(frame).anchor;
  }

  frameDefinition(frame: number): FrameGeometryDefinition {
    return frame === 255
      ? UNINITIALIZED_FRAME_GEOMETRY
      : requiredAt(this.game.definitions.frames, frame);
  }

  measureNearAnchor(entity: number, selector: number): number {
    if (requiredAt(this.game.entities.items, entity).geometryFacing === Facing.Right) {
      return 0;
    }

    return (
      ((requiredAt(
        this.game.definitions.variants,
        requiredAt(this.game.entities.items, entity).assetVariant,
      ).width -
        this.game.geometry.frameAnchor(selector)) *
        2) &
      BYTE_MASK
    );
  }

  measureFarAnchor(entity: number, selector: number): number {
    const width = requiredAt(this.game.entities.items, entity).geometryFacing
      ? requiredAt(
          this.game.definitions.variants,
          requiredAt(this.game.entities.items, entity).assetVariant,
        ).width
      : this.game.geometry.frameAnchor(selector);

    return (width * 2) & BYTE_MASK;
  }

  /** 351D: compare the facing-adjusted interaction interval with a candidate's nearest edge. */
  overlapsEntityInteractionHorizontally(
    entity: number,
    candidate: number,
    descriptor: number,
  ): boolean {
    const actor = requiredAt(this.game.entities.items, entity);

    const facing = actor.geometryFacing;
    const index = (descriptor * 2) & BYTE_MASK;
    let origin = (actor.projectedX + 64) & BYTE_MASK;

    if (facing) {
      origin = (origin + this.game.geometry.frameAnchor(actor.geometryFrame)) & BYTE_MASK;
    }

    const left =
      (facing
        ? origin - requiredAt(this.game.definitions.interactions, index / 2).far
        : origin + requiredAt(this.game.definitions.interactions, index / 2).near) & BYTE_MASK;
    const right =
      (facing
        ? origin - requiredAt(this.game.definitions.interactions, index / 2).near
        : origin + requiredAt(this.game.definitions.interactions, index / 2).far) & BYTE_MASK;
    const frame = requiredAt(this.game.entities.items, candidate).geometryFrame;
    const candidateIndex = (frame * 2) & BYTE_MASK;
    let candidateOrigin =
      (requiredAt(this.game.entities.items, candidate).projectedX + 64) & BYTE_MASK;
    const mirrored =
      requiredAt(this.game.entities.items, candidate).geometryFacing !== Facing.Right;

    if (mirrored) {
      candidateOrigin = (candidateOrigin + this.game.geometry.frameAnchor(frame)) & BYTE_MASK;
    }

    const near =
      (mirrored
        ? candidateOrigin - this.game.geometry.frameDefinition(candidateIndex / 2).collisionFar
        : candidateOrigin + this.game.geometry.frameDefinition(candidateIndex / 2).collisionNear) &
      BYTE_MASK;
    const far =
      (mirrored
        ? candidateOrigin - this.game.geometry.frameDefinition(candidateIndex / 2).collisionNear
        : candidateOrigin + this.game.geometry.frameDefinition(candidateIndex / 2).collisionFar) &
      BYTE_MASK;

    this.game.entities.interactionNear = near & 255;
    this.game.entities.interactionFar = far & 255;
    const edge =
      requiredAt(this.game.entities.items, candidate).projectedX < actor.projectedX ? far : near;

    return edge >= left && edge < right;
  }

  /** 3610: height bounds include the original extra lower-edge subtraction. */
  overlapsEntityInteractionVertically(
    entity: number,
    candidate: number,
    descriptor: number,
  ): boolean {
    const frame = (requiredAt(this.game.entities.items, candidate).geometryFrame * 2) & BYTE_MASK;
    const topDistance =
      (this.game.geometry.frameDefinition(frame / 2).collisionTop * 2) & BYTE_MASK;
    const bottomDistance =
      (this.game.geometry.frameDefinition(frame / 2).collisionBottom * 2) & BYTE_MASK;
    const baseline = requiredAt(this.game.entities.items, candidate).initialYOrYCopy;
    const upper = (baseline - topDistance) & BYTE_MASK;
    const lower = (baseline - bottomDistance - (baseline >= topDistance ? 1 : 0)) & BYTE_MASK;
    const height =
      (((requiredAt(this.game.definitions.interactions, descriptor).height * 2) & BYTE_MASK) +
        requiredAt(this.game.entities.items, entity).initialYOrYCopy) &
      BYTE_MASK;

    return height >= lower && height <= upper;
  }

  candidateAcceptsInteractionAction(candidate: number, interactionAction: number): boolean {
    if (requiredAt(this.game.entities.items, candidate).actionMode >= ActionMode.Locked) {
      return false;
    }

    return this.game.commands.actionForCommand(candidate, interactionAction) !== 0;
  }

  findEntityForDescriptor(
    entity: number,
    descriptor: number,
    interactionAction: number,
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
      const baseline = (requiredAt(this.game.entities.laneBaselines, lane) + 42) & BYTE_MASK;
      const y = actor.y;

      if (baseline >= y) {
        const halfDistance = Math.min(baseline - y, 41) >>> 1;

        this.game.renderer.workspace.cursorCopy =
          (this.game.renderer.workspace.cursorCopy & 65280) | (halfDistance & 255);
        actor.animationFrame = (halfDistance * 3) & 255;

        return;
      }
    }

    actor.animationFrame =
      ((lane & BYTE_HIGH_BIT ? variant : lane) === 8 && actor.y === 236 ? 12 : 0) & 255;
  }

  applyEntityVerticalDisplacement(entity: number): void {
    const delta = this.game.entities.verticalDelta;

    if (delta !== 128) {
      requiredAt(this.game.entities.items, entity).y =
        (requiredAt(this.game.entities.items, entity).y + delta) & 255;
    } else {
      const lane = requiredAt(
        this.game.definitions.variants,
        requiredAt(this.game.entities.items, entity).assetVariant,
      ).spawnLane;

      if (lane & BYTE_HIGH_BIT) {
        requiredAt(this.game.entities.items, entity).y = 236;
      } else {
        requiredAt(this.game.entities.items, entity).y =
          (requiredAt(this.game.entities.laneBaselines, lane) + 42) & 255;
        requiredAt(this.game.entities.items, entity).framePhase = 0;
        requiredAt(this.game.entities.items, entity).animationFrame = 0;
      }
    }

    this.updateEntityFrameFromHeight(entity);
  }
}

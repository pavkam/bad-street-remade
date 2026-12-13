import { ENTITY_CAPACITY, Facing, isUnusedEntityRole, MotionPhase } from '../game-rules.js';

import { BYTE_HIGH_BIT, BYTE_MASK, requiredAt } from '../encoding.js';

import type { GameComponents } from '../components.js';

// Original motion data measures fractions in 1/256 of a scene coordinate.
const SUBPIXEL_UNITS = 256;
const WORLD_WIDTH = 512;
const HALF_WORLD_WIDTH = WORLD_WIDTH / 2;
const PLAYER_LEFT_LIMIT = 24;
const PLAYER_RIGHT_LIMIT = 292;
const PLAYER_WRAP_LIMIT = 364;
const OPPONENT_LEFT_LIMIT = 432;
const OPPONENT_RIGHT_LIMIT = 336;
const OFFSCREEN_TURN_THRESHOLD = 390;
const OFFSCREEN_REENTRY_FROM_RIGHT = 346;
const OFFSCREEN_REENTRY_FROM_LEFT = 434;

function wrapSceneX(position: number): number {
  return ((position % WORLD_WIDTH) + WORLD_WIDTH) % WORLD_WIDTH;
}

/** EntityMotion owns this subsystem's values and operations. */
export class EntityMotion {
  constructor(readonly game: GameComponents) {}
  triggerRendererBoundaryResponse(): void {
    if (this.game.renderer.sceneCallbackFlag === 0) {
      this.game.renderer.rendererResponseCount = 10;
      this.game.renderer.sceneCallbackFlag = 10;
    }
  }

  stopEntityHorizontalMotion(entity: number): void {
    const actor = requiredAt(this.game.entities.items, entity);

    actor.motionPhase = 0;
    actor.xFraction = 0;
    actor.motionRate = 0;
  }

  setFacing(entity: number, mirrored: boolean): void {
    const actor = requiredAt(this.game.entities.items, entity);

    actor.facing = mirrored ? Facing.Left : Facing.Right;
    actor.direction = mirrored ? 255 : 0;
    actor.motionPacked = mirrored ? 255 : 0;
  }

  /** 2E18: the fixed-point movement and edge decisions retain their original order. */
  advanceEntityHorizontalMotionAndFacing(): void {
    for (let entity = ENTITY_CAPACITY - 1; entity >= 0; entity--) {
      const actor = requiredAt(this.game.entities.items, entity);

      if (isUnusedEntityRole(actor.role)) {
        continue;
      }

      const previousHalf = Math.floor(actor.x / HALF_WORLD_WIDTH);
      const delta = actor.horizontalDelta;
      const phase = actor.motionPhase;

      if (this.game.entities.framesPending !== 0 && delta !== 0) {
        actor.horizontalDelta = 0;
        const distance = delta >= 128 ? delta - 255 : delta;

        if (distance < 0) {
          this.game.renderer.workspace.motionCalculation =
            (this.game.renderer.workspace.motionCalculation & 65280) | -distance;
        }

        actor.x = wrapSceneX(actor.x + distance);
      } else if (phase < 128) {
        if (phase !== MotionPhase.Continuous) {
          actor.motionPhase = phase === 0 ? MotionPhase.Inactive : phase - 1;
        }

        const displacement =
          actor.frameDurationCopy === actor.frameDuration
            ? (actor.motionRate * actor.frameDurationCopy) % (SUBPIXEL_UNITS * HALF_WORLD_WIDTH)
            : 0;

        this.game.renderer.workspace.tileIndex = displacement;
        const distance = displacement / SUBPIXEL_UNITS;
        const position = wrapSceneX(
          actor.x +
            actor.xFraction / SUBPIXEL_UNITS +
            (actor.motionPacked & BYTE_HIGH_BIT ? -distance : distance),
        );

        actor.x = Math.floor(position);
        actor.xFraction = (position - actor.x) * SUBPIXEL_UNITS;
      } else if (entity === this.game.entities.playerEntitySlot) {
        continue;
      }

      // Entering the visible half defers boundary responses until the next update.
      if (Math.floor(actor.x / HALF_WORLD_WIDTH) !== previousHalf && actor.x < HALF_WORLD_WIDTH) {
        continue;
      }

      if (entity === this.game.entities.playerEntitySlot) {
        const anchor = this.game.entities.playerAnchorCorrection;
        const position = wrapSceneX(actor.x + anchor);

        this.game.renderer.workspace.motionCalculation =
          (this.game.renderer.workspace.motionCalculation & 65280) | (position % HALF_WORLD_WIDTH);

        if (position < PLAYER_LEFT_LIMIT || position > PLAYER_WRAP_LIMIT) {
          actor.x = anchor === 0 ? PLAYER_LEFT_LIMIT : 0;
        } else if (position > PLAYER_RIGHT_LIMIT) {
          actor.x = anchor === 0 ? PLAYER_RIGHT_LIMIT : PLAYER_RIGHT_LIMIT - anchor;
        }

        continue;
      }

      const mode = actor.callbackMode;

      if (!(mode & BYTE_HIGH_BIT) && mode >= 2 && actor.assetVariant !== 9) {
        const near = wrapSceneX(
          actor.x + this.game.geometry.measureNearAnchor(entity, actor.geometryFrame),
        );

        this.game.entities.boundaryMeasurement = near % HALF_WORLD_WIDTH;
        const outsideLeft = near < PLAYER_LEFT_LIMIT || near >= OPPONENT_LEFT_LIMIT;
        let outsideRight = false;

        if (!outsideLeft) {
          const far = wrapSceneX(
            actor.x + this.game.geometry.measureFarAnchor(entity, actor.geometryFrame),
          );

          this.game.entities.boundaryMeasurement = far % HALF_WORLD_WIDTH;
          outsideRight = far >= OPPONENT_RIGHT_LIMIT;
        }

        if (outsideLeft || outsideRight) {
          if (mode === 3) {
            this.stopEntityHorizontalMotion(entity);
          } else {
            this.triggerRendererBoundaryResponse();
            this.setFacing(entity, outsideRight);
          }
        }
      }

      if (actor.x < HALF_WORLD_WIDTH) {
        actor.boundaryState = 0;
        continue;
      }

      if (actor.callbackMode & BYTE_HIGH_BIT) {
        continue;
      }

      const boundary = actor.boundaryState;
      const right = actor.x >= OFFSCREEN_TURN_THRESHOLD;

      if (boundary === 0) {
        actor.boundaryState = right ? 255 : 1;
        continue;
      }

      if (right ? Boolean(boundary & BYTE_HIGH_BIT) : !(boundary & BYTE_HIGH_BIT)) {
        continue;
      }

      actor.x = right ? OFFSCREEN_REENTRY_FROM_RIGHT : OFFSCREEN_REENTRY_FROM_LEFT;
      this.setFacing(entity, right);

      if (actor.callbackMode === 0) {
        this.stopEntityHorizontalMotion(entity);
      }

      if (right && actor.callbackMode !== 0) {
        actor.boundaryState = 1;
      }
    }
  }

  /** 2BA8 first phase: snapshot geometry and correct the sprite origin when facing changes. */
  snapshotEntityGeometryAndFacing(): void {
    for (let entity = ENTITY_CAPACITY - 1; entity >= 0; entity--) {
      const actor = requiredAt(this.game.entities.items, entity);

      if (isUnusedEntityRole(actor.role)) {
        continue;
      }

      const height = actor.y;

      actor.heightSnapshot = height;
      actor.initialYOrYCopy =
        (height - (actor.assetVariant === 8 && actor.animationFrame !== 0 ? 9 : 0)) & 255;
      actor.geometryFrame = actor.renderedFrame;
      const facing = actor.facing;

      if (facing === actor.geometryFacing) {
        continue;
      }

      actor.geometryFacing = facing;
      const correction =
        ((requiredAt(this.game.definitions.variants, actor.assetVariant).width -
          this.game.geometry.frameAnchor(actor.geometryFrame)) *
          2) &
        BYTE_MASK;

      this.game.renderer.workspace.motionCalculation =
        (this.game.renderer.workspace.motionCalculation & 65280) | (correction & 255);
      actor.x = wrapSceneX(actor.x + (facing === Facing.Left ? -correction : correction));
    }

    this.game.entities.playerAnchorCorrection =
      requiredAt(this.game.entities.items, this.game.entities.playerEntitySlot).geometryFacing ===
      Facing.Right
        ? 0
        : PLAYER_LEFT_LIMIT;
  }

  updateProjectedEntityPositions(): void {
    for (let entity = ENTITY_CAPACITY - 1; entity >= 0; entity--) {
      const actor = requiredAt(this.game.entities.items, entity);

      if (isUnusedEntityRole(actor.role)) {
        continue;
      }

      let x = Math.floor(actor.x / 2);

      if (actor.geometryFacing === Facing.Left) {
        x +=
          requiredAt(this.game.definitions.variants, actor.assetVariant).width -
          this.game.geometry.frameAnchor(actor.geometryFrame);
      }

      actor.projectedX = x & 255;
    }
  }
}

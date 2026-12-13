import { FACING_RELATIVE_OFFSETS } from '../../data/entity-rules.js';
import {
  ActionMode,
  CallbackStatus,
  decodeActionMode,
  decodeFacing,
  EntityRole,
  Facing,
  isUnusedEntityRole,
  MotionPhase,
  SoundSequence,
} from '../game-rules.js';

import { BYTE_HIGH_BIT, BYTE_MASK, LOW_NIBBLE_MASK, requiredAt } from '../encoding.js';
import type { ActionStep, CallbackName } from '../../data/action-scripts.js';

import type { GameComponents } from '../components.js';
import type { ActorUpdate } from '../actors/actor.js';
import type { SlotSearch } from './pool.js';

export interface ActionCallbackResult {
  branch: boolean;
}
export type ActionCallback = (entity: number, operandWrapped: boolean) => ActionCallbackResult;
export interface EntityActionServices {
  resolveCallback(token: CallbackName): ActionCallback;
  readCommand(entity: number): number;
  refreshCommandAndAction(entity: number): ActionResult;
  findEntityForDescriptor(descriptor: number, interactionAction: number): SlotSearch;
  allocateFromDescriptor(descriptor: number, variant: number, slot: number): boolean;
  measureNearAnchor(entity: number, selector: number): number;
  measureFarAnchor(entity: number, selector: number): number;
  replaceAsset(entity: number, variant: number): boolean;
  releaseAsset(entity: number): void;
  redrawLives(): void;
}
export type ActionResult =
  | ActorUpdate
  | { readonly kind: 'records'; readonly cursor: ActionStep | null; readonly removed: boolean };
/** EntityActionScripts owns this subsystem's values and operations. */
export class EntityActionScripts {
  constructor(readonly game: GameComponents) {}
  /** Original action records are game data. Branches select scripts, never executable entries. */
  interpretEntityActions(
    initialEntity: number,
    initialCursor: ActionStep | null,
    services: EntityActionServices,
  ): ActionResult {
    let entity = initialEntity;
    let cursor = initialCursor ?? this.game.entities.scriptBase;
    const jump = (target: ActionStep): void => {
      this.game.entities.scriptBase = target;
      cursor = target;
    };

    const initializeCount = (count: number): void => {
      const actor = requiredAt(this.game.entities.items, entity);

      actor.scriptLoopCounter = count;
      actor.scriptFlags |= BYTE_HIGH_BIT;
    };

    const clearCountAndSkip = (): void => {
      requiredAt(this.game.entities.items, entity).scriptFlags &= 127;
    };

    const callCallback = (name: CallbackName): boolean => {
      const result = services.resolveCallback(name)(entity, false);

      entity = this.game.entities.currentEntitySlot;

      return result.branch;
    };

    for (;;) {
      if (!cursor) {
        throw new Error('Actor action has no continuation');
      }

      const instruction: ActionStep = cursor;

      cursor = instruction.next;

      if (instruction.kind === 'frame') {
        const actor = requiredAt(this.game.entities.items, entity);

        if (instruction.motion !== undefined) {
          let motion = instruction.motion ^ (actor.direction & BYTE_HIGH_BIT);

          if (motion === 128) {
            motion = 0;
          }

          if (motion === 0) {
            actor.motionPhase = MotionPhase.Inactive;
          } else {
            actor.motionPacked = motion;
            actor.motionRate = (((motion & LOW_NIBBLE_MASK) << 8) | ((motion & 112) << 1)) * 3;
            actor.motionPhase = MotionPhase.Continuous;
          }
        }

        if (actor.frameSelector !== instruction.frame) {
          actor.frameSelector = instruction.frame;
          actor.framePhase = 0;
        }

        actor.frameDuration = instruction.duration;
        actor.frameDurationCopy = instruction.duration;
        const displacement = instruction.verticalDisplacement;

        this.game.entities.verticalDelta =
          displacement === 32 ? 128 : displacement & 32 ? 256 - (displacement & 31) : displacement;

        return { kind: 'records', cursor, removed: false };
      }

      switch (instruction.kind) {
        case 'selectSoundPriority': {
          const operand = instruction.selection;
          const selected = operand & 127;
          const current = this.game.audio.soundSequence;
          const oldPriority = requiredAt(this.game.audio.sequencePriorities, current);

          this.game.renderer.workspace.sourceOrOverlay =
            (this.game.renderer.workspace.sourceOrOverlay & 65280) | (oldPriority & 255);

          if (
            !(operand & BYTE_HIGH_BIT && selected === current) &&
            requiredAt(this.game.audio.sequencePriorities, selected) > oldPriority
          ) {
            this.game.audio.soundSequence = selected & 255;
            this.game.audio.initializedSoundSequence = SoundSequence.None;
          }

          entity = this.game.entities.currentEntitySlot;
          break;
        }

        case 'randomBranch': {
          const random = this.game.randomInteger(200);
          const threshold =
            instruction.threshold === 'reward'
              ? this.game.entities.rewardThreshold
              : instruction.threshold;

          if (random >= threshold) {
            jump(instruction.target);
          } else {
            // Continue with the following typed record.
          }

          break;
        }

        case 'installCallbackB':
        case 'installCallbackA': {
          const bank = instruction.kind === 'installCallbackB' ? entity + 5 : entity;

          const binding = requiredAt(this.game.entities.callbackBanks, bank);

          binding.token = instruction.callback;
          binding.replacement = instruction.replacement;

          if (bank < 5) {
            requiredAt(this.game.entities.items, bank).callbackFlagA = CallbackStatus.Enabled;
          } else {
            requiredAt(this.game.entities.items, bank - 5).callbackFlagB = CallbackStatus.Enabled;
          }

          entity = this.game.entities.currentEntitySlot;
          break;
        }

        case 'adjustLinkedGeometry': {
          if (requiredAt(this.game.entities.items, entity).linkedAnchorDelta === 128) {
            break;
          }

          if (cursor?.kind !== 'frame') {
            throw new Error('Linked geometry requires a frame');
          }

          const selector = cursor.frame;
          const linked = requiredAt(this.game.entities.items, entity).linkedSlot;
          let delta: number;

          if (requiredAt(this.game.entities.items, linked).geometryFacing === Facing.Right) {
            const anchor =
              services.measureNearAnchor(entity, selector) +
              (requiredAt(this.game.entities.items, entity).x & 255);

            delta =
              requiredAt(this.game.entities.items, entity).linkedAnchorX +
              requiredAt(this.game.entities.items, entity).linkedAnchorDelta -
              anchor;
          } else {
            const anchor =
              services.measureFarAnchor(entity, selector) +
              (requiredAt(this.game.entities.items, entity).x & 255);

            delta =
              requiredAt(this.game.entities.items, entity).linkedAnchorX +
              requiredAt(
                this.game.definitions.variants,
                requiredAt(this.game.entities.items, linked).assetVariant,
              ).linkedAnchorWidth -
              requiredAt(this.game.entities.items, entity).linkedAnchorDelta -
              anchor;
          }

          requiredAt(this.game.entities.items, entity).horizontalDelta =
            (delta + requiredAt(this.game.entities.items, entity).horizontalDelta) & 255;
          break;
        }

        case 'addBcdScore': {
          const low = instruction.scoreLow;
          const middle = instruction.scoreMiddle;

          this.game.score.addPackedBcdScore({ low, middle }, () => services.redrawLives());
          entity = this.game.entities.currentEntitySlot;
          break;
        }

        case 'subtractHealth': {
          const damage =
            instruction.damage === 'interaction'
              ? this.game.entities.interactionDamage
              : instruction.damage;

          requiredAt(this.game.entities.items, entity).health =
            Math.max(0, requiredAt(this.game.entities.items, entity).health - damage) & 255;
          break;
        }

        case 'removeEntity':
          services.releaseAsset(entity);
          requiredAt(this.game.entities.items, entity).assetVariant = 255;
          requiredAt(this.game.entities.items, entity).role = EntityRole.Unused;

          return { kind: 'records', cursor, removed: true };
        case 'replaceAssetOrBranch': {
          const operand = instruction.variant;
          const variant =
            operand & BYTE_HIGH_BIT
              ? requiredAt(this.game.entities.items, entity).previousAssetVariant
              : operand;

          if (services.replaceAsset(entity, variant)) {
            // Continue with the following typed record.
          } else {
            jump(instruction.target);
          }

          entity = this.game.entities.currentEntitySlot;
          break;
        }

        case 'restoreInterruptedScript':
          this.game.entities.scriptBase = requiredAt(
            this.game.entities.items,
            entity,
          ).interruptedScript;
          requiredAt(this.game.entities.items, entity).previousCommand =
            requiredAt(this.game.entities.items, entity).interruptedCommand & 255;
          cursor = this.game.entities.scriptBase;
          break;
        case 'callScriptSingleReturn': {
          const target = instruction.target;
          const afterCall = cursor;

          requiredAt(this.game.entities.items, entity).returnScript = afterCall;
          this.game.entities.scriptBase = target;
          cursor = this.game.entities.scriptBase;
          break;
        }

        case 'returnScriptSingleReturn':
          this.game.entities.scriptBase = requiredAt(this.game.entities.items, entity).returnScript;
          cursor = this.game.entities.scriptBase;
          break;
        case 'disableCallbackBank':
          if (instruction.bank & BYTE_HIGH_BIT) {
            requiredAt(this.game.entities.items, entity).callbackFlagB = CallbackStatus.Disabled;
          } else {
            requiredAt(this.game.entities.items, entity).callbackFlagA = CallbackStatus.Disabled;
          }

          break;
        case 'branchOnSavedCallbackDecision':
          if (this.game.entities.callbackDecision & 1) {
            // Continue with the following typed record.
          } else {
            jump(instruction.target);
          }

          break;
        case 'callCallbackAndBranch': {
          const branch = callCallback(instruction.callback);

          this.game.entities.callbackDecision = Number(branch);

          if (branch) {
            jump(instruction.target);
          } else {
            // Continue with the following typed record.
          }

          break;
        }

        case 'callCallback':
          callCallback(instruction.callback);
          break;
        case 'clearLinkState':
          requiredAt(this.game.entities.items, entity).linkedState = 0;
          break;
        case 'branchOnLinkedState':
          if (
            requiredAt(
              this.game.entities.items,
              requiredAt(this.game.entities.items, entity).linkedSlot,
            ).linkedState & BYTE_HIGH_BIT
          ) {
            jump(instruction.target);
          } else {
            // Continue with the following typed record.
          }

          break;
        case 'broadcastLinkCommand': {
          const requested = instruction.command;

          for (let other = 4; other >= 0; other--) {
            if (
              isUnusedEntityRole(requiredAt(this.game.entities.items, other).role) ||
              other === this.game.entities.currentEntitySlot ||
              requiredAt(this.game.entities.items, other).assetVariant === 9
            ) {
              continue;
            }

            requiredAt(this.game.entities.items, other).pendingCommand = requested & 255;
            requiredAt(this.game.entities.items, other).linkedSlot = entity & 255;
          }

          requiredAt(this.game.entities.items, entity).linkedState = 254;
          break;
        }

        case 'setActionMode':
          requiredAt(this.game.entities.items, entity).actionMode = decodeActionMode(
            instruction.mode,
          );
          break;
        case 'spawnLinkedEntity': {
          const { descriptor, variant, horizontal, vertical } = instruction;
          const free = this.game.entities.findFreeEntitySlot();

          if (
            !free.found ||
            !services.allocateFromDescriptor(descriptor & 127, variant, free.slot)
          ) {
            jump(instruction.target);
            break;
          }

          const created = free.slot;

          requiredAt(this.game.entities.items, created).actionMode = ActionMode.Locked;
          requiredAt(this.game.entities.items, created).actionLockTicks = 2;
          requiredAt(this.game.entities.items, created).direction =
            requiredAt(this.game.entities.items, entity).direction & 255;
          requiredAt(this.game.entities.items, created).linkedSlot = entity & 255;
          requiredAt(this.game.entities.items, created).motionPhase = requiredAt(
            this.game.entities.items,
            entity,
          ).motionPhase;
          requiredAt(this.game.entities.items, created).motionRate =
            requiredAt(this.game.entities.items, entity).motionRate & 65535;
          requiredAt(this.game.entities.items, created).motionPacked =
            requiredAt(this.game.entities.items, entity).motionPacked & 255;
          const facing =
            descriptor & BYTE_HIGH_BIT ? 0 : requiredAt(this.game.entities.items, entity).facing;

          requiredAt(this.game.entities.items, created).facing = decodeFacing(facing & 255);
          requiredAt(this.game.entities.items, created).geometryFacing = decodeFacing(facing & 255);
          let xOffset = horizontal;

          if (facing) {
            xOffset =
              (requiredAt(
                this.game.definitions.variants,
                requiredAt(this.game.entities.items, entity).assetVariant,
              ).linkedAnchorWidth -
                horizontal -
                requiredAt(
                  this.game.definitions.variants,
                  requiredAt(this.game.entities.items, created).assetVariant,
                ).linkedAnchorWidth) &
              BYTE_MASK;
          }

          const signedOffset = xOffset & BYTE_HIGH_BIT ? xOffset - 256 : xOffset;
          const x =
            (((requiredAt(this.game.entities.items, entity).x >>> 8) << 8) |
              (requiredAt(this.game.entities.items, entity).x & 255)) +
            signedOffset;

          requiredAt(this.game.entities.items, created).x =
            (x & 255) | (((x >>> 8) & 1 & 255) << 8);
          requiredAt(this.game.entities.items, created).y =
            (requiredAt(this.game.entities.items, entity).y + vertical + 1) & 255;
          requiredAt(this.game.entities.items, created).linkedSlot = entity & 255;
          requiredAt(this.game.entities.items, created).storedLinkedCommand =
            requiredAt(this.game.entities.items, entity).previousCommand & 255;
          // Continue with the following typed record.
          entity = this.game.entities.currentEntitySlot;
          break;
        }

        case 'linkSelectedEntity': {
          const descriptor = instruction.descriptor;
          const command = instruction.anchorDelta;
          const interactionAction = requiredAt(
            this.game.definitions.interactions,
            descriptor,
          ).action;

          this.game.entities.callbackResult = interactionAction & 255;
          const target = services.findEntityForDescriptor(descriptor, interactionAction);

          if (!target.found) {
            jump(instruction.target);
            break;
          }

          const linked = target.slot;

          if (linked !== this.game.entities.playerEntitySlot) {
            this.game.hud.opponentSlot = linked & 255;
          }

          if (requiredAt(this.game.entities.items, linked).role === 4) {
            this.game.session.active.bonusCounter =
              Math.min(this.game.session.active.bonusCounter + 3, 27) & 255;
          }

          requiredAt(this.game.entities.items, linked).side =
            requiredAt(this.game.entities.items, entity).direction & 255;
          requiredAt(this.game.entities.items, linked).linkedAnchorDelta = command & 255;
          requiredAt(this.game.entities.items, linked).linkedAnchorX =
            requiredAt(this.game.entities.items, entity).x & 255;
          requiredAt(this.game.entities.items, linked).pendingCommand =
            (requiredAt(this.game.definitions.interactions, descriptor).action | 128) & 255;
          requiredAt(this.game.entities.items, linked).interactionDescriptor = descriptor & 255;
          requiredAt(this.game.entities.items, linked).linkedSlot = entity & 255;
          requiredAt(this.game.entities.items, entity).linkedState = 255;
          requiredAt(this.game.entities.items, entity).targetSlot = linked & 255;
          requiredAt(this.game.entities.items, linked).storedLinkedCommand =
            requiredAt(this.game.entities.items, entity).previousCommand & 255;

          break;
        }

        case 'branchIfCommandEqual':
          if (
            services.readCommand(entity) ===
            requiredAt(this.game.entities.items, entity).previousCommand
          ) {
            jump(instruction.target);
          } else {
            // Continue with the following typed record.
          }

          break;
        case 'addFacingRelativeHorizontalDelta': {
          const direction = requiredAt(this.game.entities.items, entity).direction;
          const operand = instruction.delta;
          const delta = ((operand ^ direction) + (direction & BYTE_HIGH_BIT ? 1 : 0)) & BYTE_MASK;

          requiredAt(this.game.entities.items, entity).horizontalDelta =
            (requiredAt(this.game.entities.items, entity).horizontalDelta + delta) & 255;
          requiredAt(this.game.entities.items, entity).framePhase = 0;
          break;
        }

        case 'setFacingMode': {
          const operand = instruction.facing;
          const direction = requiredAt(this.game.entities.items, entity).direction;

          if (!(operand & BYTE_HIGH_BIT)) {
            requiredAt(this.game.entities.items, entity).facing = decodeFacing(
              (operand ^ direction) & 1 & 255,
            );
          } else if ((operand < 0xfc && operand !== 0xfa) || operand === 0xfc) {
            const saved = requiredAt(this.game.entities.items, entity).side;

            requiredAt(this.game.entities.items, entity).direction = saved & 255;

            if (operand === 0xfc) {
              requiredAt(this.game.entities.items, entity).facing = decodeFacing(
                (saved & BYTE_HIGH_BIT ? 0 : 1) & 255,
              );
            }
          } else if (operand === 0xfd) {
            const facing = direction === 0 ? 1 : 0;

            requiredAt(this.game.entities.items, entity).facing = decodeFacing(facing & 255);
            requiredAt(this.game.entities.items, entity).direction = (facing ? 255 : 0) & 255;
          } else if (operand === 0xfe) {
            requiredAt(this.game.entities.items, entity).facing = Facing.Left;
            requiredAt(this.game.entities.items, entity).direction = 255;
          } else {
            const linked = requiredAt(this.game.entities.items, entity).linkedSlot;
            let targetX = requiredAt(this.game.entities.items, linked).projectedX;

            if (operand === 0xfa) {
              targetX =
                (targetX +
                  requiredAt(
                    FACING_RELATIVE_OFFSETS,
                    requiredAt(this.game.entities.items, linked).facing,
                  )) &
                BYTE_MASK;
            }

            this.game.entities.interactionFar = (targetX - 195) & 255;
            const facing =
              ((requiredAt(this.game.entities.items, entity).projectedX - 195) & BYTE_MASK) >=
              ((targetX - 195) & BYTE_MASK)
                ? 1
                : 0;

            requiredAt(this.game.entities.items, entity).facing = decodeFacing(facing & 255);
            requiredAt(this.game.entities.items, entity).direction = (facing ? 255 : 0) & 255;
          }

          requiredAt(this.game.entities.items, entity).framePhase = 0;
          break;
        }

        case 'countedBranchWhileCommandEqual': {
          if (!(requiredAt(this.game.entities.items, entity).scriptFlags & BYTE_HIGH_BIT)) {
            initializeCount(instruction.count);
          }

          if (
            services.readCommand(entity) ===
              requiredAt(this.game.entities.items, entity).previousCommand &&
            requiredAt(this.game.entities.items, entity).scriptLoopCounter !== 0
          ) {
            requiredAt(this.game.entities.items, entity).scriptLoopCounter =
              (requiredAt(this.game.entities.items, entity).scriptLoopCounter - 1) & 255;
            jump(instruction.target);
          } else {
            clearCountAndSkip();
          }

          break;
        }

        case 'countedBranch': {
          if (!(requiredAt(this.game.entities.items, entity).scriptFlags & BYTE_HIGH_BIT)) {
            initializeCount(instruction.count);
            jump(instruction.target);
            break;
          }

          const remaining = requiredAt(this.game.entities.items, entity).scriptLoopCounter;

          if (remaining !== 0) {
            requiredAt(this.game.entities.items, entity).scriptLoopCounter = (remaining - 1) & 255;

            jump(instruction.target);
          } else {
            clearCountAndSkip();
          }

          break;
        }

        case 'jumpScript':
          jump(instruction.target);
          break;
        case 'continueIfCommandEqual':
          if (
            services.readCommand(entity) !==
            requiredAt(this.game.entities.items, entity).previousCommand
          ) {
            return services.refreshCommandAndAction(entity);
          }

          break;
        case 'branchIfFire':
          if (services.readCommand(entity) >= 16) {
            jump(instruction.target);
          } else {
            // Continue with the following typed record.
          }

          break;
        case 'refreshCommandAction':
          return services.refreshCommandAndAction(entity);
        default:
          throw new Error(`Unknown actor action ${String(instruction)}`);
      }
    }
  }
}

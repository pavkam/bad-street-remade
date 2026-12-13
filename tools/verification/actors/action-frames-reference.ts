import { ActionMode, CallbackStatus, ENTITY_CAPACITY, isUnusedEntityRole } from '../game-rules.js';
import { BYTE_HIGH_BIT, BYTE_MASK, requiredAt } from '../encoding.js';

import type { GameComponents } from '../components.js';
import type { ControlSource } from '../input/controls.js';
import type { ActionResult, EntityActionServices } from './action-script.js';

export interface EntityActionEnvironment {
  controls: ControlSource;
  redrawLives(): void;
}
/** EntityActionFrames owns this subsystem's values and operations. */
export class EntityActionFrames {
  constructor(readonly game: GameComponents) {}
  createEntityActionServices(environment: EntityActionEnvironment): EntityActionServices {
    const readCommand = (entity: number): number =>
      this.game.commands.selectEntityInputCommand(entity, environment.controls);
    const callbacks = this.game.callbackBindings.createActionCallbacks(readCommand);
    const services: EntityActionServices = {
      resolveCallback(token) {
        const callback = callbacks.get(token);

        if (!callback) {
          throw new Error(`Unknown original action callback ${token}`);
        }

        return callback;
      },
      readCommand,
      refreshCommandAndAction: (entity) => {
        const action = this.game.commands.refreshEntityCommandAndFacing(
          entity,
          environment.controls,
        );

        if (this.game.commands.initializeEntityActionScript(entity, action).restartDeathAction) {
          return this.beginRequestedEntityAction(entity, 3, services);
        }

        return this.game.actionScripts.interpretEntityActions(entity, null, services);
      },
      findEntityForDescriptor: (descriptor, interactionAction) =>
        this.game.geometry.findEntityForDescriptor(
          this.game.entities.currentEntitySlot,
          descriptor,
          interactionAction,
        ),
      allocateFromDescriptor: (descriptor, command, entity) =>
        this.game.entityAssets.initializeEntityFromDescriptor(entity, descriptor, command).accepted,
      measureNearAnchor: (entity, selector) =>
        this.game.geometry.measureNearAnchor(entity, selector),
      measureFarAnchor: (entity, selector) => this.game.geometry.measureFarAnchor(entity, selector),
      replaceAsset: (entity, variant) =>
        this.game.entityAssets.replaceEntityAssetVariant(entity, variant),
      releaseAsset: (entity) => this.game.entityAssets.releaseEntityAssetStorage(entity),
      redrawLives: () => environment.redrawLives(),
    };

    return services;
  }

  /** The old 4464 shared entry takes a command directly; it never re-enters a skipped prologue. */
  beginRequestedEntityAction(
    entity: number,
    command: number,
    services: EntityActionServices,
  ): ActionResult {
    const actor = requiredAt(this.game.entities.items, entity);

    actor.aiCommand = command & 255;
    actor.previousCommand = command & 255;

    if (actor.requestKind === 1) {
      const previousScript = this.game.entities.scriptBase;

      actor.interruptedScript = previousScript;
      actor.interruptedCommand = command & 255;
    }

    const action = this.game.commands.selectEntityActionForCommand(entity, command);

    if (this.game.commands.initializeEntityActionScript(entity, action).restartDeathAction) {
      return this.beginRequestedEntityAction(entity, 3, services);
    }

    return this.game.actionScripts.interpretEntityActions(entity, null, services);
  }

  /** Callback banks are script data. Their results explicitly decide whether to replace the script. */
  applyEntityScriptCallback(
    entity: number,
    secondBank: boolean,
    services: EntityActionServices,
  ): boolean {
    if (
      !secondBank &&
      requiredAt(this.game.entities.items, entity).actionMode >= ActionMode.Locked
    ) {
      return false;
    }

    const bank = entity + (secondBank ? 5 : 0);
    const token = requiredAt(this.game.entities.callbackBanks, bank).token;

    if (!token) {
      throw new Error('Missing callback binding');
    }

    if (!services.resolveCallback(token)(entity, false).branch) {
      return false;
    }

    if (secondBank) {
      requiredAt(this.game.entities.items, entity).callbackFlagB = CallbackStatus.Disabled;
    } else {
      requiredAt(this.game.entities.items, entity).callbackFlagA = CallbackStatus.Disabled;
    }

    this.game.entities.scriptBase = requiredAt(this.game.entities.callbackBanks, bank).replacement;

    return true;
  }

  /** 4445: one complete action update, with removal returned instead of unwinding a stack. */
  updateEntityActionFrame(
    entity: number,
    services: EntityActionServices,
  ): {
    removed: boolean;
  } {
    this.game.entities.currentEntitySlot = entity & 255;
    this.game.commands.requestEntityStaminaOrTimeoutAction(entity);
    const actor = requiredAt(this.game.entities.items, entity);

    this.game.entities.scriptBase = actor.scriptCursor;
    const requested = actor.aiCommand;
    let result: ActionResult;

    if (requested & BYTE_HIGH_BIT) {
      result = this.beginRequestedEntityAction(entity, requested & 127, services);
    } else {
      if (!(actor.callbackFlagB & BYTE_HIGH_BIT)) {
        this.applyEntityScriptCallback(entity, true, services);
      }

      if (!(actor.callbackFlagA & BYTE_HIGH_BIT)) {
        this.applyEntityScriptCallback(entity, false, services);
      }

      result = this.game.actionScripts.interpretEntityActions(entity, null, services);
    }

    if (result.removed) {
      return { removed: true };
    }

    if (result.kind === 'actor') {
      this.game.geometry.updateEntityFrameFromHeight(entity);
      actor.scriptCursor = null;
    } else {
      this.game.geometry.applyEntityVerticalDisplacement(entity);
      actor.scriptCursor = result.cursor;
    }

    return { removed: false };
  }

  advanceEntityActionFrames(services: EntityActionServices): void {
    for (let entity = ENTITY_CAPACITY - 1; entity >= 0; entity--) {
      if (
        isUnusedEntityRole(requiredAt(this.game.entities.items, entity).role) ||
        requiredAt(this.game.entities.items, entity).actionLockTicks >= 2
      ) {
        continue;
      }

      const duration = requiredAt(this.game.entities.items, entity).frameDuration;

      if (duration !== 0) {
        const remaining = (duration - 1) & BYTE_MASK;

        requiredAt(this.game.entities.items, entity).frameDuration = remaining & 255;

        if (remaining !== 0) {
          continue;
        }
      }

      this.updateEntityActionFrame(entity, services);
    }

    this.game.entities.callbackProgressCounter =
      Math.max(
        0,
        this.game.entities.callbackProgressCounter - (this.game.session.active.variant > 5 ? 3 : 2),
      ) & 255;
  }
}

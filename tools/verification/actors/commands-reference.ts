import { COMMAND_ACTIONS } from '../../data/command-actions.js';
import {
  ActionMode,
  CallbackStatus,
  ControlButton,
  decodeCommandRequest,
  ENTITY_CAPACITY,
  EntityCommand,
  Facing,
  isUnusedEntityRole,
  MotionPhase,
} from '../game-rules.js';

import { BYTE_HIGH_BIT, BYTE_MASK, requiredAt } from '../encoding.js';

import { ACTION_SCRIPTS } from '../../data/action-scripts.js';

import type { GameComponents } from '../components.js';
import type { ControlSource } from '../input/controls.js';

/** EntityCommands owns this subsystem's values and operations. */
export class EntityCommands {
  constructor(readonly game: GameComponents) {}
  /** 40B3: player controls, demo records, or the opponent's requested command. */
  selectEntityInputCommand(entity: number, controls: ControlSource): number {
    if (entity !== this.game.entities.playerEntitySlot) {
      return requiredAt(this.game.entities.items, entity).aiCommand;
    }

    if (this.game.session.mode.kind === 'attract') {
      this.game.input.demoInputCountdown = (this.game.input.demoInputCountdown - 1) & 255;

      if (this.game.input.demoInputCountdown & BYTE_HIGH_BIT) {
        const choice = this.game.randomInteger(16);

        this.game.input.demoInputCountdown =
          requiredAt(this.game.definitions.demoInputs, choice).duration & 255;
        this.game.input.demoInputMask =
          requiredAt(this.game.definitions.demoInputs, choice).controls & 255;
      }

      return this.game.input.demoInputMask;
    }

    this.game.input.readActiveControls(controls);
    const command = requiredAt(
      this.game.input.players,
      this.game.session.activePlayerOrdinal - 1,
    ).controls;

    if (this.game.entities.classifyDirectionConflict(command).conflicting) {
      return requiredAt(this.game.entities.items, entity).previousCommand;
    }

    if (
      command >= ControlButton.Attack &&
      requiredAt(this.game.entities.items, entity).facing !== Facing.Right &&
      command & ControlButton.Horizontal
    ) {
      return command ^ ControlButton.Horizontal;
    }

    return command;
  }

  /** 4024: requested actions interrupt a script only when its action table accepts them. */
  updateEntityRequestedActions(): void {
    for (let entity = ENTITY_CAPACITY - 1; entity >= 0; entity--) {
      const actor = requiredAt(this.game.entities.items, entity);

      if (isUnusedEntityRole(actor.role)) {
        continue;
      }

      const lock = (actor.actionLockTicks - 1) & BYTE_MASK;

      if (!(lock & BYTE_HIGH_BIT)) {
        actor.actionLockTicks = lock & 255;
      }

      actor.requestKind = 255;
      const request = decodeCommandRequest(actor.pendingCommand);
      const mode = actor.actionMode;

      if (request.kind !== 'none') {
        const kind = request.kind === 'interrupt' ? 1 : 2;

        actor.requestKind = kind & 255;

        if (
          (kind === 1 && mode === ActionMode.Interruptible) ||
          (kind === 2 && mode < ActionMode.Locked)
        ) {
          if (this.actionForCommand(entity, request.command) !== 0) {
            actor.aiCommand = (request.command | EntityCommand.Immediate) & 255;
            actor.frameDuration = 0;
            continue;
          }

          continue;
        }
      }

      actor.pendingCommand = EntityCommand.NoRequest & 255;
      actor.aiCommand = actor.baseCommand & 255;
    }
  }

  /** 45EF: exhausted stamina and timeout events request their original action numbers. */
  requestEntityStaminaOrTimeoutAction(entity: number): void {
    const actor = requiredAt(this.game.entities.items, entity);

    const stamina = actor.health;

    if (stamina === 0 || stamina & BYTE_HIGH_BIT) {
      if (actor.commandInterrupt & BYTE_HIGH_BIT) {
        return;
      }

      const request = actor.actionMode < ActionMode.Locked ? 131 : 3;

      actor.aiCommand = request & 255;
      actor.commandInterrupt = request & 255;

      if (request & BYTE_HIGH_BIT) {
        return;
      }
    }

    if (actor.timeoutTrigger === 0) {
      return;
    }

    if (actor.aiCommand & BYTE_HIGH_BIT) {
      return;
    }

    const immediate =
      actor.previousCommand === actor.baseCommand && actor.actionMode === ActionMode.Interruptible;

    actor.aiCommand = (immediate ? 135 : 7) & 255;
  }

  /** 46C9: direction changes have an explicit action-table result. */
  selectEntityActionForCommand(entity: number, command: number): number {
    const actor = requiredAt(this.game.entities.items, entity);

    if (actor.commandRefresh === 0) {
      actor.direction = (actor.facing === Facing.Right ? 0 : 255) & 255;
    }

    actor.commandRefresh = 0;

    return this.actionForCommand(entity, command);
  }

  actionForCommand(entity: number, command: number): number {
    const actions = requiredAt(this.game.entities.items, entity).commandActions;

    if (actions === COMMAND_ACTIONS[0] && command >= 16 && command < 32) {
      return requiredAt(this.game.entities.stageActionLookup, command - 16);
    }

    return command === 255 ? actions.fallback : requiredAt(actions.commands, command & 127);
  }

  /** 469A: resolve controls and facing before looking up the corresponding action. */
  refreshEntityCommandAndFacing(entity: number, controls: ControlSource): number {
    const command = this.selectEntityInputCommand(entity, controls);

    const actor = requiredAt(this.game.entities.items, entity);

    actor.previousCommand = command & 255;

    if (command < ControlButton.Attack && command & ControlButton.Horizontal) {
      const facing = command & ControlButton.Left ? Facing.Left : Facing.Right;

      if (facing !== actor.facing) {
        actor.facing = facing;
        actor.framePhase = 0;
      }
    }

    return this.selectEntityActionForCommand(entity, command);
  }

  /** 474A: the original stack escape becomes a typed request to use death action three. */
  initializeEntityActionScript(
    entity: number,
    action: number,
  ): {
    restartDeathAction: boolean;
  } {
    const actor = requiredAt(this.game.entities.items, entity);

    const stamina = actor.health;

    if (
      (stamina === 0 || stamina & BYTE_HIGH_BIT) &&
      actor.actionMode < ActionMode.Locked &&
      !(actor.commandInterrupt & BYTE_HIGH_BIT)
    ) {
      actor.commandInterrupt = 128;

      return { restartDeathAction: true };
    }

    this.game.entities.scriptBase = requiredAt(ACTION_SCRIPTS, action & 127);
    actor.scriptFlags = 0;
    actor.actionMode = ActionMode.Interruptible;
    actor.motionRate = 0;
    actor.motionPacked = 0;
    actor.linkedState = 1;
    actor.callbackMode = 1;
    actor.motionPhase = MotionPhase.Inactive;
    actor.callbackFlagB = CallbackStatus.Disabled;

    return { restartDeathAction: false };
  }
}

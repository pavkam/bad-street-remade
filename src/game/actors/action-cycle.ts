import { ActionMode, type ActionSelection, LinkedState, sameIdentity } from './action.js';
import type { ActorServices, ActorUpdate } from './actor.js';
import { isDepleted } from './actor-world.js';
import {
  ActorDirection,
  BoundaryMode,
  Facing,
  FramePhase,
  MotionPhase,
} from '../entities/motion-rules.js';
import { ControlButton } from '../input/control-button.js';
import type { GameActor } from './game-actor.js';

/**
 * The cycle every actor runs once per update: prepare the request, then advance the animation,
 * starting a new action when one was requested (an interruption, a death, a timeout) or the
 * current one has finished and the actor refreshes. The state it works on lives on the actor.
 */

export function prepareAction(actor: GameActor): void {
  actor.state.actionLockTicks = Math.max(0, actor.state.actionLockTicks - 1);
  const request = actor.control.pending;

  actor.control.requestPolicy = request?.policy ?? 'none';
  const mode = actor.state.actionMode;

  if (
    request &&
    ((request.policy === 'interrupt' && mode === ActionMode.Interruptible) ||
      (request.policy === 'forced' && mode < ActionMode.Locked))
  ) {
    if (request.selection.behavior.acceptsRequest) {
      actor.control.desiredSelection = request.selection;
      actor.control.immediate = true;
      actor.state.frameDuration = 0;
      actor.state.frameStarted = false;
    }

    return;
  }

  actor.control.pending = null;
  actor.control.desiredSelection = actor.defaultSelection;
  actor.control.immediate = false;
}

function requestLifecycleAction(actor: GameActor): void {
  if (isDepleted(actor.state.health)) {
    if (actor.control.death === 'immediate' || actor.control.death === 'guarded') {
      return;
    }

    const immediate = actor.state.actionMode < ActionMode.Locked;

    actor.control.desiredSelection = actor.deathResponse();
    actor.control.immediate = immediate;
    actor.control.death = immediate ? 'immediate' : 'queued';

    if (immediate) {
      return;
    }
  }

  if (!actor.state.timeoutTrigger || actor.control.immediate) {
    return;
  }

  const immediate =
    sameIdentity(actor.control.lastSelection?.identity, actor.defaultSelection.identity) &&
    actor.state.actionMode === ActionMode.Interruptible;

  actor.control.desiredSelection = actor.timeoutResponse();
  actor.control.immediate = immediate;
}

function selectFacing(actor: GameActor, selection: ActionSelection): void {
  actor.state.direction =
    actor.state.facing === Facing.Right ? ActorDirection.Right : ActorDirection.Left;
  actor.control.lastSelection = selection;
}

function startSelection(actor: GameActor, selection: ActionSelection): boolean {
  if (
    isDepleted(actor.state.health) &&
    actor.state.actionMode < ActionMode.Locked &&
    actor.control.death !== 'immediate' &&
    actor.control.death !== 'guarded'
  ) {
    actor.control.death = 'guarded';

    return false;
  }

  actor.state.actionMode = ActionMode.Interruptible;
  actor.state.motionRate = 0;
  actor.state.movingLeft = false;
  actor.state.linkedState = LinkedState.Idle;
  actor.state.boundaryMode = BoundaryMode.Offscreen;
  actor.state.motionPhase = MotionPhase.Inactive;
  actor.beginBehavior(selection.behavior);

  return true;
}

export function beginAction(
  actor: GameActor,
  selection: ActionSelection,
  services: ActorServices,
): ActorUpdate {
  actor.control.desiredSelection = selection;
  actor.control.immediate = false;
  actor.control.lastSelection = selection;

  if (actor.control.requestPolicy === 'interrupt') {
    actor.saveCurrentAction();
    actor.control.resumeSelection = selection;
  }

  selectFacing(actor, selection);

  if (!startSelection(actor, selection)) {
    return beginAction(actor, actor.deathResponse(), services);
  }

  return actor.advance(services);
}

export function refreshAction(actor: GameActor, services: ActorServices): ActorUpdate {
  const selection = actor.readSelection(services.controls);
  const input = selection.identity;

  actor.control.lastSelection = selection;
  const facing =
    input.kind === 'input' &&
    input.buttons < ControlButton.Attack &&
    input.buttons & ControlButton.Horizontal
      ? input.buttons & ControlButton.Left
        ? Facing.Left
        : Facing.Right
      : selection.facingOnRefresh;

  if (facing !== undefined && facing !== actor.state.facing) {
    actor.state.facing = facing;
    actor.state.framePhase = FramePhase.Pending;
  }

  selectFacing(actor, selection);

  if (!startSelection(actor, selection)) {
    return beginAction(actor, actor.deathResponse(), services);
  }

  return actor.advance(services);
}

export function advanceAnimation(actor: GameActor, services: ActorServices): void {
  if (actor.state.actionLockTicks >= 2) {
    return;
  }

  if (actor.state.frameDuration > 0) {
    actor.state.frameStarted = false;

    if (--actor.state.frameDuration > 0) {
      return;
    }
  }

  actor.game.entities.currentEntitySlot = actor.slot;
  requestLifecycleAction(actor);
  let result: ActorUpdate;

  if (actor.control.immediate) {
    result = beginAction(actor, actor.control.desiredSelection ?? actor.defaultSelection, services);
  } else {
    actor.beforeFrame(services);
    result = actor.advance(services);
  }

  if (!result.removed) {
    actor.game.geometry.updateEntityFrameFromHeight(actor.slot);
  }
}

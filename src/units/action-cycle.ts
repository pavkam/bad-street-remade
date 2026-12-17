import { type ActionIdentity, type ActionSelection, sameIdentity } from './action.js';
import { type Actor, type ActorServices, type ActorUpdate, isDepleted } from './actor.js';
import { BoundaryMode, Facing, headingOf } from './facing.js';
import { HoldState } from '../combat/hold.js';
import { Interruption, isLocked } from './state.js';

/**
 * The cycle every actor runs once per frame: prepare the request, then advance the animation,
 * starting a new action when one was requested (an interruption, a death, a timeout) or the
 * current one has finished and the actor refreshes. The state it works on lives on the actor.
 */

export function prepareAction(actor: Actor): void {
  actor.state.actionLockTicks = Math.max(0, actor.state.actionLockTicks - 1);
  const request = actor.control.pending;

  actor.control.interruptRequested = request?.policy === 'interrupt';
  const mode = actor.state.actionMode;

  if (
    request &&
    ((request.policy === 'interrupt' && mode === Interruption.ByAnything) ||
      (request.policy === 'forced' && mode < Interruption.ByNothing))
  ) {
    // An actor that does not react to the request keeps it pending and leaves everything else as it is.
    if (request.selection) {
      actor.control.next = { selection: request.selection, startsNow: true };
      actor.state.shownFrame.framesLeft = 0;
      actor.state.shownFrame.justStarted = false;
    }

    return;
  }

  actor.control.pending = null;
  actor.control.next = null;
}

function requestLifecycleAction(actor: Actor): void {
  if (isDepleted(actor.state.health)) {
    if (actor.control.dying) {
      return;
    }

    // An action that may not be broken in on is not broken by the death either: the death waits as
    // the next action, and is asked for again each update until the action ends and starts it.
    const immediate = actor.state.actionMode < Interruption.ByNothing;

    actor.control.next = { selection: actor.deathResponse(), startsNow: immediate };
    actor.control.dying = immediate;

    if (immediate) {
      return;
    }
  }

  if (!actor.state.timeout.passed || actor.control.next?.startsNow) {
    return;
  }

  const immediate =
    sameIdentity(actor.control.lastSelection?.identity, actor.defaultSelection.identity) &&
    actor.state.actionMode === Interruption.ByAnything;

  actor.control.next = { selection: actor.timeoutResponse(), startsNow: immediate };
}

function selectFacing(actor: Actor, selection: ActionSelection): void {
  actor.state.direction = headingOf(actor.state.facing);
  actor.control.lastSelection = selection;
}

function startSelection(actor: Actor, selection: ActionSelection): boolean {
  if (
    isDepleted(actor.state.health) &&
    actor.state.actionMode < Interruption.ByNothing &&
    !actor.control.dying
  ) {
    // A depleted actor that may be interrupted dies instead of starting this action (the end of a combo
    // refreshes into the next action after the health ran out): the death is chosen from here on.
    actor.control.dying = true;

    return false;
  }

  actor.setInterruption(Interruption.ByAnything);
  actor.state.motion.speed = 0;
  actor.state.holdState = HoldState.Idle;
  actor.state.boundaryMode = BoundaryMode.Returning;
  actor.state.motion.framesLeft = undefined;
  actor.beginBehavior(selection.behavior);

  return true;
}

export function beginAction(
  actor: Actor,
  selection: ActionSelection,
  services: ActorServices,
): ActorUpdate {
  // A value, not none: a refresh in this same update reads the selection just begun, not the default.
  actor.control.next = { selection, startsNow: false };
  actor.control.lastSelection = selection;

  if (actor.control.interruptRequested) {
    actor.setAsideAction(selection);
  }

  selectFacing(actor, selection);

  if (!startSelection(actor, selection)) {
    return beginAction(actor, actor.deathResponse(), services);
  }

  return actor.advance(services);
}

/** The way the held directions turn the player, if any; an attack turns nobody. */
function heldFacing(identity: ActionIdentity): Facing | undefined {
  if (identity.kind !== 'input' || identity.buttons.has('attack')) {
    return undefined;
  }

  if (identity.buttons.has('left')) {
    return Facing.Left;
  }

  return identity.buttons.has('right') ? Facing.Right : undefined;
}

export function refreshAction(actor: Actor, services: ActorServices): ActorUpdate {
  const selection = actor.readSelection();

  actor.control.lastSelection = selection;
  const facing = heldFacing(selection.identity) ?? selection.facingOnRefresh;

  if (facing !== undefined && facing !== actor.state.facing) {
    actor.state.facing = facing;
    actor.state.poseChanged = true;
  }

  selectFacing(actor, selection);

  if (!startSelection(actor, selection)) {
    return beginAction(actor, actor.deathResponse(), services);
  }

  return actor.advance(services);
}

export function advanceAnimation(actor: Actor, services: ActorServices): void {
  if (isLocked(actor.state)) {
    return;
  }

  if (actor.state.shownFrame.framesLeft > 0) {
    actor.state.shownFrame.justStarted = false;

    if (--actor.state.shownFrame.framesLeft > 0) {
      return;
    }
  }

  requestLifecycleAction(actor);
  let update: ActorUpdate;

  const next = actor.control.next;

  if (next?.startsNow) {
    update = beginAction(actor, next.selection, services);
  } else {
    actor.beforeFrame(services);
    update = actor.advance(services);
  }

  if (!update.removed) {
    actor.game.geometry.updateFloorStanding(actor.state);
  }
}

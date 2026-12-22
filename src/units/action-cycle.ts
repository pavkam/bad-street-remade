import { takeBlow, updateFloorStanding } from './geometry.js';
import { type ActionSelection, sameIdentity } from './action.js';
import type { Unit } from './unit.js';
import { headingOf } from './facing.js';
import { roamAndReturn } from './movement.js';
import { HoldState } from './hold.js';
import { Interruption, isDepleted, isLocked } from './state.js';

/**
 * The cycle every unit runs once per frame: prepare the request, then advance the animation,
 * starting a new action when one was requested (an interruption, a death, a timeout) or the
 * current one has finished and the unit refreshes. The state it works on lives on the unit.
 */

export function prepareAction(unit: Unit): void {
  unit.state.actionLockTicks = Math.max(0, unit.state.actionLockTicks - 1);
  const request = unit.control.pending;

  unit.control.interruptRequested = request?.policy === 'interrupt';
  const mode = unit.state.actionMode;

  if (
    request &&
    ((request.policy === 'interrupt' && mode === Interruption.ByAnything) ||
      (request.policy === 'forced' && mode < Interruption.ByNothing))
  ) {
    // A unit that does not react to the request keeps it pending and leaves everything else as it is.
    if (request.selection) {
      unit.control.next = {
        selection: request.selection,
        startsNow: true,
        ...(request.struck && { struck: request.struck }),
      };
      unit.state.shownFrame.framesLeft = 0;
      unit.state.shownFrame.justStarted = false;
    }

    return;
  }

  unit.control.pending = null;
  unit.control.next = null;
}

function requestLifecycleAction(unit: Unit): void {
  if (isDepleted(unit.state.health)) {
    if (unit.control.dying) {
      return;
    }

    // An action that may not be broken in on is not broken by the death either: the death waits as
    // the next action, and is asked for again each update until the action ends and starts it.
    const immediate = unit.state.actionMode < Interruption.ByNothing;

    unit.control.next = { selection: unit.answerToDeath(), startsNow: immediate };
    unit.control.dying = immediate;

    if (immediate) {
      return;
    }
  }

  if (!unit.state.timeout.passed || unit.control.next?.startsNow) {
    return;
  }

  const immediate =
    sameIdentity(unit.control.lastSelection?.identity, unit.defaultSelection.identity) &&
    unit.state.actionMode === Interruption.ByAnything;

  unit.control.next = { selection: unit.answerToTimeout(), startsNow: immediate };
}

function selectFacing(unit: Unit, selection: ActionSelection): void {
  unit.state.direction = headingOf(unit.state.facing);
  unit.control.lastSelection = selection;
}

function startSelection(unit: Unit, selection: ActionSelection): boolean {
  if (
    isDepleted(unit.state.health) &&
    unit.state.actionMode < Interruption.ByNothing &&
    !unit.control.dying
  ) {
    // A depleted unit that may be interrupted dies instead of starting this action (the end of a combo
    // refreshes into the next action after the health ran out): the death is chosen from here on.
    unit.control.dying = true;

    return false;
  }

  unit.setInterruption(Interruption.ByAnything);
  unit.state.motion.speed = 0;
  unit.state.holdState = HoldState.Idle;
  roamAndReturn(unit.state);
  unit.state.motion.framesLeft = undefined;
  unit.beginBehavior(selection.behavior);

  return true;
}

/** Start the selected move immediately, including its first step. */
export function beginAction(unit: Unit, selection: ActionSelection): void {
  // A value, not none: a refresh in this same update reads the selection just begun, not the default.
  unit.control.next = { selection, startsNow: false };
  unit.control.lastSelection = selection;

  if (unit.control.interruptRequested) {
    unit.setAsideAction(selection);
  }

  selectFacing(unit, selection);

  if (!startSelection(unit, selection)) {
    beginAction(unit, unit.answerToDeath());

    return;
  }

  unit.advance();
}

/** Read a fresh selection, apply its facing and start it in the current turn. */
export function refreshAction(unit: Unit): void {
  const selection = unit.readSelection();

  unit.control.lastSelection = selection;
  const { facingOnRefresh: facing } = selection;

  if (facing !== undefined && facing !== unit.state.facing) {
    unit.state.facing = facing;
    unit.state.poseChanged = true;
  }

  selectFacing(unit, selection);

  if (!startSelection(unit, selection)) {
    beginAction(unit, unit.answerToDeath());

    return;
  }

  unit.advance();
}

/** Finish a pose hold or continue the selected move, then settle an actor still in play. */
export function advanceAnimation(unit: Unit): void {
  if (isLocked(unit.state)) {
    return;
  }

  if (unit.state.shownFrame.framesLeft > 0) {
    unit.state.shownFrame.justStarted = false;

    if (--unit.state.shownFrame.framesLeft > 0) {
      return;
    }
  }

  requestLifecycleAction(unit);

  const next = unit.control.next;

  if (next?.startsNow) {
    if (next.struck) {
      takeBlow(unit.state, next.struck);
    }

    beginAction(unit, next.selection);
  } else {
    unit.beforeFrame();
    unit.advance();
  }

  if (!unit.removed) {
    updateFloorStanding(unit.state);
  }
}

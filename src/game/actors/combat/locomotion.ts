import { ActionMode } from '../action.js';
import type { ActorSequence } from '../actor.js';
import type { GameActor } from '../game-actor.js';
import { EFFECT_MOVES } from '../shared/effect-moves.js';
import { moves as mafiosoMoves } from '../mafioso/moves.js';
import { MOVEMENT_MOVES } from '../shared/movement-moves.js';
import { moves as playerMoves } from '../player/moves.js';

/** What the walking, leaving and guarding scripts ask of the actor that runs them. */
export type LocomotionHost = Pick<
  GameActor,
  | 'clearBoundaryModeAndCheckExitBand'
  | 'commandUnchanged'
  | 'face'
  | 'nudge'
  | 'presentFrame'
  | 'presentFrames'
  | 'refresh'
  | 'remove'
  | 'repeat'
  | 'state'
  | 'stopReaction'
>;

/** A dead actor lies still for its rests, then is removed. */
export function* timedRemoval(host: LocomotionHost): ActorSequence {
  const move = EFFECT_MOVES.timedRemoval;

  host.state.actionMode = ActionMode.Locked;

  do {
    yield host.presentFrame(move.lieStill);
  } while (host.repeat(move.extraRests));

  yield host.remove();
}

export function* standardWalk(host: LocomotionHost): ActorSequence {
  yield* host.presentFrames(mafiosoMoves.walk.stride);
}

export function* fourFrameWalk(host: LocomotionHost): ActorSequence {
  yield* host.presentFrames(MOVEMENT_MOVES.fourFrameWalk.stride);
}

export function* standardExit(host: LocomotionHost): ActorSequence {
  yield* walkOffLeft(host, () => standardWalk(host));
}

export function* fourFrameExit(host: LocomotionHost): ActorSequence {
  yield* walkOffLeft(host, () => fourFrameWalk(host));
}

/** Walks left, one stride at a time, until clear of the screen, then leaves the scene. */
function* walkOffLeft(host: LocomotionHost, stride: () => ActorSequence): ActorSequence {
  for (;;) {
    host.state.actionMode = ActionMode.Interruptible;
    host.face('left');
    host.stopReaction('interruptible');
    host.stopReaction('always');

    if (host.clearBoundaryModeAndCheckExitBand()) {
      yield host.remove();

      return;
    }

    yield* stride();
  }
}

/** Ducks and holds the guard for as long as the command is unchanged, then refreshes. */
export function* heldGuard(host: LocomotionHost): ActorSequence {
  const move = playerMoves.heldGuard;

  host.nudge(move.duck.shiftBefore);
  yield host.presentFrame(move.duck.frame);
  host.nudge(move.ready.shiftBefore);

  do {
    yield host.presentFrame(move.ready.frame);
  } while (host.commandUnchanged());

  yield host.refresh();
}

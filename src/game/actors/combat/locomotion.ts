import { passesFor, step } from '../shared/frames.js';
import { ActionMode } from '../action.js';
import type { ActorSequence } from '../actor.js';
import type { CombatantActor } from '../combatant.js';
import { EFFECT_MOVES } from '../shared/effect-moves.js';
// The standard walk is the mafioso's stride; every walking family shares it.
import { moves as mafiosoMoves } from '../mafioso/moves.js';
import { MOVEMENT_MOVES } from '../shared/movement-moves.js';
// The held guard is the player's own move, which other actors use when a hit is guarded.
import { moves as playerMoves } from '../player/moves.js';

/** The poses an enemy shows under the player's guard, as the player's guard holds them. */
const GUARD_FRAMES = {
  duck: step('guardDuck', { hold: 2 }),
  ready: step('guardReady'),
};

/** A dead actor lies still for its rests, then is removed. */
export function* timedRemoval(actor: CombatantActor): ActorSequence {
  const move = EFFECT_MOVES.timedRemoval;

  actor.state.actionMode = ActionMode.Locked;

  do {
    yield actor.presentFrame(move.lieStill);
  } while (actor.sharedCountLeft(passesFor(move.extraRests)));

  yield actor.remove();
}

export function* standardWalk(actor: CombatantActor): ActorSequence {
  yield* actor.presentFrames(mafiosoMoves.walk.stride);
}

export function* fourFrameWalk(actor: CombatantActor): ActorSequence {
  yield* actor.presentFrames(MOVEMENT_MOVES.fourFrameWalk.stride);
}

export function* standardExit(actor: CombatantActor): ActorSequence {
  yield* walkOffLeft(actor, () => standardWalk(actor));
}

export function* fourFrameExit(actor: CombatantActor): ActorSequence {
  yield* walkOffLeft(actor, () => fourFrameWalk(actor));
}

/** Walks left, one stride at a time, until clear of the screen, then leaves the scene. */
function* walkOffLeft(actor: CombatantActor, stride: () => ActorSequence): ActorSequence {
  for (;;) {
    actor.state.actionMode = ActionMode.Interruptible;
    actor.face('left');
    actor.stopReaction('interruptible');
    actor.stopReaction('always');

    if (actor.clearBoundaryModeAndCheckExitBand()) {
      yield actor.remove();

      return;
    }

    yield* stride();
  }
}

/** Ducks and holds the guard for as long as the command is unchanged, then refreshes. */
export function* heldGuard(actor: CombatantActor): ActorSequence {
  const move = playerMoves.heldGuard;

  actor.nudge(move.duck.shiftBefore);
  yield actor.presentFrame(GUARD_FRAMES.duck);
  actor.nudge(move.ready.shiftBefore);

  do {
    yield actor.presentFrame(GUARD_FRAMES.ready);
  } while (actor.commandUnchanged());

  yield actor.refresh();
}

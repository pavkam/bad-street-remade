import type { ActorSequence } from '../actor.js';
import type { CombatantActor } from '../combatant.js';
import { EFFECT_MOVES } from '../shared/effect-moves.js';
// The standard walk is the mafioso's stride; every walking family shares it.
import { moves as mafiosoMoves } from '../mafioso/moves.js';
import { MOVEMENT_MOVES } from '../shared/movement-moves.js';
import { Interruption } from '../../entities/pool.js';

/** A dead actor lies still for its rests, then is removed. */
export function* timedRemoval(actor: CombatantActor): ActorSequence {
  const move = EFFECT_MOVES.timedRemoval;

  const rests = actor.countedPasses(move.rests);

  do {
    yield actor.presentFrame(move.lieStill);
  } while (rests.another());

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
    actor.setInterruption(Interruption.ByAnything);
    actor.face('left');
    actor.stopReaction('interruptible');
    actor.stopReaction('always');

    actor.stopHoldingInsideField();

    if (actor.isInExitBand()) {
      yield actor.remove();

      return;
    }

    yield* stride();
  }
}

import { passesFor } from '../shared/frames.js';
import { ActionMode } from '../action.js';
import type { ActorSequence } from '../actor.js';
import type { CombatantActor } from '../combatant.js';
import { COMBAT_MOVES } from '../shared/combat-moves.js';
import { struggleFree } from './transform.js';

/** The lifted actor is thrown down: the slam costs it health and scores for the attacker. */
function* slamDown(
  actor: CombatantActor,
  move: typeof COMBAT_MOVES.heldLiftReaction,
): ActorSequence {
  actor.nudge(move.slamShift);
  yield actor.presentFrame(move.slamDrop);
  actor.stopReaction('always');
  actor.loseStamina(move.healthCost);
  actor.award(move.scoreAward);

  do {
    yield actor.presentFrame(move.slam);
  } while (actor.sharedCountLeft(passesFor(move.slamCycles)));

  actor.replaceAsset(move.restoreVariant);
}

export function* heldLiftReaction(actor: CombatantActor): ActorSequence {
  const move = COMBAT_MOVES.heldLiftReaction;

  actor.react('always', () => !actor.linkedCommandMatches(), {
    create: () => finishLiftReaction(actor),
  });
  actor.state.actionMode = ActionMode.Locked;
  actor.face('attacker');
  actor.alignLinkedAnchor(move.alignPose);
  yield actor.presentFrame(move.grabbed);

  if (actor.replaceAsset(move.heldVariant)) {
    actor.react('always', () => !actor.linkedCommandMatches(), {
      create: () => restoreLiftAsset(actor),
    });
    yield* actor.playSteps(move.lift);

    if (actor.currentRoleIsFatty()) {
      actor.restoreMusicAfterImpactSound();

      if (actor.replaceAsset(move.restoreVariant)) {
        yield* struggleFree(actor, move.fattyStruggle);

        return;
      }
    } else {
      yield* slamDown(actor, move);
    }
  }

  yield actor.presentFrame(move.released);
  yield actor.refresh();
}

export function* restoreLiftAsset(actor: CombatantActor): ActorSequence {
  const move = COMBAT_MOVES.restoreLiftAsset;

  actor.replaceAsset(move.restoreVariant);
  yield actor.presentFrame(move.released);
  yield actor.refresh();
}

export function* finishLiftReaction(actor: CombatantActor): ActorSequence {
  yield actor.presentFrame(COMBAT_MOVES.finishLiftReaction.released);
  yield actor.refresh();
}

export function* heldComboReaction(actor: CombatantActor): ActorSequence {
  const move = COMBAT_MOVES.heldComboReaction;

  for (;;) {
    actor.react('always', () => actor.linkedRecoveryReady(), {
      create: () => finishComboReaction(actor),
    });
    actor.state.actionMode = ActionMode.Locked;
    actor.face('attacker');
    actor.loseStamina(move.healthCost);
    actor.award(move.scoreAward);

    do {
      actor.nudge(move.pullShift);
      actor.alignLinkedAnchor(move.alignPose);
      yield actor.presentFrame(move.pulled);
      actor.nudge(move.pushShift);
      yield actor.presentFrame(move.pushed);
    } while (actor.sharedCountLeft(passesFor(move.cycles)) || actor.isStaminaDepleted());
  }
}

export function* finishComboReaction(actor: CombatantActor): ActorSequence {
  actor.state.actionMode = ActionMode.Interruptible;
  yield actor.refresh();
}

import type { ActorSequence } from '../actor.js';
import type { CombatantActor } from '../combatant.js';
import { COMBAT_MOVES } from '../shared/combat-moves.js';
import { holdUntilLetGo } from './held-strike.js';
import { struggleFree } from './transform.js';
import { Interruption } from '../../playfield/slots.js';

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

  const slamCycles = actor.countedPasses(move.slamCycles);

  do {
    yield actor.presentFrame(move.slam);
  } while (slamCycles.another());

  actor.changeSize(move.restoreSize);
}

export function* heldLiftReaction(actor: CombatantActor): ActorSequence {
  const move = COMBAT_MOVES.heldLiftReaction;

  actor.react('always', () => !actor.partnerCommandMatches(), {
    create: () => finishLiftReaction(actor),
  });
  actor.face('attacker');
  actor.alignPartnerAnchor(move.alignPose);
  yield actor.presentFrame(move.grabbed);

  if (actor.changeSize(move.heldSize)) {
    actor.react('always', () => !actor.partnerCommandMatches(), {
      create: () => restoreLiftAsset(actor),
    });
    yield* actor.playSteps(move.lift);

    if (actor.tooHeavyToLift) {
      actor.endHeldStrikeSound();

      if (actor.changeSize(move.restoreSize)) {
        yield* struggleFree(actor, move.shakeOff);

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

  actor.changeSize(move.restoreSize);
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
    holdUntilLetGo(actor, () => finishComboReaction(actor));
    actor.face('attacker');
    actor.loseStamina(move.healthCost);
    actor.award(move.scoreAward);

    do {
      actor.nudge(move.pullShift);
      actor.alignPartnerAnchor(move.alignPose);
      yield actor.presentFrame(move.pulled);
      actor.nudge(move.pushShift);
      yield actor.presentFrame(move.pushed);
    } while (actor.carriedCountLeft(move.cycles) || actor.isStaminaDepleted());
  }
}

export function* finishComboReaction(actor: CombatantActor): ActorSequence {
  actor.setInterruption(Interruption.ByAnything);
  yield actor.refresh();
}

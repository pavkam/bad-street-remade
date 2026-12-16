import { canRecoverFromLinkedAttack, hasLinkedAttackerMovedOn } from '../action.js';
import type { ActorSequence } from '../actor.js';
import type { CombatantActor } from '../combatant.js';
import { COMBAT_MOVES } from '../shared/combat-moves.js';
import { skidAway } from './knockback.js';

/** A hold that ends when the attacker may be left: finished as the move says, or at once once the attacker has moved on. */
export function holdUntilLetGo(actor: CombatantActor, finish: () => ActorSequence): void {
  actor.whenHoldEnds({
    ends: canRecoverFromLinkedAttack,
    movedOn: hasLinkedAttackerMovedOn,
    finish,
    recover: () => refreshAtOnce(actor),
  });
}

function* refreshAtOnce(actor: CombatantActor): ActorSequence {
  yield actor.refresh();
}

export function* heldStrikeReaction(actor: CombatantActor): ActorSequence {
  const move = COMBAT_MOVES.heldStrikeReaction;

  holdUntilLetGo(actor, () => finishHeldStrikeReaction(actor));
  actor.face('attacker');
  actor.nudge(move.pullShift);
  actor.alignPartnerAnchor(move.alignPose);
  yield actor.presentFrame(move.hit);
  actor.nudge(move.swayShift);
  yield actor.presentFrame(move.sway);
  actor.face('forward');
  actor.nudge(move.swayShift);
  yield actor.presentFrame(move.lean);

  for (;;) {
    actor.loseStamina(move.healthCost);
    actor.award(move.scoreAward);

    do {
      actor.face('backward');
      actor.nudge(move.lungeShift);
      yield actor.presentFrame(move.swayBackLean);
      actor.nudge(move.swayShift);
      yield actor.presentFrame(move.swayBackUpright);
      actor.face('forward');
      actor.nudge(move.swayShift);
      yield actor.presentFrame(move.swayBackReturn);
    } while (actor.isStaminaDepleted());
  }
}

export function* finishHeldStrikeReaction(actor: CombatantActor): ActorSequence {
  const move = COMBAT_MOVES.finishHeldStrikeReaction;

  actor.face('partner');
  actor.face('reverse');
  actor.face('backward');
  actor.loseStamina(move.healthCost);
  actor.award(move.scoreAward);
  yield* skidAway(actor, move.skid);
  yield actor.refresh();
}

import { canRecoverFromLinkedAttack, hasLinkedAttackerMovedOn } from '../../../combat/hold.js';
import type { ActorSequence } from '../../actor.js';
import type { Fighter } from '../fighter.js';
import { sheet as playerSheet } from '../../player/poses.js';
import { step } from '../../shared/frames.js';
import { skidAway } from './knockback.js';

/** A hold that ends when the attacker may be left: finished as the move says, or at once once the attacker has moved on. */
export function holdUntilLetGo(actor: Fighter, finish: () => ActorSequence): void {
  actor.whenHoldEnds({
    ends: canRecoverFromLinkedAttack,
    movedOn: hasLinkedAttackerMovedOn,
    finish,
    recover: () => refreshAtOnce(actor),
  });
}

function* refreshAtOnce(actor: Fighter): ActorSequence {
  yield actor.refresh();
}

/** The victim is pulled in, then sways to one side and lunges to the other. */
const PULL_SHIFT = -12;
const SWAY_SHIFT = -28;
const LUNGE_SHIFT = 56;

export function* heldStrikeReaction(actor: Fighter): ActorSequence {
  holdUntilLetGo(actor, () => finishHeldStrikeReaction(actor));
  actor.face('attacker');
  actor.nudge(PULL_SHIFT);
  actor.alignPartnerAnchor(playerSheet.poses.Ready);
  yield actor.presentFrame(step('recoil', { hold: 3, ground: true }));
  actor.nudge(SWAY_SHIFT);
  yield actor.presentFrame(step('stance', { hold: 4 }));
  actor.face('forward');
  actor.nudge(SWAY_SHIFT);
  yield actor.presentFrame(step('recoil', { hold: 4 }));

  for (;;) {
    actor.payBlow(actor.game.rules.blows.heldStrike);

    do {
      actor.face('backward');
      actor.nudge(LUNGE_SHIFT);
      yield actor.presentFrame(step('recoil', { hold: 3 }));
      actor.nudge(SWAY_SHIFT);
      yield actor.presentFrame(step('stance', { hold: 3 }));
      actor.face('forward');
      actor.nudge(SWAY_SHIFT);
      yield actor.presentFrame(step('recoil', { hold: 3 }));
    } while (actor.isStaminaDepleted());
  }
}

export function* finishHeldStrikeReaction(actor: Fighter): ActorSequence {
  actor.face('partner');
  actor.face('reverse');
  actor.face('backward');
  actor.payBlow(actor.game.rules.blows.heldStrikeEnd);
  yield* skidAway(actor);
  yield actor.refresh();
}

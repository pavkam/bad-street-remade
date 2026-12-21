import { canRecoverFromLinkedAttack, hasLinkedAttackerMovedOn } from '../../hold.js';
import type { Fighter } from '../fighter.js';
import { Contact } from '../index.js';
import { step } from '../../shared/frames.js';
import { skidAway } from './knockback.js';
import type { UnitSequence } from '../../unit-script.js';

/** A hold that ends when the attacker may be left: finished as the move says, or at once once the attacker has moved on. */
export function holdUntilLetGo(unit: Fighter, finish: () => UnitSequence): void {
  unit.whenHoldEnds({
    ends: canRecoverFromLinkedAttack,
    movedOn: hasLinkedAttackerMovedOn,
    finish,
    recover: () => refreshAtOnce(unit),
  });
}

function* refreshAtOnce(unit: Fighter): UnitSequence {
  yield unit.refresh();
}

/** The victim is pulled in, then sways to one side and lunges to the other. */
const PULL_SHIFT = -12;
const SWAY_SHIFT = -28;
const LUNGE_SHIFT = 56;

export function* heldStrikeReaction(unit: Fighter): UnitSequence {
  holdUntilLetGo(unit, () => finishHeldStrikeReaction(unit));
  // On the spot, or an enemy grabbed from behind would be lined up as if it still faced away.
  unit.turnOnTheSpot('attacker');
  unit.nudge(PULL_SHIFT);
  unit.alignPartnerAnchor(Contact.upright);
  unit.followPartner();
  yield unit.presentFrame(step('recoil', { milliseconds: 167, ground: true }));
  unit.nudge(SWAY_SHIFT);
  yield unit.presentFrame(step('stance', { milliseconds: 222 }));
  unit.turnOnTheSpot('forward');
  unit.nudge(SWAY_SHIFT);
  yield unit.presentFrame(step('recoil', { milliseconds: 222 }));

  for (;;) {
    unit.payBlow(unit.game.rules.blows.heldStrike);

    do {
      unit.turnOnTheSpot('backward');
      unit.nudge(LUNGE_SHIFT);
      yield unit.presentFrame(step('recoil', { milliseconds: 167 }));
      unit.nudge(SWAY_SHIFT);
      yield unit.presentFrame(step('stance', { milliseconds: 167 }));
      unit.turnOnTheSpot('forward');
      unit.nudge(SWAY_SHIFT);
      yield unit.presentFrame(step('recoil', { milliseconds: 167 }));
    } while (unit.isStaminaDepleted());
  }
}

export function* finishHeldStrikeReaction(unit: Fighter): UnitSequence {
  unit.face('partner');
  unit.face('reverse');
  unit.face('backward');
  unit.payBlow(unit.game.rules.blows.heldStrikeEnd);
  yield* skidAway(unit);
  yield unit.refresh();
}

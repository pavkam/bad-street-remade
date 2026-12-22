import { UnitSize } from '../../unit-size.js';
import { kick, knockback } from '../../../sounds/index.js';
import type { Fighter } from '../fighter.js';
import { Contact } from '../index.js';
import { step, type UnitFrame } from '../../shared/frames.js';
import { Interruption, isDepleted } from '../../state.js';
import type { UnitSequence } from '../../unit-script.js';

// What a blow does to a fighter that stays on its feet or is knocked away. The steps name parts of a sheet,
// which every fighter has. Contact sets the alignment for each reaction.

/** How far the victim is shoved along the ground in each step of the skid, slower and slower. */
const LAUNCH_SHIFT = 67;
const GLIDE_SHIFT = 25;
const STOP_SHIFT = 7;

/** Back on his feet after a blow. One that took his last health leaves him reeling until he drops. */
function recovered(unit: Fighter, options: { stop?: boolean } = {}): UnitFrame {
  return step(isDepleted(unit.state.health) ? 'reel' : 'stance', { ground: true, ...options });
}

/**
 * The shove along the ground that ends most hit reactions, ending on the recovery pose. The edge of the
 * street lets go of the view for all but the last step.
 */
export function* skidAway(unit: Fighter): UnitSequence {
  unit.keepInsideStreet();
  unit.game.camera.releaseStreetEdge();
  unit.nudge(LAUNCH_SHIFT);
  yield unit.presentFrame(step('reel', { milliseconds: 111 }));
  unit.nudge(GLIDE_SHIFT);
  yield unit.presentFrame(step('reel', { milliseconds: 111 }));
  unit.game.camera.holdStreetEdge();
  unit.nudge(STOP_SHIFT);
  yield unit.presentFrame(step('reel', { milliseconds: 111 }));
  unit.roamAndReturn();
  yield unit.presentFrame(recovered(unit));
}

/** The victim is moved this far before it flies back, and this far before it lands. */
const BACK_SHIFT = -2;
const AWAY_SHIFT = 6;

/** Flies back, lands, slides while the attacker keeps hold, then gets up and hands back control. */
export function* knockedBack(unit: Fighter): UnitSequence {
  unit.nudge(BACK_SHIFT);
  unit.alignPartnerAnchor(Contact.low);
  yield unit.presentFrame(step('reel', { milliseconds: 111, ground: true }));
  unit.sound(knockback, 'a blow pushes him back');
  unit.nudge(AWAY_SHIFT);
  yield unit.presentFrame(step('grounded', { milliseconds: 167 }));

  do {
    yield unit.presentFrame(step('grounded', { milliseconds: 167 }));
  } while (unit.partnerActionActive());

  yield* getUp(unit);
  yield unit.refresh();
}

/** The last moment on the ground: he is seen to get up, unless the blow took his last health. */
function* getUp(unit: Fighter): UnitSequence {
  const canRise = unit.definition.poses?.reactions.gettingUp && !isDepleted(unit.state.health);

  yield unit.presentFrame(step('grounded', { milliseconds: 111 }));
  yield unit.presentFrame(step(canRise ? 'gettingUp' : 'grounded', { milliseconds: 111 }));
}

export function* linkedKnockback(unit: Fighter): UnitSequence {
  unit.face('attacker');
  yield* knockedBack(unit);
}

export function* lowHitReaction(unit: Fighter): UnitSequence {
  unit.face('attacker');
  unit.sound(kick, 'a low blow lands');
  yield unit.presentFrame(step('stance', { ground: true }));
  unit.payBlow(unit.game.rules.blows.low);
  yield unit.presentFrame(step('reel', { milliseconds: 111 }));
  yield* skidAway(unit);
  yield unit.refresh();
}

export function* upperHitReaction(unit: Fighter): UnitSequence {
  unit.face('attacker');
  unit.alignPartnerAnchor(Contact.low);
  unit.payBlow(unit.game.rules.blows.upper);
  yield unit.presentFrame(step('reel', { ground: true }));
  yield* skidAway(unit);
  yield unit.refresh();
}

/** How far a blow throws a victim off its feet. */
const THROWN_BACK_SHIFT = -33;

export function* airborneHitReaction(unit: Fighter): UnitSequence {
  unit.changeSize({ size: UnitSize.Tall });
  unit.react('always', {
    when: () => !unit.partnerCommandMatches(),
    play: () => unit.restoreAssetAndRefresh(),
  });
  unit.face('attacker');
  unit.alignPartnerAnchor(Contact.upright);
  yield unit.presentFrame(step('recoil', { ground: true }));
  yield unit.presentFrame(step('recoil', { shift: 10 }));
  unit.nudge(THROWN_BACK_SHIFT);
  yield unit.presentFrame(step('recoil', { milliseconds: 167, shift: -10 }));
  unit.sound(kick, 'a blow lands in the air');
  yield unit.presentFrame(step('recoil', { shift: 10 }));
  yield unit.presentFrame(step('recoil', { shift: 10, unitsPerSecond: 270 }));
  yield unit.presentFrame(step('recoil', { shift: 5 }));
  yield unit.presentFrame(step('reel', { shift: 1 }));
  yield unit.presentFrame(step('reel', { shift: -6 }));
  yield unit.presentFrame(step('reel', { shift: -10 }));
  unit.payBlow(unit.game.rules.blows.airborne);
  yield unit.presentFrame(recovered(unit, { stop: true }));
  unit.changeSize('previous');
  yield unit.refresh();
}

export function* linkedHitReaction(unit: Fighter): UnitSequence {
  unit.react('always', {
    when: () => !unit.partnerCommandMatches(),
    play: () => groundAndRefresh(unit),
  });
  unit.face('attacker');
  unit.alignPartnerAnchor(Contact.upright);
  yield unit.presentFrame(step('recoil', { ground: true }));
  yield unit.presentFrame(step('recoil', { milliseconds: 111, shift: 10 }));
  unit.nudge(THROWN_BACK_SHIFT);
  yield unit.presentFrame(step('recoil', { milliseconds: 167, shift: -10 }));
  yield unit.presentFrame(step('reel', { milliseconds: 167 }));
  unit.payBlow(unit.game.rules.blows.linked);
  yield* skidAway(unit);
  yield unit.refresh();
}

export function* groundAndRefresh(unit: Fighter): UnitSequence {
  yield unit.presentFrame(recovered(unit));
  yield unit.refresh();
}

export function* forwardHitReaction(unit: Fighter): UnitSequence {
  unit.face('attacker');
  unit.alignPartnerAnchor(Contact.low);
  unit.payBlow(unit.game.rules.blows.forward);
  yield unit.presentFrame(step('reel', { ground: true }));
  yield* unit.playSteps([
    { frame: step('reel', { shift: 6 }), shiftBefore: 12 },
    { frame: step('reel', { milliseconds: 111, shift: -6 }), shiftBefore: 28 },
    { frame: step('reel'), shiftBefore: 20 },
    { frame: step('reel'), shiftBefore: 10 },
    { frame: step('reel'), shiftBefore: 5 },
  ]);
  yield unit.refresh();
}

export function* stoppedHitReaction(unit: Fighter): UnitSequence {
  unit.face('attacker');
  unit.alignPartnerAnchor(Contact.low);
  unit.payBlow(unit.game.rules.blows.stopped);
  yield unit.presentFrame(step('reel', { ground: true, stop: true }));
  yield* unit.playSteps([
    { frame: step('reel', { milliseconds: 111 }), shiftBefore: 20 },
    { frame: step('reel', { milliseconds: 167 }), shiftBefore: 14 },
    { frame: step('reel', { milliseconds: 167 }), shiftBefore: 5 },
  ]);
  yield unit.refresh();
}

/** Dirt in the eyes hurts nobody; it scores a little for the cheek of it. */
const DUST_PRICE = { stamina: 0, score: 10 };

/** How long dirt in the eyes keeps a victim rubbing them. */
const BLINDED_MS = 1333;

/**
 * Dirt in the eyes: the victim stops where it is and sees nothing for a while. It loses nothing,
 * and any blow that lands meanwhile is answered as usual, which is what the dirt is for.
 */
export function* dustedReaction(unit: Fighter): UnitSequence {
  unit.face('attacker');
  unit.payBlow(DUST_PRICE);
  yield unit.presentFrame(step('recoil', { ground: true, stop: true }));
  unit.setInterruption(Interruption.ByHitsOnly);
  yield unit.presentFrame(step('recoil', { milliseconds: BLINDED_MS, stop: true }));
  yield unit.refresh();
}

export function* smallHitReaction(unit: Fighter): UnitSequence {
  unit.face('attacker');
  unit.payBlow(unit.game.rules.blows.small);
  yield* skidAway(unit);
  yield unit.refresh();
}

import { UnitSize } from '../../unit-size.js';
import { knockback, lowHit } from '../../../sounds/index.js';
import { SoundPriority } from '../../sound-priority.js';
import type { Fighter } from '../fighter.js';
import { sheet as playerSheet } from '../../player/poses.js';
import { step } from '../../shared/frames.js';
import type { UnitSequence } from '../../unit-script.js';

// What a blow does to a fighter that stays on its feet or is knocked away. The steps name parts of a sheet,
// which every fighter has; a victim lines up with the player's own poses.

const player = playerSheet.poses;

/** How far the victim is shoved along the ground in each step of the skid, slower and slower. */
const LAUNCH_SHIFT = 67;
const GLIDE_SHIFT = 25;
const STOP_SHIFT = 7;

/**
 * The shove along the ground that ends most hit reactions, ending on the recovery pose. The edge of the
 * street lets go of the view for all but the last step.
 */
export function* skidAway(unit: Fighter): UnitSequence {
  unit.keepInsideStreet();
  unit.game.response.releaseStreetEdge();
  unit.nudge(LAUNCH_SHIFT);
  yield unit.presentFrame(step('reel', { milliseconds: 111 }));
  unit.nudge(GLIDE_SHIFT);
  yield unit.presentFrame(step('reel', { milliseconds: 111 }));
  unit.game.response.holdStreetEdge();
  unit.nudge(STOP_SHIFT);
  yield unit.presentFrame(step('reel', { milliseconds: 111 }));
  unit.roamAndReturn();
  yield unit.presentFrame(step('stance', { ground: true }));
}

/** The victim is moved this far before it flies back, and this far before it lands. */
const BACK_SHIFT = -2;
const AWAY_SHIFT = 6;

/** Flies back, lands, slides while the attacker keeps hold, then gets up and hands back control. */
export function* knockedBack(unit: Fighter): UnitSequence {
  unit.nudge(BACK_SHIFT);
  unit.alignPartnerAnchor(player.Crouch);
  yield unit.presentFrame(step('reel', { milliseconds: 111, ground: true }));
  unit.sound(knockback, SoundPriority.blow, 'a blow pushes him back');
  unit.nudge(AWAY_SHIFT);
  yield unit.presentFrame(step('grounded', { milliseconds: 167 }));

  do {
    yield unit.presentFrame(step('grounded', { milliseconds: 167 }));
  } while (unit.partnerActionActive());

  yield unit.presentFrame(step('grounded', { milliseconds: 222 }));
  yield unit.refresh();
}

export function* linkedKnockback(unit: Fighter): UnitSequence {
  unit.face('attacker');
  yield* knockedBack(unit);
}

export function* lowHitReaction(unit: Fighter): UnitSequence {
  unit.face('attacker');
  unit.sound(lowHit, SoundPriority.heavyHit, 'a low blow lands');
  yield unit.presentFrame(step('stance', { ground: true }));
  unit.payBlow(unit.game.rules.blows.low);
  yield unit.presentFrame(step('reel', { milliseconds: 111 }));
  yield* skidAway(unit);
  yield unit.refresh();
}

export function* upperHitReaction(unit: Fighter): UnitSequence {
  unit.face('attacker');
  unit.alignPartnerAnchor(player.Crouch);
  yield unit.presentFrame(step('reel', { ground: true }));
  unit.payBlow(unit.game.rules.blows.upper);
  yield* skidAway(unit);
  yield unit.refresh();
}

/** How far a blow throws a victim off its feet. */
const THROWN_BACK_SHIFT = -33;

export function* airborneHitReaction(unit: Fighter): UnitSequence {
  unit.changeSize({ size: UnitSize.Tall });
  unit.react('always', () => !unit.partnerCommandMatches(), {
    create: () => unit.restoreAssetAndRefresh(),
  });
  unit.face('attacker');
  unit.alignPartnerAnchor(player.Ready);
  yield unit.presentFrame(step('recoil', { ground: true }));
  yield unit.presentFrame(step('recoil', { shift: 10 }));
  unit.nudge(THROWN_BACK_SHIFT);
  yield unit.presentFrame(step('recoil', { milliseconds: 167, shift: -10 }));
  unit.sound(lowHit, SoundPriority.heavyHit, 'a blow lands in the air');
  yield unit.presentFrame(step('recoil', { shift: 10 }));
  yield unit.presentFrame(step('recoil', { shift: 10, speed: 15 }));
  yield unit.presentFrame(step('recoil', { shift: 5 }));
  yield unit.presentFrame(step('reel', { shift: 1 }));
  yield unit.presentFrame(step('reel', { shift: -6 }));
  yield unit.presentFrame(step('reel', { shift: -10 }));
  unit.payBlow(unit.game.rules.blows.airborne);
  yield unit.presentFrame(step('stance', { ground: true, stop: true }));
  unit.changeSize('previous');
  yield unit.refresh();
}

export function* linkedHitReaction(unit: Fighter): UnitSequence {
  unit.react('always', () => !unit.partnerCommandMatches(), {
    create: () => groundAndRefresh(unit),
  });
  unit.face('attacker');
  unit.alignPartnerAnchor(player.Ready);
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
  yield unit.presentFrame(step('stance', { ground: true }));
  yield unit.refresh();
}

export function* forwardHitReaction(unit: Fighter): UnitSequence {
  unit.face('attacker');
  unit.alignPartnerAnchor(player.Crouch);
  yield unit.presentFrame(step('reel', { ground: true }));
  unit.payBlow(unit.game.rules.blows.forward);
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
  unit.alignPartnerAnchor(player.Crouch);
  yield unit.presentFrame(step('reel', { ground: true, stop: true }));
  unit.payBlow(unit.game.rules.blows.stopped);
  yield* unit.playSteps([
    { frame: step('reel', { milliseconds: 111 }), shiftBefore: 20 },
    { frame: step('reel', { milliseconds: 167 }), shiftBefore: 14 },
    { frame: step('reel', { milliseconds: 167 }), shiftBefore: 5 },
  ]);
  yield unit.refresh();
}

export function* smallHitReaction(unit: Fighter): UnitSequence {
  unit.face('attacker');
  unit.payBlow(unit.game.rules.blows.small);
  yield* skidAway(unit);
  yield unit.refresh();
}

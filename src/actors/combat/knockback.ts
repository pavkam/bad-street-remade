import { ActorSize } from '../actor-size.js';
import { SoundPriority } from '../sound-priority.js';
import { knockback, lowHit } from '../../sounds/index.js';
import type { ActorSequence } from '../actor.js';
import type { CombatantActor } from '../combatant.js';
import { sheet as playerSheet } from '../player/poses.js';
import { step } from '../shared/frames.js';

// What a blow does to a fighter that stays on its feet or is knocked away. The steps name parts of a sheet,
// which every fighter has; a victim lines up with the player's own poses.

const player = playerSheet.poses;

/** What a blow takes from its victim, in stamina, and what it scores. */
export interface BlowPrice {
  readonly stamina: number;
  readonly score: number;
}

const LOW_HIT: BlowPrice = { stamina: 2, score: 175 };
const UPPER_HIT: BlowPrice = { stamina: 2, score: 150 };
const AIRBORNE_HIT: BlowPrice = { stamina: 2, score: 220 };
const LINKED_HIT: BlowPrice = { stamina: 1, score: 225 };
const FORWARD_HIT: BlowPrice = { stamina: 2, score: 350 };
const STOPPED_HIT: BlowPrice = { stamina: 2, score: 150 };
const SMALL_HIT: BlowPrice = { stamina: 1, score: 25 };

/** The actor loses the stamina of the blow, and whoever struck it scores. */
export function payBlow(actor: CombatantActor, { stamina, score }: BlowPrice): void {
  actor.loseStamina(stamina);
  actor.award(score);
}

/** How far the victim is shoved along the ground in each step of the skid, slower and slower. */
const LAUNCH_SHIFT = 67;
const GLIDE_SHIFT = 25;
const STOP_SHIFT = 7;

/**
 * The shove along the ground that ends most hit reactions, ending on the recovery pose. The edge of the
 * street lets go of the view for all but the last step.
 */
export function* skidAway(actor: CombatantActor): ActorSequence {
  actor.keepInsideStreet();
  actor.game.response.releaseStreetEdge();
  actor.nudge(LAUNCH_SHIFT);
  yield actor.presentFrame(step('reel', { hold: 2 }));
  actor.nudge(GLIDE_SHIFT);
  yield actor.presentFrame(step('reel', { hold: 2 }));
  actor.game.response.holdStreetEdge();
  actor.nudge(STOP_SHIFT);
  yield actor.presentFrame(step('reel', { hold: 2 }));
  actor.roamAndReturn();
  yield actor.presentFrame(step('stance', { ground: true }));
}

/** The victim is moved this far before it flies back, and this far before it lands. */
const BACK_SHIFT = -2;
const AWAY_SHIFT = 6;

/** Flies back, lands, slides while the attacker keeps hold, then gets up and hands back control. */
export function* knockedBack(actor: CombatantActor): ActorSequence {
  actor.nudge(BACK_SHIFT);
  actor.alignPartnerAnchor(player.Crouch);
  yield actor.presentFrame(step('reel', { hold: 2, ground: true }));
  actor.sound(knockback, SoundPriority.blow, 'a blow pushes him back');
  actor.nudge(AWAY_SHIFT);
  yield actor.presentFrame(step('grounded', { hold: 3 }));

  do {
    yield actor.presentFrame(step('grounded', { hold: 3 }));
  } while (actor.partnerActionActive());

  yield actor.presentFrame(step('grounded', { hold: 4 }));
  yield actor.refresh();
}

export function* linkedKnockback(actor: CombatantActor): ActorSequence {
  actor.face('attacker');
  yield* knockedBack(actor);
}

export function* lowHitReaction(actor: CombatantActor): ActorSequence {
  actor.face('attacker');
  actor.sound(lowHit, SoundPriority.heavyHit, 'a low blow lands');
  yield actor.presentFrame(step('stance', { ground: true }));
  payBlow(actor, LOW_HIT);
  yield actor.presentFrame(step('reel', { hold: 2 }));
  yield* skidAway(actor);
  yield actor.refresh();
}

export function* upperHitReaction(actor: CombatantActor): ActorSequence {
  actor.face('attacker');
  actor.alignPartnerAnchor(player.Crouch);
  yield actor.presentFrame(step('reel', { ground: true }));
  payBlow(actor, UPPER_HIT);
  yield* skidAway(actor);
  yield actor.refresh();
}

/** How far a blow throws a victim off its feet. */
const THROWN_BACK_SHIFT = -33;

export function* airborneHitReaction(actor: CombatantActor): ActorSequence {
  actor.changeSize({ size: ActorSize.Tall });
  actor.react('always', () => !actor.partnerCommandMatches(), {
    create: () => actor.restoreAssetAndRefresh(),
  });
  actor.face('attacker');
  actor.alignPartnerAnchor(player.Ready);
  yield actor.presentFrame(step('recoil', { ground: true }));
  yield actor.presentFrame(step('recoil', { shift: 10 }));
  actor.nudge(THROWN_BACK_SHIFT);
  yield actor.presentFrame(step('recoil', { hold: 3, shift: -10 }));
  actor.sound(lowHit, SoundPriority.heavyHit, 'a blow lands in the air');
  yield actor.presentFrame(step('recoil', { shift: 10 }));
  yield actor.presentFrame(step('recoil', { shift: 10, speed: 15 }));
  yield actor.presentFrame(step('recoil', { shift: 5 }));
  yield actor.presentFrame(step('reel', { shift: 1 }));
  yield actor.presentFrame(step('reel', { shift: -6 }));
  yield actor.presentFrame(step('reel', { shift: -10 }));
  payBlow(actor, AIRBORNE_HIT);
  yield actor.presentFrame(step('stance', { ground: true, stop: true }));
  actor.changeSize('previous');
  yield actor.refresh();
}

export function* linkedHitReaction(actor: CombatantActor): ActorSequence {
  actor.react('always', () => !actor.partnerCommandMatches(), {
    create: () => groundAndRefresh(actor),
  });
  actor.face('attacker');
  actor.alignPartnerAnchor(player.Ready);
  yield actor.presentFrame(step('recoil', { ground: true }));
  yield actor.presentFrame(step('recoil', { hold: 2, shift: 10 }));
  actor.nudge(THROWN_BACK_SHIFT);
  yield actor.presentFrame(step('recoil', { hold: 3, shift: -10 }));
  yield actor.presentFrame(step('reel', { hold: 3 }));
  payBlow(actor, LINKED_HIT);
  yield* skidAway(actor);
  yield actor.refresh();
}

export function* groundAndRefresh(actor: CombatantActor): ActorSequence {
  yield actor.presentFrame(step('stance', { ground: true }));
  yield actor.refresh();
}

export function* forwardHitReaction(actor: CombatantActor): ActorSequence {
  actor.face('attacker');
  actor.alignPartnerAnchor(player.Crouch);
  yield actor.presentFrame(step('reel', { ground: true }));
  payBlow(actor, FORWARD_HIT);
  yield* actor.playSteps([
    { frame: step('reel', { shift: 6 }), shiftBefore: 12 },
    { frame: step('reel', { hold: 2, shift: -6 }), shiftBefore: 28 },
    { frame: step('reel'), shiftBefore: 20 },
    { frame: step('reel'), shiftBefore: 10 },
    { frame: step('reel'), shiftBefore: 5 },
  ]);
  yield actor.refresh();
}

export function* stoppedHitReaction(actor: CombatantActor): ActorSequence {
  actor.face('attacker');
  actor.alignPartnerAnchor(player.Crouch);
  yield actor.presentFrame(step('reel', { ground: true, stop: true }));
  payBlow(actor, STOPPED_HIT);
  yield* actor.playSteps([
    { frame: step('reel', { hold: 2 }), shiftBefore: 20 },
    { frame: step('reel', { hold: 3 }), shiftBefore: 14 },
    { frame: step('reel', { hold: 3 }), shiftBefore: 5 },
  ]);
  yield actor.refresh();
}

export function* smallHitReaction(actor: CombatantActor): ActorSequence {
  actor.face('attacker');
  payBlow(actor, SMALL_HIT);
  yield* skidAway(actor);
  yield actor.refresh();
}

import { Interruption } from '../action.js';
import type { ActorSequence } from '../actor.js';
import type { CombatantActor } from '../combatant.js';
import { COMBAT_MOVES } from '../shared/combat-moves.js';

/** The shove along the ground that ends most hit reactions, ending on the recovery pose. */
export function* skidAway(
  actor: CombatantActor,
  skid: typeof COMBAT_MOVES.lowHitReaction.skid,
): ActorSequence {
  actor.setInterruption(Interruption.ByNothing);
  actor.useReactiveBoundaryMode();
  actor.game.renderer.response.releaseStreetEdge();
  actor.nudge(skid.launch.shiftBefore);
  yield actor.presentFrame(skid.launch.frame);
  actor.nudge(skid.glide.shiftBefore);
  yield actor.presentFrame(skid.glide.frame);
  actor.game.renderer.response.holdStreetEdge();
  actor.nudge(skid.stop.shiftBefore);
  yield actor.presentFrame(skid.stop.frame);
  actor.useNormalBoundaryMode();
  yield actor.presentFrame(skid.recover);
}

/** Flies back, lands, slides while the attacker keeps hold, then gets up and hands back control. */
export function* knockedBack(
  actor: CombatantActor,
  move: typeof COMBAT_MOVES.linkedKnockback | typeof COMBAT_MOVES.timeoutKnockback,
): ActorSequence {
  actor.nudge(move.backShift);
  actor.alignLinkedAnchor(move.awayPose);
  yield actor.presentFrame(move.knockedBack);
  actor.sound(move.hitCue);
  actor.nudge(move.awayShift);
  yield actor.presentFrame(move.landing);

  do {
    yield actor.presentFrame(move.slide);
  } while (actor.linkedActionActive());

  yield actor.presentFrame(move.getUp);
  yield actor.refresh();
}

export function* linkedKnockback(actor: CombatantActor): ActorSequence {
  actor.setInterruption(Interruption.ByNothing);
  actor.face('attacker');
  yield* knockedBack(actor, COMBAT_MOVES.linkedKnockback);
}

export function* lowHitReaction(actor: CombatantActor): ActorSequence {
  const move = COMBAT_MOVES.lowHitReaction;

  actor.setInterruption(Interruption.ByNothing);
  actor.face('attacker');
  actor.sound(move.hitCue);
  yield actor.presentFrame(move.struck);
  actor.loseStamina(move.healthCost);
  actor.award(move.scoreAward);
  yield actor.presentFrame(move.flinch);
  yield* skidAway(actor, move.skid);
  yield actor.refresh();
}

export function* upperHitReaction(actor: CombatantActor): ActorSequence {
  const move = COMBAT_MOVES.upperHitReaction;

  actor.setInterruption(Interruption.ByNothing);
  actor.face('attacker');
  actor.alignLinkedAnchor(move.alignPose);
  yield actor.presentFrame(move.struck);
  actor.loseStamina(move.healthCost);
  actor.award(move.scoreAward);
  yield* skidAway(actor, move.skid);
  yield actor.refresh();
}

export function* airborneHitReaction(actor: CombatantActor): ActorSequence {
  const move = COMBAT_MOVES.airborneHitReaction;

  actor.replaceAsset(move.airborneVariant);
  actor.react('always', () => !actor.linkedCommandMatches(), {
    create: () => actor.restoreAssetAndRefresh(),
  });
  actor.setInterruption(Interruption.ByNothing);
  actor.face('attacker');
  actor.alignLinkedAnchor(move.alignPose);
  yield actor.presentFrame(move.crouch);
  yield actor.presentFrame(move.liftOff);
  actor.nudge(move.knockbackShift);
  yield actor.presentFrame(move.apex);
  actor.sound(move.hitCue);

  yield* actor.presentFrames(move.tumble);

  actor.loseStamina(move.healthCost);
  actor.award(move.scoreAward);
  yield actor.presentFrame(move.landing);
  actor.replaceAsset(move.restoreVariant);
  yield actor.refresh();
}

export function* linkedHitReaction(actor: CombatantActor): ActorSequence {
  const move = COMBAT_MOVES.linkedHitReaction;

  actor.react('always', () => !actor.linkedCommandMatches(), {
    create: () => groundAndRefresh(actor),
  });
  actor.setInterruption(Interruption.ByNothing);
  actor.face('attacker');
  actor.alignLinkedAnchor(move.alignPose);
  yield actor.presentFrame(move.struck);
  yield actor.presentFrame(move.flinch);
  actor.nudge(move.knockbackShift);
  yield actor.presentFrame(move.drop);
  yield actor.presentFrame(move.reeling);
  actor.loseStamina(move.healthCost);
  actor.award(move.scoreAward);
  yield* skidAway(actor, move.skid);
  yield actor.refresh();
}

export function* groundAndRefresh(actor: CombatantActor): ActorSequence {
  yield actor.presentFrame(COMBAT_MOVES.groundAndRefresh.grounded);
  yield actor.refresh();
}

export function* forwardHitReaction(actor: CombatantActor): ActorSequence {
  const move = COMBAT_MOVES.forwardHitReaction;

  actor.setInterruption(Interruption.ByNothing);
  actor.face('attacker');
  actor.alignLinkedAnchor(move.alignPose);
  yield actor.presentFrame(move.struck);
  actor.loseStamina(move.healthCost);
  actor.award(move.scoreAward);
  yield* actor.playSteps(move.steps);
  yield actor.refresh();
}

export function* stoppedHitReaction(actor: CombatantActor): ActorSequence {
  const move = COMBAT_MOVES.stoppedHitReaction;

  actor.setInterruption(Interruption.ByNothing);
  actor.face('attacker');
  actor.alignLinkedAnchor(move.alignPose);
  yield actor.presentFrame(move.struck);
  actor.loseStamina(move.healthCost);
  actor.award(move.scoreAward);
  yield* actor.playSteps(move.steps);
  yield actor.refresh();
}

export function* smallHitReaction(actor: CombatantActor): ActorSequence {
  const move = COMBAT_MOVES.smallHitReaction;

  actor.setInterruption(Interruption.ByNothing);
  actor.face('attacker');
  actor.loseStamina(move.healthCost);
  actor.award(move.scoreAward);
  yield* skidAway(actor, move.skid);
  yield actor.refresh();
}

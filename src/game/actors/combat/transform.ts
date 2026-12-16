import { isLinkedAttackerIdle, isLinkedAttackOver } from '../action.js';
import type { Actor, ActorSequence } from '../actor.js';
import type { CombatantActor } from '../combatant.js';
import { Facing } from '../../playfield/motion-rules.js';
import { ActorSize, type Standing } from '../../playfield/actor-size.js';
import { sheet as playerSheet } from '../player/poses.js';
import { fightCloudSheet } from '../shared/fight-cloud.js';
import { step } from '../shared/frames.js';
import { type BlowPrice, payBlow } from './knockback.js';

const { LimbLeft, LimbBelow, LimbRight, LimbTop } = fightCloudSheet.poses;

/** What each round in the fight cloud costs and scores. */
const CLOUD_ROUND: BlowPrice = { stamina: 1, score: 20 };

/** How far the victim moves as it rises, as it is thrown, and along with the cloud. */
const RISE_SHIFT = -25;
const THROW_SHIFT = -40;
const CLOUD_SHIFT = 50;

/** Gives back `standing`, the size and place the transformation replaced; an actor with no room for it leaves. */
export function* restoreTransformedAsset(actor: Actor, standing: Standing): ActorSequence {
  if (!actor.changeSize({ size: standing.size, prefer: standing.place })) {
    yield actor.remove();
  } else {
    yield actor.presentFrame(step('stance', { ground: true, stop: true }));
    yield actor.refresh();
  }
}

/** The victim breaks free of a lift or a transformation: the player is turned, then the actor recovers. */
export function* struggleFree(actor: CombatantActor): ActorSequence {
  actor.setPlayerAttackerHeading();
  actor.game.response.requestShake();

  yield actor.presentFrame(step('recoil'));
  yield actor.presentFrame(step('reel'));
  yield actor.presentFrame(step('recoil', { hold: 2 }));
  yield actor.presentFrame(step('reel', { hold: 2 }));
  yield actor.presentFrame(step('recoil', { hold: 3 }));
  yield actor.refresh();
}

/** The victim spins in the fight cloud, hurt and scoring on each round, until a reaction ends the move. */
function* spinInFightCloud(actor: CombatantActor): ActorSequence {
  for (;;) {
    payBlow(actor, CLOUD_ROUND);

    do {
      yield actor.presentFrame(step(LimbLeft, { hold: 2 }));
      yield actor.presentFrame(step(LimbBelow, { hold: 2 }));
      yield actor.presentFrame(step(LimbRight, { hold: 2 }));
      yield actor.presentFrame(step(LimbTop, { hold: 2 }));
    } while (actor.isStaminaDepleted());
  }
}

/** A victim too heavy to take into the fight cloud: it lands, or breaks free of the attacker, and the hit is over. */
function* heavyThrown(actor: CombatantActor): ActorSequence {
  actor.endHeldStrikeSound();

  if (!actor.changeSize('previous')) {
    yield actor.presentFrame(step('walkSecond', { ground: true }));
    yield actor.refresh();

    return;
  }

  yield* struggleFree(actor);
}

/** The fight cloud variant is free: the actor goes into the cloud, hands recovery to the idle check and spins. */
function* enterFightCloud(actor: CombatantActor, untransformed: Standing): ActorSequence {
  // The fight cloud is shifted along when the player faces left.
  if (actor.game.slots.player.facing === Facing.Left) {
    actor.nudge(CLOUD_SHIFT);
  }

  actor.whenHoldEnds({
    ends: isLinkedAttackOver,
    movedOn: isLinkedAttackerIdle,
    finish: () => leaveTransformedHit(actor, untransformed),
    recover: () => restoreTransformedAsset(actor, untransformed),
  });
  actor.nudge(THROW_SHIFT);
  yield actor.presentFrame(step(LimbLeft, { shift: 8 }));

  yield* spinInFightCloud(actor);
}

/** The size and place the actor held before its last change of size. */
function heldBefore(actor: Actor): Standing {
  const { previousStanding } = actor.state;

  if (previousStanding === undefined) {
    throw new RangeError('The actor held no size before the change');
  }

  return previousStanding;
}

export function* transformedHitReaction(actor: CombatantActor): ActorSequence {
  actor.face('attacker');
  yield actor.presentFrame(step('recoil'));
  actor.alignPartnerAnchor(playerSheet.poses.Ready);
  yield actor.presentFrame(step('recoil', { ground: true }));
  actor.nudge(RISE_SHIFT);
  yield actor.presentFrame(step('recoil'));

  if (actor.changeSize({ size: ActorSize.Tall })) {
    // The transformation keeps the size and place the actor had before it, to return to when the interruption
    // ends: only the transformation's own moves restore it, so they carry it.
    const untransformed = heldBefore(actor);

    actor.nudge(THROW_SHIFT);
    yield actor.presentFrame(step('stance', { hold: 2, shift: 31 }));

    if (actor.tooHeavyToLift) {
      yield* heavyThrown(actor);

      return;
    }

    if (actor.changeSize({ size: ActorSize.Wide })) {
      yield* enterFightCloud(actor, untransformed);
    }

    yield* restoreTransformedAsset(actor, untransformed);

    return;
  }

  yield actor.presentFrame(step('stance', { ground: true, stop: true }));
  yield actor.refresh();
}

function* leaveTransformedHit(actor: CombatantActor, untransformed: Standing): ActorSequence {
  actor.leaveAtScreenEdge(() => restoreTransformedAsset(actor, untransformed));

  for (;;) {
    yield actor.presentFrame(step(LimbLeft, { speed: 45 }));
    yield actor.presentFrame(step(LimbBelow));
    yield actor.presentFrame(step(LimbRight));
    yield actor.presentFrame(step(LimbTop));
  }
}

import { isLinkedAttackerIdle, isLinkedAttackOver } from '../action.js';
import type { Actor, ActorFrame, ActorSequence } from '../actor.js';
import type { CombatantActor } from '../combatant.js';
import { Facing } from '../../entities/motion-rules.js';
import type { Standing } from '../../entities/street-room.js';
import { COMBAT_MOVES } from '../shared/combat-moves.js';

/** Gives back `standing`, the size and place the transformation replaced; an actor with no room for it leaves. */
export function* restoreTransformedAsset(actor: Actor, standing: Standing): ActorSequence {
  const move = COMBAT_MOVES.restoreTransformedAsset;

  if (!actor.changeSize({ size: standing.size, prefer: standing.place })) {
    yield actor.remove();
  } else {
    yield actor.presentFrame(move.recover);
    yield actor.refresh();
  }
}

/** The fatty breaks free of a lift or a transformation: the player is turned, then the actor recovers. */
export function* struggleFree(actor: CombatantActor, frames: readonly ActorFrame[]): ActorSequence {
  actor.setPlayerAttackerHeading();
  actor.game.renderer.response.requestShake();

  yield* actor.presentFrames(frames);

  yield actor.refresh();
}

/** The victim spins in the fight cloud, hurt and scoring on each round, until a reaction ends the move. */
function* spinInFightCloud(
  actor: CombatantActor,
  move: typeof COMBAT_MOVES.transformedHitReaction,
): ActorSequence {
  for (;;) {
    actor.loseStamina(move.healthCost);
    actor.award(move.scoreAward);

    do {
      yield* actor.presentFrames(move.spinInFightCloud);
    } while (actor.isStaminaDepleted());
  }
}

/** A fatty is too heavy to take into the fight cloud: it lands, or breaks free of the attacker, and the hit is over. */
function* fattyThrown(
  actor: CombatantActor,
  move: typeof COMBAT_MOVES.transformedHitReaction,
): ActorSequence {
  actor.restoreMusicAfterImpactSound();

  if (!actor.changeSize(move.restoreSize)) {
    yield actor.presentFrame(move.landing);
    yield actor.refresh();

    return;
  }

  yield* struggleFree(actor, move.fattyStruggle);
}

/** The fight cloud variant is free: the actor goes into the cloud, hands recovery to the idle check and spins. */
function* enterFightCloud(
  actor: CombatantActor,
  move: typeof COMBAT_MOVES.transformedHitReaction,
  untransformed: Standing,
): ActorSequence {
  // The fight cloud is shifted along when the player faces left.
  if (actor.game.entities.player.facing === Facing.Left) {
    actor.nudge(move.fightCloudShift);
  }

  actor.whenHoldEnds({
    ends: isLinkedAttackOver,
    movedOn: isLinkedAttackerIdle,
    finish: () => leaveTransformedHit(actor, untransformed),
    recover: () => restoreTransformedAsset(actor, untransformed),
  });
  actor.nudge(move.launchShift);
  yield actor.presentFrame(move.enterFightCloud);

  yield* spinInFightCloud(actor, move);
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
  const move = COMBAT_MOVES.transformedHitReaction;

  actor.face('attacker');
  yield actor.presentFrame(move.flinch);
  actor.alignLinkedAnchor(move.alignPose);
  yield actor.presentFrame(move.crouch);
  actor.nudge(move.riseShift);
  yield actor.presentFrame(move.rise);

  if (actor.changeSize(move.transformSize)) {
    // The transformation keeps the size and place the actor had before it, to return to when the interruption
    // ends: only the transformation's own moves restore it, so they carry it.
    const untransformed = heldBefore(actor);

    actor.nudge(move.launchShift);
    yield actor.presentFrame(move.launch);

    if (actor.currentRoleIsFatty()) {
      yield* fattyThrown(actor, move);

      return;
    }

    if (actor.changeSize(move.fightCloudSize)) {
      yield* enterFightCloud(actor, move, untransformed);
    }

    yield* restoreTransformedAsset(actor, untransformed);

    return;
  }

  yield actor.presentFrame(move.recover);
  yield actor.refresh();
}

function* leaveTransformedHit(actor: CombatantActor, untransformed: Standing): ActorSequence {
  actor.leaveAtScreenEdge(() => restoreTransformedAsset(actor, untransformed));

  for (;;) {
    yield* actor.presentFrames(COMBAT_MOVES.leaveTransformedHit.spin);
  }
}

import { isLinkedAttackOver, LinkedState } from '../action.js';
import type { Actor, ActorFrame, ActorSequence } from '../actor.js';
import type { CombatantActor } from '../combatant.js';
import { Facing } from '../../entities/motion-rules.js';
import { COMBAT_MOVES } from '../shared/combat-moves.js';

/** Gives back the artwork the transformation replaced; an actor whose variant is gone leaves. */
export function* restoreTransformedAsset(actor: Actor): ActorSequence {
  const move = COMBAT_MOVES.restoreTransformedAsset;

  if (!actor.replaceAsset(move.restoreVariant)) {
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

  if (!actor.replaceAsset(move.restoreVariant)) {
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
): ActorSequence {
  // The fight cloud is shifted along when the player faces left.
  if (actor.game.entities.player.facing === Facing.Left) {
    actor.nudge(move.fightCloudShift);
  }

  actor.whenHoldEnds({
    ends: isLinkedAttackOver,
    movedOn: (state) => state === LinkedState.Idle,
    finish: () => leaveTransformedHit(actor),
    recover: () => restoreTransformedAsset(actor),
  });
  actor.nudge(move.launchShift);
  yield actor.presentFrame(move.enterFightCloud);

  yield* spinInFightCloud(actor, move);
}

export function* transformedHitReaction(actor: CombatantActor): ActorSequence {
  const move = COMBAT_MOVES.transformedHitReaction;

  actor.face('attacker');
  yield actor.presentFrame(move.flinch);
  actor.alignLinkedAnchor(move.alignPose);
  yield actor.presentFrame(move.crouch);
  actor.nudge(move.riseShift);
  yield actor.presentFrame(move.rise);

  if (actor.replaceAsset(move.transformVariant)) {
    // The transformation keeps the artwork the actor had before it, to return to when the interruption ends.
    actor.state.untransformedArtwork = actor.state.previousArtwork;
    actor.nudge(move.launchShift);
    yield actor.presentFrame(move.launch);

    if (actor.currentRoleIsFatty()) {
      yield* fattyThrown(actor, move);

      return;
    }

    if (actor.replaceAsset(move.fightCloudVariant)) {
      yield* enterFightCloud(actor, move);
    }

    yield* restoreTransformedAsset(actor);

    return;
  }

  yield actor.presentFrame(move.recover);
  yield actor.refresh();
}

function* leaveTransformedHit(actor: CombatantActor): ActorSequence {
  actor.leaveAtScreenEdge(() => restoreTransformedAsset(actor));

  for (;;) {
    yield* actor.presentFrames(COMBAT_MOVES.leaveTransformedHit.spin);
  }
}

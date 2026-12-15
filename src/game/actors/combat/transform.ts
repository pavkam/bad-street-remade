import { ActionMode } from '../action.js';
import type { ActorFrame, ActorSequence } from '../actor.js';
import type { CombatantActor } from '../combatant.js';
import type { GameActor } from '../game-actor.js';
import { Facing } from '../../entities/motion-rules.js';
import { COMBAT_MOVES } from '../shared/combat-moves.js';

/** Gives back the artwork the transformation replaced; an actor whose variant is gone leaves. */
export function* restoreTransformedAsset(actor: GameActor): ActorSequence {
  const move = COMBAT_MOVES.restoreTransformedAsset;

  actor.state.previousArtwork = actor.state.savedArtwork;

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

  yield* actor.presentFrames(frames);

  yield actor.refresh();
}

/** The curled victim spins, hurt and scoring on each round, until a reaction ends the move. */
function* curlSpin(
  actor: CombatantActor,
  move: typeof COMBAT_MOVES.transformedHitReaction,
): ActorSequence {
  for (;;) {
    actor.hurt(move.healthCost);
    actor.award(move.scoreAward);

    do {
      yield* actor.presentFrames(move.curlSpin);
    } while (actor.isStaminaDepleted());
  }
}

/** A fatty is too heavy to curl: it lands, or breaks free of the attacker, and the hit is over. */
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

/** The curled variant is free: the actor curls up, hands recovery to the idle check and spins. */
function* curlUp(
  actor: CombatantActor,
  move: typeof COMBAT_MOVES.transformedHitReaction,
): ActorSequence {
  // The player faces right (the original also reassigned the actor's draw action here).
  if (actor.game.entities.player.facing >= Facing.Left) {
    actor.nudge(move.curlShift);
  }

  actor.react('always', () => actor.linkedRecoveryIdle(), {
    create: () => leaveTransformedHit(actor),
  });
  actor.nudge(move.launchShift);
  yield actor.presentFrame(move.curlUp);

  yield* curlSpin(actor, move);
}

export function* transformedHitReaction(actor: CombatantActor): ActorSequence {
  const move = COMBAT_MOVES.transformedHitReaction;

  actor.state.actionMode = ActionMode.Locked;
  actor.face('attacker');
  yield actor.presentFrame(move.flinch);
  actor.alignLinkedAnchor(move.alignPose);
  yield actor.presentFrame(move.crouch);
  actor.nudge(move.riseShift);
  yield actor.presentFrame(move.rise);

  if (actor.replaceAsset(move.transformVariant)) {
    // The transformation keeps the artwork the actor had before it, to return to when the interruption ends.
    actor.state.savedArtwork = actor.state.previousArtwork;
    actor.nudge(move.launchShift);
    yield actor.presentFrame(move.launch);

    if (actor.currentRoleIsFatty()) {
      yield* fattyThrown(actor, move);

      return;
    }

    if (actor.replaceAsset(move.curledVariant)) {
      yield* curlUp(actor, move);
    }

    yield* restoreTransformedAsset(actor);

    return;
  }

  yield actor.presentFrame(move.recover);
  yield actor.refresh();
}

function* leaveTransformedHit(actor: CombatantActor): ActorSequence {
  actor.react('always', () => actor.clearBoundaryModeAndCheckExitBand(), {
    create: () => restoreTransformedAsset(actor),
  });

  for (;;) {
    yield* actor.presentFrames(COMBAT_MOVES.leaveTransformedHit.spin);
  }
}

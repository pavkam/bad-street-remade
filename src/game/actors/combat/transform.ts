import { ActionMode } from '../action.js';
import type { ActorFrame, ActorSequence } from '../actor.js';
import type { CombatantActor } from '../combatant.js';
import type { GameActor } from '../game-actor.js';
import { COMBAT_MOVES } from '../shared/combat-moves.js';

/** What the transformation scripts ask of the actor that runs them. */
export type TransformHost = Pick<
  CombatantActor,
  | 'alignLinkedAnchor'
  | 'assignCurrentAssetAction'
  | 'award'
  | 'clearBoundaryModeAndCheckExitBand'
  | 'currentRoleIsFatty'
  | 'face'
  | 'hurt'
  | 'isStaminaDepleted'
  | 'linkedRecoveryIdle'
  | 'nudge'
  | 'presentFrame'
  | 'presentFrames'
  | 'react'
  | 'refresh'
  | 'remove'
  | 'replaceAsset'
  | 'restoreAssetVariant'
  | 'restoreMusicAfterImpactSound'
  | 'saveAssetVariant'
  | 'setPlayerAttackerHeading'
  | 'state'
>;

/** Gives back the artwork the transformation replaced; an actor whose variant is gone leaves. */
export function* restoreTransformedAsset(
  host: Pick<
    GameActor,
    'presentFrame' | 'refresh' | 'remove' | 'replaceAsset' | 'restoreAssetVariant'
  >,
): ActorSequence {
  const move = COMBAT_MOVES.restoreTransformedAsset;

  host.restoreAssetVariant();

  if (!host.replaceAsset(move.restoreVariant)) {
    yield host.remove();
  } else {
    yield host.presentFrame(move.recover);
    yield host.refresh();
  }
}

/** The fatty breaks free of a lift or a transformation: the player is turned, then the actor recovers. */
export function* struggleFree(host: TransformHost, frames: readonly ActorFrame[]): ActorSequence {
  host.setPlayerAttackerHeading();

  yield* host.presentFrames(frames);

  yield host.refresh();
}

/** The curled victim spins, hurt and scoring on each round, until a reaction ends the move. */
function* curlSpin(
  host: TransformHost,
  move: typeof COMBAT_MOVES.transformedHitReaction,
): ActorSequence {
  for (;;) {
    host.hurt(move.healthCost);
    host.award(move.scoreAward);

    do {
      yield* host.presentFrames(move.curlSpin);
    } while (host.isStaminaDepleted());
  }
}

/** A fatty is too heavy to curl: it lands, or breaks free of the attacker, and the hit is over. */
function* fattyThrown(
  host: TransformHost,
  move: typeof COMBAT_MOVES.transformedHitReaction,
): ActorSequence {
  host.restoreMusicAfterImpactSound();

  if (!host.replaceAsset(move.restoreVariant)) {
    yield host.presentFrame(move.landing);
    yield host.refresh();

    return;
  }

  yield* struggleFree(host, move.fattyStruggle);
}

/** The curled variant is free: the actor curls up, hands recovery to the idle check and spins. */
function* curlUp(
  host: TransformHost,
  move: typeof COMBAT_MOVES.transformedHitReaction,
): ActorSequence {
  if (!host.assignCurrentAssetAction()) {
    host.nudge(move.curlShift);
  }

  host.react('always', () => host.linkedRecoveryIdle(), {
    create: () => leaveTransformedHit(host),
  });
  host.nudge(move.launchShift);
  yield host.presentFrame(move.curlUp);

  yield* curlSpin(host, move);
}

export function* transformedHitReaction(host: TransformHost): ActorSequence {
  const move = COMBAT_MOVES.transformedHitReaction;

  host.state.actionMode = ActionMode.Locked;
  host.face('attacker');
  yield host.presentFrame(move.flinch);
  host.alignLinkedAnchor(move.alignShift);
  yield host.presentFrame(move.crouch);
  host.nudge(move.riseShift);
  yield host.presentFrame(move.rise);

  if (host.replaceAsset(move.transformVariant)) {
    host.saveAssetVariant();
    host.nudge(move.launchShift);
    yield host.presentFrame(move.launch);

    if (host.currentRoleIsFatty()) {
      yield* fattyThrown(host, move);

      return;
    }

    if (host.replaceAsset(move.curledVariant)) {
      yield* curlUp(host, move);
    }

    host.restoreAssetVariant();

    if (!host.replaceAsset(move.restoreVariant)) {
      yield host.remove();

      return;
    }
  }

  yield host.presentFrame(move.recover);
  yield host.refresh();
}

export function* leaveTransformedHit(host: TransformHost): ActorSequence {
  host.react('always', () => host.clearBoundaryModeAndCheckExitBand(), {
    create: () => restoreTransformedAsset(host),
  });

  for (;;) {
    yield* host.presentFrames(COMBAT_MOVES.leaveTransformedHit.spin);
  }
}

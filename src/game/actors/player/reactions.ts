import { COMBAT_MOVES } from '../shared/combat-moves.js';
import { moves } from './moves.js';
import { sameIdentity } from '../action.js';
import { ActorDirection, Facing } from '../../entities/motion-rules.js';
import type { ActorFrame, ActorSequence } from '../actor.js';
import type { Entity } from '../../entities/pool.js';
import type { PlayerActor } from './actor.js';
import { Interruption, LinkedState } from '../../entities/pool.js';

/**
 * Whether the player's heading and facing disagree, which swaps the left and right controls of a
 * held attack command: a heading to the left disagrees with facing right, a heading to the right
 * with facing left.
 */
export function headingOpposesFacing(direction: number, facing: Facing): boolean {
  return direction === ActorDirection.Left ? facing === Facing.Right : facing === Facing.Left;
}

// Player reactions: being struck, falling, sliding and dying.

export function* heavyKnockdown(player: PlayerActor): ActorSequence {
  const move = COMBAT_MOVES.heavyKnockdown;

  player.setInterruption(Interruption.ByNothing);
  player.face('attacker-direction');
  player.loseStamina(move.healthCost);

  yield* player.presentFrames(move.fall);

  if (player.isStaminaDepleted()) {
    player.sound(move.knockdownCue);

    const deathHoldCycles = player.countedPasses(move.deathHoldCycles);

    do {
      yield player.presentFrame(move.deathHold);
    } while (deathHoldCycles.another());

    yield player.remove();

    return;
  }

  const lieDownCycles = player.countedPasses(move.lieDownCycles);

  do {
    yield player.presentFrame(move.lieDown);
  } while (lieDownCycles.another());

  yield player.refresh();
}

export function* spinningHitReaction(player: PlayerActor): ActorSequence {
  const move = COMBAT_MOVES.spinningHitReaction;

  player.endHeldStrikeSound();
  player.setInterruption(Interruption.ByNothing);
  player.face('backward');
  player.alignLinkedAnchor(move.alignPose);
  yield player.presentFrame(move.struck);
  yield player.presentFrame(move.opening);

  for (const turn of move.turns) {
    player.face('forward');
    yield player.presentFrame(turn.front);
    player.face('backward');

    yield* player.presentFrames(turn.back);
  }

  yield player.presentFrame(move.falling);
  player.sound(move.hitCue);
  player.loseStamina(selectInteractionDamage(player));
  yield player.presentFrame(move.fallen);

  do {
    yield player.presentFrame(move.getUp);
  } while (player.commandUnchanged());

  yield player.refresh();
}

export function* impactReaction(player: PlayerActor): ActorSequence {
  const move = COMBAT_MOVES.impactReaction;

  player.endHeldStrikeSound();
  player.setInterruption(Interruption.ByNothing);
  player.alignLinkedAnchor(move.alignPose);
  yield player.presentFrame(move.struck);
  player.sound(move.hitCue);
  player.loseStamina(selectInteractionDamage(player));
  yield player.presentFrame(move.fallen);

  do {
    yield player.presentFrame(move.getUp);
  } while (player.commandUnchanged());

  yield player.refresh();
}

export function* deathAnimation(player: PlayerActor): ActorSequence {
  const move = COMBAT_MOVES.deathAnimation;

  player.endHeldStrikeSound();
  player.setInterruption(Interruption.ByNothing);

  yield* player.presentFrames(move.fall);

  player.sound(move.knockdownCue);

  const lieDownCycles = player.countedPasses(move.lieDownCycles);

  do {
    yield player.presentFrame(move.lieDown);
  } while (lieDownCycles.another());

  yield player.remove();
}

/** Holds the ready pose until the command changes, then hands control back to the player. */
export function* settle(player: PlayerActor, pose: ActorFrame): ActorSequence {
  do {
    player.state.linkedState = LinkedState.Released;
    yield player.presentFrame(pose);
  } while (player.commandUnchanged());

  yield player.refresh();
}

export function* slidingKnockdown(player: PlayerActor): ActorSequence {
  const move = moves.slidingKnockdown;

  player.setInterruption(Interruption.ByNothing);
  player.face('attacker');

  yield* player.presentFrames(move.slide);

  player.loseStamina(move.healthCost);

  if (player.isStaminaDepleted()) {
    player.sound(move.knockdownCue);

    const deathHoldCycles = player.countedPasses(move.deathHoldCycles);

    do {
      yield player.presentFrame(move.deathPose);
    } while (deathHoldCycles.another());

    yield player.remove();

    return;
  }

  yield* player.presentFrames(move.getUp);

  yield player.refresh();
}

function selectInteractionDamage(player: PlayerActor): number {
  const struckBy = player.state.blow.by;

  // Every damage read follows a strike, which sets struckBy (the only caller of requestImpact is
  // Actor.strike); the original would have read the first hit's damage here.
  if (struckBy === undefined) {
    throw new RangeError('The player has not been struck by a hit');
  }

  return struckBy.damage;
}

/** The actor the player is attacking; a player that has attacked no one has none. */
function targetOf(entity: Entity): Entity {
  if (entity.target === undefined) {
    throw new RangeError('The player has no target');
  }

  return entity.target;
}

/** A flag of the target's actor; a target whose place has been freed in the meantime has none. */
function flagOf(
  target: Entity,
  player: PlayerActor,
  flag: 'tooHeavyToLift' | 'answersHoldWithBubble',
): boolean {
  return target.role !== undefined && player.game.actors.of(target)[flag];
}

/** Whether the player's target is too heavy to lift (the kind's `tooHeavyToLift`). */
export function targetIsTooHeavy(player: PlayerActor): boolean {
  return flagOf(targetOf(player.state), player, 'tooHeavyToLift');
}

/** Whether the player's target answers being held with a bubble (the kind's `answersHoldWithBubble`). */
export function targetIsGentle(player: PlayerActor): boolean {
  return flagOf(targetOf(player.game.entities.player), player, 'answersHoldWithBubble');
}

export function compareFacingAdjustedPlayerCommand(player: PlayerActor): boolean {
  const identity = player.control.lastSelection?.identity;
  const current = player.readSelection(player.services.controls).identity;

  if (identity?.kind !== 'input') {
    return sameIdentity(current, identity);
  }

  let expected = identity.buttons;

  if (expected.attack) {
    const reversed = headingOpposesFacing(player.state.direction, player.state.facing);

    if (reversed && expected.horizontal) {
      expected = expected.mirrored();
    }
  }

  return current.kind === 'input' && current.buttons.equals(expected);
}

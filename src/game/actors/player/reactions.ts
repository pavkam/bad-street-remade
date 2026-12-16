import { SoundCueId } from '../../audio/sound-cues.js';
import { Interruption, type Slot } from '../../playfield/slots.js';
import type { ActorSequence } from '../actor.js';
import { COMBAT_MOVES } from '../shared/combat-moves.js';
import { step } from '../shared/frames.js';
import type { PlayerActor } from './player.js';
import { sheet } from './poses.js';

// Player reactions: being struck, falling, sliding and dying.

const { poses } = sheet;

const SLIDE_STAMINA_COST = 5;
/** He lies dead for this many rounds of two frames. */
const DEATH_HOLD_CYCLES = 22;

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
  player.alignPartnerAnchor(move.alignPose);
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
  player.alignPartnerAnchor(move.alignPose);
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

/** He slides to a stop on the ground; with no stamina left the fall is fatal. */
export function* slidingKnockdown(player: PlayerActor): ActorSequence {
  player.setInterruption(Interruption.ByNothing);
  player.face('attacker');
  yield player.presentFrame(step(poses.Grounded, { ground: true, speed: 12 }));
  yield player.presentFrame(step(poses.Grounded, { speed: 9 }));
  yield player.presentFrame(step(poses.Grounded, { speed: 6 }));
  yield player.presentFrame(step(poses.Grounded, { speed: 3 }));
  yield player.presentFrame(step(poses.Grounded, { stop: true }));
  player.loseStamina(SLIDE_STAMINA_COST);

  if (player.isStaminaDepleted()) {
    player.sound(SoundCueId.Knockdown);

    const cycles = player.countedPasses(DEATH_HOLD_CYCLES);

    do {
      yield player.presentFrame(step(poses.Grounded, { hold: 2 }));
    } while (cycles.another());

    yield player.remove();

    return;
  }

  yield player.presentFrame(step(poses.Grounded, { hold: 4 }));
  yield player.presentFrame(step(poses.Grounded, { hold: 4 }));
  yield player.presentFrame(step(poses.Grounded, { hold: 4 }));
  yield player.presentFrame(step(poses.Grounded, { hold: 4 }));
  yield player.presentFrame(step(poses.FallingSeated, { hold: 2 }));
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
function targetOf(slot: Slot): Slot {
  if (slot.target === undefined) {
    throw new RangeError('The player has no target');
  }

  return slot.target;
}

/** A flag of the target's actor; a target whose place has been freed in the meantime has none. */
function flagOf(
  target: Slot,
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
  return flagOf(targetOf(player.game.slots.player), player, 'answersHoldWithBubble');
}

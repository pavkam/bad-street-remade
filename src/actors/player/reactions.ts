import { SoundPriority } from '../sound-priority.js';
import { knockdown, spinningHit } from '../../sounds/index.js';
import { Interruption, type Slot } from '../slots.js';
import type { ActorSequence } from '../actor.js';
import { step } from '../shared/frames.js';
import type { PlayerActor } from './player.js';
import { sheet } from './poses.js';

// Player reactions: being struck, falling, sliding and dying.

const { poses } = sheet;

/** What being knocked off his feet costs. */
const KNOCKDOWN_STAMINA_COST = 5;
/** He lies dead for this many rounds of two frames. */
const DEATH_HOLD_CYCLES = 22;
/** He lies on the ground for this many rounds of four frames before he gets up. */
const LIE_DOWN_CYCLES = 12;

/** The fall of a heavy blow: the height gained (negative is a drop) in each update of the arc. */
/* eslint-disable @typescript-eslint/no-magic-numbers -- the original's heights, one per frame */
const BACK_RISE = [16, 8, 5] as const;
const SEATED_ARC = [3, 1, 0, -1, -3, -5, -8, -16] as const;
/* eslint-enable @typescript-eslint/no-magic-numbers */

/** A heavy blow throws the player along an arc; the fall is fatal without stamina. */
export function* heavyKnockdown(player: PlayerActor): ActorSequence {
  player.setInterruption(Interruption.ByNothing);
  player.face('attacker-direction');
  player.loseStamina(KNOCKDOWN_STAMINA_COST);
  yield player.presentFrame(step(poses.FallingBack, { ground: true, speed: 4.5 }));
  yield* player.presentFrames(BACK_RISE.map((shift) => step(poses.FallingBack, { shift })));
  yield* player.presentFrames(
    SEATED_ARC.map((shift, index) =>
      step(poses.FallingSeated, {
        shift,
        ...(index === SEATED_ARC.length - 1 ? { stop: true } : {}),
      }),
    ),
  );

  if (player.isStaminaDepleted()) {
    player.sound(knockdown, SoundPriority.finish, 'the player goes down');
    yield* lieDead(player);

    return;
  }

  const rests = player.countedPasses(LIE_DOWN_CYCLES);

  do {
    yield player.presentFrame(step(poses.Grounded, { hold: 4 }));
  } while (rests.another());

  yield player.refresh();
}

/** The player lies on the ground for a while, then the life is over. */
function* lieDead(player: PlayerActor): ActorSequence {
  const cycles = player.countedPasses(DEATH_HOLD_CYCLES);

  do {
    yield player.presentFrame(step(poses.Grounded, { hold: 2 }));
  } while (cycles.another());

  yield player.remove();
}

/** The player is spun round three times by a blow, slower and slower, then falls. */
export function* spinningHitReaction(player: PlayerActor): ActorSequence {
  player.endHeldStrikeSound();
  player.setInterruption(Interruption.ByNothing);
  player.face('backward');
  player.alignPartnerAnchor(poses.Ready);
  yield player.presentFrame(step(poses.Ready, { ground: true }));
  yield player.presentFrame(step(poses.StrikeRaised));
  yield* spinRound(player, { front: 1, back: 1 });
  yield* spinRound(player, { front: 1, back: 2 });
  yield* spinRound(player, { front: 2, back: 3 });
  yield* fallFromBlow(player);
}

/** One turn of the spin, each side shown for so many frames. */
function* spinRound(
  player: PlayerActor,
  hold: { readonly front: number; readonly back: number },
): ActorSequence {
  player.face('forward');
  yield player.presentFrame(step(poses.Ready, { hold: hold.front }));
  player.face('backward');
  yield player.presentFrame(step(poses.Ready, { hold: hold.back }));
  yield player.presentFrame(step(poses.StrikeRaised, { hold: hold.back }));
}

/** A blow that knocks the player down without spinning. */
export function* impactReaction(player: PlayerActor): ActorSequence {
  player.endHeldStrikeSound();
  player.setInterruption(Interruption.ByNothing);
  player.alignPartnerAnchor(poses.FallingBack);
  yield* fallFromBlow(player);
}

/** The player falls back, is hurt by whatever struck, and stands ready until the buttons change. */
function* fallFromBlow(player: PlayerActor): ActorSequence {
  yield player.presentFrame(step(poses.FallingBack, { ground: true }));
  player.sound(spinningHit, SoundPriority.heavyHit, 'a blow spins the player round');
  player.loseStamina(selectInteractionDamage(player));
  yield player.presentFrame(step(poses.FallingBack, { hold: 2 }));

  do {
    yield player.presentFrame(step(poses.Ready));
  } while (player.commandUnchanged());

  yield player.refresh();
}

export function* deathAnimation(player: PlayerActor): ActorSequence {
  player.endHeldStrikeSound();
  player.setInterruption(Interruption.ByNothing);
  yield player.presentFrame(step(poses.FallingBack, { hold: 2, ground: true }));
  yield player.presentFrame(step(poses.FallingSeated, { hold: 2 }));
  player.sound(knockdown, SoundPriority.finish, 'the player goes down');
  yield* lieDead(player);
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
  player.loseStamina(KNOCKDOWN_STAMINA_COST);

  if (player.isStaminaDepleted()) {
    player.sound(knockdown, SoundPriority.finish, 'the player goes down');
    yield* lieDead(player);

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

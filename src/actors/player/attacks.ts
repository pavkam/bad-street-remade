import { SoundPriority } from '../sound-priority.js';
import {
  forwardStrike as forwardStrikeSound,
  heldStrike,
  heldStrikeFinale,
  jump,
  knockback,
  liftStrike as liftStrikeSound,
  lowHit,
  punch,
} from '../../sounds/index.js';
import { GameParameters } from '../../parameters.js';
import { HoldState, Interruption } from '../slots.js';
import { ActorSignal, SpawnBehavior } from '../action.js';
import type { ActorSequence } from '../actor.js';
import { InteractionId } from '../interactions.js';
import { ActorKind } from '../kinds.js';
import { hop, step } from '../shared/frames.js';
import { attackStillHeld, settle } from './movement.js';
import type { PlayerActor } from './player.js';
import { sheet } from './poses.js';
import { targetIsGentle, targetIsTooHeavy } from './reactions.js';

// Player attacks: the strikes of every level. A strike that lands lunges forward and gives the ground back.

const { poses } = sheet;

/** The height the rising strike gains on each update, 19 in all. */
// eslint-disable-next-line @typescript-eslint/no-magic-numbers -- the original's heights, one per frame
const RISING_CLIMB = [16, 2, 1];
/** How far it carries him forward in its first two updates, and in each of the rest. */
const LAUNCH_SHIFT = 6;
const CLIMB_SHIFT = 5;
const RISING_STEPS = hop(RISING_CLIMB).map((height, update) => ({
  frame: step(poses.Rising, { shift: height }),
  shiftBefore: update < 2 ? LAUNCH_SHIFT : CLIMB_SHIFT,
}));

/** Jumps straight up and hits low on every step, then lands. */
export function* risingStrike(player: PlayerActor): ActorSequence {
  yield player.presentFrame(step(poses.Ready, { hold: 2, stop: true }));
  yield* player.playSteps(RISING_STEPS, { definition: InteractionId.Low, contactAhead: 34 });
  yield* settle(player);
}

/** Reaches out and grabs: a miss whiffs, a catch holds and may draw the dog's compliment. */
export function* forwardThrow(player: PlayerActor): ActorSequence {
  player.broadcast(ActorSignal.ThrowRelease);
  yield player.presentFrame(step(poses.ThrowReach));

  if (!player.strike({ definition: InteractionId.Knockback, contactAhead: 44 })) {
    yield player.presentFrame(step(poses.ThrowExtend, { hold: 3 }));
    yield player.presentFrame(step(poses.ThrowReach, { hold: 3 }));
    yield player.refresh();

    return;
  }

  if (targetIsGentle(player)) {
    player.launch({
      kind: ActorKind.SpeechBubble,
      behavior: SpawnBehavior.NiceDogBubble,
      xOffset: 24,
      yOffset: -1,
      inheritFacing: false,
    });
  }

  yield player.presentFrame(step(poses.ThrowExtend, { hold: 3 }));

  do {
    yield player.presentFrame(step(poses.ThrowReach, { hold: 3 }));
  } while (player.commandUnchanged());

  player.state.holdState = HoldState.Released;
  yield player.refresh();
}

/** How far the sweep crouches back before it slides forward again. */
const SWEEP_SHIFT = 42;

/** Crouches back, slides forward into a low kick, then recovers. */
export function* sweep(player: PlayerActor): ActorSequence {
  player.broadcast(ActorSignal.ThrowRelease);
  yield player.presentFrame(step(poses.SweepGuard, { hold: 2 }));
  player.setInterruption(Interruption.ByNothing);
  player.nudge(-SWEEP_SHIFT);
  yield player.presentFrame(step(poses.GuardBent, { hold: 2 }));
  player.nudge(SWEEP_SHIFT);
  player.setInterruption(Interruption.ByAnything);
  yield player.presentFrame(step(poses.SweepTurn, { hold: 2 }));
  yield player.presentFrame(step(poses.SideKick));

  if (player.strike({ definition: InteractionId.Upper, contactAhead: 44 })) {
    player.sound(knockback, SoundPriority.blow, 'the side kick lands');
  }

  yield player.presentFrame(step(poses.SideKick, { hold: 3 }));

  do {
    yield player.presentFrame(step(poses.Ready));
  } while (player.commandUnchanged());

  yield* settle(player);
}

const RAISED_DROP_SHIFT = 6;

/** A straight strike that lifts the target; one too heavy to lift makes him collapse. */
export function* raisedStrike(player: PlayerActor): ActorSequence {
  yield player.presentFrame(step(poses.StrikeExtended));

  if (player.strike({ definition: InteractionId.Lift, contactAhead: 50 })) {
    yield* player.playSteps([
      { frame: step(poses.StrikeExtended, { hold: 2 }) },
      { frame: step(poses.StrikeRecoil, { hold: 2 }), shiftBefore: 4 },
      { frame: step(poses.LiftOverhead, { hold: 4 }), shiftBefore: 8 },
      { frame: step(poses.JumpRaised, { hold: 2 }), shiftBefore: 2 },
    ]);

    if (targetIsTooHeavy(player)) {
      yield* collapseUnderWeight(player);

      return;
    }

    player.nudge(RAISED_DROP_SHIFT);
    yield player.presentFrame(step(poses.Squat));
  }

  yield* settle(player);
}

/** How far most strikes lunge at the target. */
const LUNGE_SHIFT = 4;

/** Holds the target and drives the knee into it for as long as the buttons are held. */
export function* liftStrike(player: PlayerActor): ActorSequence {
  player.nudge(LUNGE_SHIFT);
  yield player.presentFrame(step(poses.StrikeExtended));

  if (!player.strike({ definition: InteractionId.Combination, contactAhead: 31 })) {
    player.nudge(-LUNGE_SHIFT);
    yield* settle(player);

    return;
  }

  do {
    player.sound(liftStrikeSound, SoundPriority.lift, 'the player lifts someone');
    yield player.presentFrame(step(poses.StrikeExtended, { hold: 2 }));
    yield player.presentFrame(step(poses.KneeDrive, { hold: 2 }));
  } while (player.commandUnchanged());

  player.state.holdState = HoldState.Released;
  player.nudge(-LUNGE_SHIFT);
  yield player.presentFrame(step(poses.Ready));
  yield player.refresh();
}

export function* turningStrike(player: PlayerActor): ActorSequence {
  player.nudge(LUNGE_SHIFT);
  yield player.presentFrame(step(poses.StrikeExtended, { hold: 2 }));

  if (player.strike({ definition: InteractionId.Airborne, contactAhead: 52 })) {
    yield* player.playSteps([
      { frame: step(poses.StrikeExtended, { hold: 3 }) },
      { frame: step(poses.StrikeRecoil, { hold: 3 }), shiftBefore: -20 },
      { frame: step(poses.KneeRaised, { hold: 3 }), shiftBefore: 14 },
      { frame: step(poses.Ready, { hold: 3 }), shiftBefore: 12 },
    ]);
  } else {
    player.nudge(-LUNGE_SHIFT);
  }

  yield* settle(player);
}

/** How far he leans back from a target that he has hold of. */
const RECOIL_SHIFT = 20;

export function* forwardStrike(player: PlayerActor): ActorSequence {
  player.broadcast(ActorSignal.ThrowRelease);
  player.nudge(LUNGE_SHIFT);
  yield player.presentFrame(step(poses.StrikeExtended, { hold: 2 }));

  if (player.strike({ definition: InteractionId.Linked, contactAhead: 52 })) {
    yield player.presentFrame(step(poses.StrikeExtended, { hold: 4 }));
    player.nudge(-RECOIL_SHIFT);
    yield player.presentFrame(step(poses.StrikeRecoil, { hold: 3 }));
    player.sound(forwardStrikeSound, SoundPriority.blow, 'the strike forward lands');
    player.nudge(RECOIL_SHIFT);
    yield player.presentFrame(step(poses.BentForward, { hold: 3 }));
    player.nudge(-LUNGE_SHIFT);
    yield player.presentFrame(step(poses.StrikeRecoil, { hold: 3 }));
  } else {
    player.nudge(-LUNGE_SHIFT);
  }

  yield* settle(player);
}

/** How far he draws back before the long punch. */
const REACH_SHIFT = 10;

export function* extendedStrike(player: PlayerActor): ActorSequence {
  player.nudge(-REACH_SHIFT);
  player.broadcast(ActorSignal.ThrowRelease);
  yield player.presentFrame(step(poses.OverheadReach, { hold: 2 }));
  player.nudge(REACH_SHIFT);
  yield player.presentFrame(step(poses.AirPunch, { hold: 2 }));

  if (player.strike({ definition: InteractionId.Forward, contactAhead: 44 })) {
    player.sound(lowHit, SoundPriority.heavyHit, 'the long punch lands');
    yield player.presentFrame(step(poses.AirPunch, { hold: 2 }));
  }

  yield* settle(player);
}

export function* combinationStrike(player: PlayerActor): ActorSequence {
  player.sound(punch, SoundPriority.blow, 'the player punches');
  yield player.presentFrame(step(poses.ShortPunch));
  player.strike({ definition: InteractionId.Stagger, contactAhead: 44 });
  yield player.presentFrame(step(poses.ShortPunch, { hold: 2 }));
  yield player.presentFrame(step(poses.Ready, { hold: 2 }));
  yield player.presentFrame(step(poses.AlternatePunch, { hold: 3 }));
  yield player.presentFrame(step(poses.Ready));
  yield* settle(player);
}

/** The flight of the kick; each of its frames can hit. */
const KICK_FLIGHT = [
  step(poses.FlyingKick, { shift: -9 }),
  step(poses.FlyingKick),
  step(poses.FlyingKick),
  step(poses.FlyingKick, { shift: -3 }),
] as const;

export function* jumpKick(player: PlayerActor): ActorSequence {
  const { kickDrop } = GameParameters.jump;

  player.sound(jump, SoundPriority.jump, 'the player jumps into a kick');
  player.broadcast(ActorSignal.ThrowRelease);
  yield player.presentFrame(step(poses.JumpRaised, { shift: 24, speed: 3 }));
  yield player.presentFrame(step(poses.JumpRaised, { shift: 10 }));
  yield player.presentFrame(step(poses.JumpRaised, { shift: 6 }));
  yield player.presentFrame(step(poses.JumpRaised, { shift: 4 }));

  // He flies lower while the kick can hit. The launch has lifted him far enough off the ground that
  // the drop never takes him past the end of the page.
  player.state.y += kickDrop;

  for (const frame of KICK_FLIGHT) {
    yield player.presentFrame(frame);
    player.strike({ definition: InteractionId.Light, contactAhead: null });
  }

  player.state.y -= kickDrop;
  yield player.presentFrame(step(poses.JumpRaised, { shift: 8 }));
  yield player.presentFrame(step(poses.JumpRaised, { shift: -6 }));
  yield player.presentFrame(step(poses.JumpRaised, { shift: -10 }));
  yield player.presentFrame(step(poses.JumpRaised, { shift: -24 }));
  yield player.presentFrame(step(poses.WalkUpright, { hold: 2 }));
  yield* settle(player);
}

/** Strikes once, then swings the target to and fro for as long as the buttons are held. */
export function* repeatedStrike(player: PlayerActor): ActorSequence {
  player.face('forward');
  yield player.presentFrame(step(poses.StrikeExtended));

  if (!player.strike({ definition: InteractionId.HeldStrike, contactAhead: 48 })) {
    yield* settle(player);

    return;
  }

  yield* swing(player, { windUp: 4, swing: 4, recover: 4 });

  for (;;) {
    player.face('forward');
    yield player.presentFrame(step(poses.StrikeRecoil, { hold: 2 }));

    if (!attackStillHeld(player)) {
      break;
    }

    yield* swing(player, { windUp: 1, swing: 3, recover: 2 });

    if (!attackStillHeld(player)) {
      break;
    }

    yield player.presentFrame(step(poses.StrikeRecoil));
  }

  player.state.holdState = HoldState.Released;
  yield player.presentFrame(step(poses.StrikeRecoil, { hold: 2 }));
  yield player.presentFrame(step(poses.Ready, { hold: 2 }));
  yield player.refresh();
}

const SWING_SHIFT = 18;

/** One swing of the repeated strike, each part held for so many frames: wind up, swing, recover facing back. */
function* swing(
  player: PlayerActor,
  hold: { readonly windUp: number; readonly swing: number; readonly recover: number },
): ActorSequence {
  yield player.presentFrame(step(poses.StrikeRecoil, { hold: hold.windUp }));
  player.nudge(SWING_SHIFT);
  yield player.presentFrame(step(poses.StrikeRaised, { hold: hold.swing }));
  player.face('backward');
  player.nudge(-SWING_SHIFT);
  yield player.presentFrame(step(poses.StrikeRecoil, { hold: hold.recover }));
}

/** How far he steps under the target to lift it, forward to throw it, and back afterwards. */
const LIFT_SHIFT = 10;
const THROW_SHIFT = 20;
const AFTER_THROW_SHIFT = -14;

/** Grabs the target, lifts it overhead and throws it; under one too heavy to lift he collapses. */
export function* heldLinkedStrike(player: PlayerActor): ActorSequence {
  player.setInterruption(Interruption.ByNothing);
  player.nudge(LUNGE_SHIFT);
  yield player.presentFrame(step(poses.StrikeExtended, { stop: true }));

  if (player.strike({ definition: InteractionId.Transform, contactAhead: 50 })) {
    yield player.presentFrame(step(poses.StrikeExtended, { hold: 2 }));
    player.nudge(-RECOIL_SHIFT);
    yield player.presentFrame(step(poses.StrikeRecoil, { hold: 2 }));
    player.sound(heldStrike, SoundPriority.heldStrike, 'the player takes hold');
    player.nudge(LIFT_SHIFT);
    player.setInterruption(Interruption.ByAnything);

    if (targetIsTooHeavy(player)) {
      yield* collapseUnderWeight(player);

      return;
    }

    yield* holdAndThrow(player);
  }

  yield* settle(player);
}

/** The target is heaved up and held for as long as the buttons are held, then thrown. */
function* holdAndThrow(player: PlayerActor): ActorSequence {
  yield player.presentFrame(step(poses.GrabOverhead, { hold: 3 }));
  yield player.presentFrame(step(poses.LiftOverhead, { hold: 3 }));

  for (;;) {
    player.sound(heldStrike, SoundPriority.heldStrike, 'the player holds someone up');
    yield player.presentFrame(step(poses.GrabOverhead, { hold: 2 }));

    if (!attackStillHeld(player)) {
      break;
    }

    yield player.presentFrame(step(poses.LiftOverhead, { hold: 2 }));

    if (!attackStillHeld(player)) {
      break;
    }
  }

  player.sound(heldStrikeFinale, SoundPriority.finish, 'the player throws whom he held');
  player.state.holdState = HoldState.Released;
  player.nudge(THROW_SHIFT);
  yield player.presentFrame(step(poses.StrikeExtended, { hold: 2 }));
  player.nudge(AFTER_THROW_SHIFT);
}

/** A victim too heavy to lift: the strain costs the player health and he collapses. */
function* collapseUnderWeight(player: PlayerActor): ActorSequence {
  yield player.presentFrame(step(poses.Grounded, { hold: 4 }));
  player.loseStamina(1);
  player.sound(knockback, SoundPriority.blow, 'the victim is too heavy to lift');
  yield player.presentFrame(step(poses.Grounded, { hold: 4 }));
  yield player.presentFrame(step(poses.Grounded, { hold: 4 }));
  yield player.presentFrame(step(poses.Grounded, { hold: 4 }));
  yield player.presentFrame(step(poses.FallingSeated));
  yield player.refresh();
}

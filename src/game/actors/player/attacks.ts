import { moves } from './moves.js';
import { ActorSignal, Interruption, LinkedState } from '../action.js';
import type { ActorSequence } from '../actor.js';
import { descendFromKick, riseForKick, swing } from './movement.js';
import {
  compareFacingAdjustedPlayerCommand,
  playerTargetIsBulldog,
  settle,
  targetRoleIsFatty,
} from './reactions.js';
import type { PlayerActor } from './actor.js';

// Player attacks: the strikes of every level and the measures they use on their target.

export function* risingStrike(player: PlayerActor): ActorSequence {
  const move = moves.risingStrike;

  yield player.presentFrame(move.windUp);
  yield* player.playSteps(move.arc, move.hit);
  yield* settle(player, move.landing);
}

export function* forwardThrow(player: PlayerActor): ActorSequence {
  const move = moves.forwardThrow;

  player.broadcast(ActorSignal.ThrowRelease);
  yield player.presentFrame(move.grab);

  if (!player.strike(move.hit)) {
    yield* player.presentFrames(move.whiff);

    yield player.refresh();

    return;
  }

  if (playerTargetIsBulldog(player)) {
    player.launch(move.dogBubble);
  }

  yield player.presentFrame(move.holdExtend);

  do {
    yield player.presentFrame(move.holdReach);
  } while (player.commandUnchanged());

  player.state.linkedState = LinkedState.Released;
  yield player.refresh();
}

export function* sweep(player: PlayerActor): ActorSequence {
  const move = moves.sweep;

  player.broadcast(ActorSignal.ThrowRelease);
  yield player.presentFrame(move.guard);
  player.setInterruption(Interruption.ByNothing);
  player.nudge(move.crouchShift);
  yield player.presentFrame(move.crouch);
  player.nudge(move.returnShift);
  player.setInterruption(Interruption.ByAnything);
  yield player.presentFrame(move.turn);
  yield player.presentFrame(move.kick);

  if (player.strike(move.hit)) {
    player.sound(move.hitCue);
  }

  yield player.presentFrame(move.kickHold);

  do {
    yield player.presentFrame(move.recover);
  } while (player.commandUnchanged());

  yield* settle(player, move.settle);
}

export function* raisedStrike(player: PlayerActor): ActorSequence {
  const move = moves.raisedStrike;

  yield player.presentFrame(move.strike);

  if (player.strike(move.hit)) {
    yield* player.playSteps(move.follow);

    if (targetRoleIsFatty(player)) {
      yield player.presentFrame(move.fattyStrain);
      player.loseStamina(move.fattyHealthCost);
      player.sound(move.fattyHurtCue);

      yield* player.presentFrames(move.fattyCollapse);

      yield player.refresh();

      return;
    }

    player.nudge(move.dropShift);
    yield player.presentFrame(move.drop);
  }

  yield* settle(player, move.settle);
}

export function* liftStrike(player: PlayerActor): ActorSequence {
  const move = moves.liftStrike;

  player.nudge(move.lungeShift);
  yield player.presentFrame(move.strike);

  if (!player.strike(move.hit)) {
    player.nudge(move.pullBackShift);
    yield* settle(player, move.missSettle);

    return;
  }

  do {
    player.sound(move.hitCue);
    yield player.presentFrame(move.drive);
    yield player.presentFrame(move.kneeDrive);
  } while (player.commandUnchanged());

  player.state.linkedState = LinkedState.Released;
  player.nudge(move.pullBackShift);
  yield player.presentFrame(move.finish);
  yield player.refresh();
}

export function* turningStrike(player: PlayerActor): ActorSequence {
  const move = moves.turningStrike;

  player.nudge(move.lungeShift);
  yield player.presentFrame(move.strike);

  if (player.strike(move.hit)) {
    yield* player.playSteps(move.follow);
  } else {
    player.nudge(move.missShift);
  }

  yield* settle(player, move.settle);
}

export function* forwardStrike(player: PlayerActor): ActorSequence {
  const move = moves.forwardStrike;

  player.broadcast(ActorSignal.ThrowRelease);
  player.nudge(move.lungeShift);
  yield player.presentFrame(move.strike);

  if (player.strike(move.hit)) {
    yield player.presentFrame(move.extension);
    player.nudge(move.recoilShift);
    yield player.presentFrame(move.recoil);
    player.sound(move.hitCue);
    player.nudge(move.bendShift);
    yield player.presentFrame(move.bend);
    player.nudge(move.pullBackShift);
    yield player.presentFrame(move.returnPose);
  } else {
    player.nudge(move.pullBackShift);
  }

  yield* settle(player, move.settle);
}

export function* extendedStrike(player: PlayerActor): ActorSequence {
  const move = moves.extendedStrike;

  player.nudge(move.reachShift);
  player.broadcast(ActorSignal.ThrowRelease);
  yield player.presentFrame(move.reach);
  player.nudge(move.punchShift);
  yield player.presentFrame(move.punch);

  if (player.strike(move.hit)) {
    player.sound(move.hitCue);
    yield player.presentFrame(move.followThrough);
  }

  yield* settle(player, move.settle);
}

export function* combinationStrike(player: PlayerActor): ActorSequence {
  const move = moves.combinationStrike;

  player.sound(move.strikeCue);
  yield player.presentFrame(move.strike);
  player.strike(move.hit);

  yield* player.presentFrames(move.followThrough);

  yield* settle(player, move.settle);
}

export function* jumpKick(player: PlayerActor): ActorSequence {
  const move = moves.jumpKick;

  player.sound(move.takeoffCue);
  player.broadcast(ActorSignal.ThrowRelease);

  yield* player.presentFrames(move.launch);

  // The player's vertical position is raised by a fixed height step while the kick can hit.
  riseForKick(player);

  for (const frame of move.kick) {
    yield player.presentFrame(frame);
    player.strike(move.hit);
  }

  descendFromKick(player);

  yield* player.presentFrames(move.descent);

  yield player.presentFrame(move.landing);
  yield* settle(player, move.settle);
}

export function* repeatedStrike(player: PlayerActor): ActorSequence {
  const move = moves.repeatedStrike;

  player.face('forward');
  yield player.presentFrame(move.strike);

  if (!player.strike(move.hit)) {
    yield* settle(player, move.missSettle);

    return;
  }

  yield* swing(player, move, move.firstSwing);

  for (;;) {
    player.face('forward');
    yield player.presentFrame(move.readyBetweenSwings);

    if (!compareFacingAdjustedPlayerCommand(player)) {
      break;
    }

    yield* swing(player, move, move.nextSwing);

    if (!compareFacingAdjustedPlayerCommand(player)) {
      break;
    }

    yield player.presentFrame(move.beforeNextSwing);
  }

  player.state.linkedState = LinkedState.Released;

  yield* player.presentFrames(move.finish);

  yield player.refresh();
}

export function* heldLinkedStrike(player: PlayerActor): ActorSequence {
  const move = moves.heldLinkedStrike;

  player.setInterruption(Interruption.ByNothing);
  player.nudge(move.lungeShift);
  yield player.presentFrame(move.strike);

  if (player.strike(move.hit)) {
    yield player.presentFrame(move.grab);
    player.nudge(move.recoilShift);
    yield player.presentFrame(move.recoil);
    player.sound(move.liftCue);
    player.nudge(move.liftShift);
    player.setInterruption(Interruption.ByAnything);

    if (targetRoleIsFatty(player)) {
      yield* strainAgainstFatty(player, move);

      return;
    }

    yield* holdAndThrow(player, move);
  }

  yield* settle(player, move.settle);
}

/** A fatty is too heavy to lift: the strain costs the player health and he collapses. */
function* strainAgainstFatty(
  player: PlayerActor,
  move: typeof moves.heldLinkedStrike,
): ActorSequence {
  yield player.presentFrame(move.fattyStrain);
  player.loseStamina(move.fattyHealthCost);
  player.sound(move.fattyHurtCue);

  yield* player.presentFrames(move.fattyCollapse);

  yield player.refresh();
}

/** The target is heaved up and held for as long as the command is held, then thrown. */
function* holdAndThrow(player: PlayerActor, move: typeof moves.heldLinkedStrike): ActorSequence {
  yield* player.presentFrames(move.heave);

  for (;;) {
    player.sound(move.liftCue);
    yield player.presentFrame(move.hold);

    if (!compareFacingAdjustedPlayerCommand(player)) {
      break;
    }

    yield player.presentFrame(move.holdLifted);

    if (!compareFacingAdjustedPlayerCommand(player)) {
      break;
    }
  }

  player.sound(move.throwCue);
  player.state.linkedState = LinkedState.Released;
  player.nudge(move.throwShift);
  yield player.presentFrame(move.throwPose);
  player.nudge(move.recoverShift);
}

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

/** Player attacks: the strikes of every level and the measures they use on their target. */
export class PlayerAttackMoves {
  constructor(private readonly player: PlayerActor) {}

  *risingStrike(): ActorSequence {
    const move = moves.risingStrike;

    yield this.player.presentFrame(move.windUp);
    yield* this.player.playSteps(move.arc, move.hit);
    yield* settle(this.player, move.landing);
  }

  *forwardThrow(): ActorSequence {
    const move = moves.forwardThrow;

    this.player.broadcast(ActorSignal.ThrowRelease);
    yield this.player.presentFrame(move.grab);

    if (!this.player.strike(move.hit)) {
      yield* this.player.presentFrames(move.whiff);

      yield this.player.refresh();

      return;
    }

    if (playerTargetIsBulldog(this.player)) {
      this.player.launch(move.dogBubble);
    }

    yield this.player.presentFrame(move.holdExtend);

    do {
      yield this.player.presentFrame(move.holdReach);
    } while (this.player.commandUnchanged());

    this.player.state.linkedState = LinkedState.Released;
    yield this.player.refresh();
  }

  *sweep(): ActorSequence {
    const move = moves.sweep;

    this.player.broadcast(ActorSignal.ThrowRelease);
    yield this.player.presentFrame(move.guard);
    this.player.setInterruption(Interruption.ByNothing);
    this.player.nudge(move.crouchShift);
    yield this.player.presentFrame(move.crouch);
    this.player.nudge(move.returnShift);
    this.player.setInterruption(Interruption.ByAnything);
    yield this.player.presentFrame(move.turn);
    yield this.player.presentFrame(move.kick);

    if (this.player.strike(move.hit)) {
      this.player.sound(move.hitCue);
    }

    yield this.player.presentFrame(move.kickHold);

    do {
      yield this.player.presentFrame(move.recover);
    } while (this.player.commandUnchanged());

    yield* settle(this.player, move.settle);
  }

  *raisedStrike(): ActorSequence {
    const move = moves.raisedStrike;

    yield this.player.presentFrame(move.strike);

    if (this.player.strike(move.hit)) {
      yield* this.player.playSteps(move.follow);

      if (targetRoleIsFatty(this.player)) {
        yield this.player.presentFrame(move.fattyStrain);
        this.player.loseStamina(move.fattyHealthCost);
        this.player.sound(move.fattyHurtCue);

        yield* this.player.presentFrames(move.fattyCollapse);

        yield this.player.refresh();

        return;
      }

      this.player.nudge(move.dropShift);
      yield this.player.presentFrame(move.drop);
    }

    yield* settle(this.player, move.settle);
  }

  *liftStrike(): ActorSequence {
    const move = moves.liftStrike;

    this.player.nudge(move.lungeShift);
    yield this.player.presentFrame(move.strike);

    if (!this.player.strike(move.hit)) {
      this.player.nudge(move.pullBackShift);
      yield* settle(this.player, move.missSettle);

      return;
    }

    do {
      this.player.sound(move.hitCue);
      yield this.player.presentFrame(move.drive);
      yield this.player.presentFrame(move.kneeDrive);
    } while (this.player.commandUnchanged());

    this.player.state.linkedState = LinkedState.Released;
    this.player.nudge(move.pullBackShift);
    yield this.player.presentFrame(move.finish);
    yield this.player.refresh();
  }

  *turningStrike(): ActorSequence {
    const move = moves.turningStrike;

    this.player.nudge(move.lungeShift);
    yield this.player.presentFrame(move.strike);

    if (this.player.strike(move.hit)) {
      yield* this.player.playSteps(move.follow);
    } else {
      this.player.nudge(move.missShift);
    }

    yield* settle(this.player, move.settle);
  }

  *forwardStrike(): ActorSequence {
    const move = moves.forwardStrike;

    this.player.broadcast(ActorSignal.ThrowRelease);
    this.player.nudge(move.lungeShift);
    yield this.player.presentFrame(move.strike);

    if (this.player.strike(move.hit)) {
      yield this.player.presentFrame(move.extension);
      this.player.nudge(move.recoilShift);
      yield this.player.presentFrame(move.recoil);
      this.player.sound(move.hitCue);
      this.player.nudge(move.bendShift);
      yield this.player.presentFrame(move.bend);
      this.player.nudge(move.pullBackShift);
      yield this.player.presentFrame(move.returnPose);
    } else {
      this.player.nudge(move.pullBackShift);
    }

    yield* settle(this.player, move.settle);
  }

  *extendedStrike(): ActorSequence {
    const move = moves.extendedStrike;

    this.player.nudge(move.reachShift);
    this.player.broadcast(ActorSignal.ThrowRelease);
    yield this.player.presentFrame(move.reach);
    this.player.nudge(move.punchShift);
    yield this.player.presentFrame(move.punch);

    if (this.player.strike(move.hit)) {
      this.player.sound(move.hitCue);
      yield this.player.presentFrame(move.followThrough);
    }

    yield* settle(this.player, move.settle);
  }

  *combinationStrike(): ActorSequence {
    const move = moves.combinationStrike;

    this.player.sound(move.strikeCue);
    yield this.player.presentFrame(move.strike);
    this.player.strike(move.hit);

    yield* this.player.presentFrames(move.followThrough);

    yield* settle(this.player, move.settle);
  }

  *jumpKick(): ActorSequence {
    const move = moves.jumpKick;

    this.player.sound(move.takeoffCue);
    this.player.broadcast(ActorSignal.ThrowRelease);

    yield* this.player.presentFrames(move.launch);

    // The player's vertical position is raised by a fixed height step while the kick can hit.
    riseForKick(this.player);

    for (const frame of move.kick) {
      yield this.player.presentFrame(frame);
      this.player.strike(move.hit);
    }

    descendFromKick(this.player);

    yield* this.player.presentFrames(move.descent);

    yield this.player.presentFrame(move.landing);
    yield* settle(this.player, move.settle);
  }

  *repeatedStrike(): ActorSequence {
    const move = moves.repeatedStrike;

    this.player.face('forward');
    yield this.player.presentFrame(move.strike);

    if (!this.player.strike(move.hit)) {
      yield* settle(this.player, move.missSettle);

      return;
    }

    yield* swing(this.player, move, move.firstSwing);

    for (;;) {
      this.player.face('forward');
      yield this.player.presentFrame(move.readyBetweenSwings);

      if (!compareFacingAdjustedPlayerCommand(this.player)) {
        break;
      }

      yield* swing(this.player, move, move.nextSwing);

      if (!compareFacingAdjustedPlayerCommand(this.player)) {
        break;
      }

      yield this.player.presentFrame(move.beforeNextSwing);
    }

    this.player.state.linkedState = LinkedState.Released;

    yield* this.player.presentFrames(move.finish);

    yield this.player.refresh();
  }

  *heldLinkedStrike(): ActorSequence {
    const move = moves.heldLinkedStrike;

    this.player.setInterruption(Interruption.ByNothing);
    this.player.nudge(move.lungeShift);
    yield this.player.presentFrame(move.strike);

    if (this.player.strike(move.hit)) {
      yield this.player.presentFrame(move.grab);
      this.player.nudge(move.recoilShift);
      yield this.player.presentFrame(move.recoil);
      this.player.sound(move.liftCue);
      this.player.nudge(move.liftShift);
      this.player.setInterruption(Interruption.ByAnything);

      if (targetRoleIsFatty(this.player)) {
        yield* this.strainAgainstFatty(move);

        return;
      }

      yield* this.holdAndThrow(move);
    }

    yield* settle(this.player, move.settle);
  }

  /** A fatty is too heavy to lift: the strain costs the player health and he collapses. */
  private *strainAgainstFatty(move: typeof moves.heldLinkedStrike): ActorSequence {
    yield this.player.presentFrame(move.fattyStrain);
    this.player.loseStamina(move.fattyHealthCost);
    this.player.sound(move.fattyHurtCue);

    yield* this.player.presentFrames(move.fattyCollapse);

    yield this.player.refresh();
  }

  /** The target is heaved up and held for as long as the command is held, then thrown. */
  private *holdAndThrow(move: typeof moves.heldLinkedStrike): ActorSequence {
    yield* this.player.presentFrames(move.heave);

    for (;;) {
      this.player.sound(move.liftCue);
      yield this.player.presentFrame(move.hold);

      if (!compareFacingAdjustedPlayerCommand(this.player)) {
        break;
      }

      yield this.player.presentFrame(move.holdLifted);

      if (!compareFacingAdjustedPlayerCommand(this.player)) {
        break;
      }
    }

    this.player.sound(move.throwCue);
    this.player.state.linkedState = LinkedState.Released;
    this.player.nudge(move.throwShift);
    yield this.player.presentFrame(move.throwPose);
    this.player.nudge(move.recoverShift);
  }
}

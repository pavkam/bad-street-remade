import { moves } from './moves.js';
import { ActionMode, ActorSignal, LinkedState } from '../action.js';
import type { ActorSequence } from '../actor.js';
import type { PlayerActor } from './actor.js';

/** Player attacks: the strikes of every level and the measures they use on their target. */
export class PlayerAttackMoves {
  constructor(private readonly player: PlayerActor) {}

  *risingStrike(): ActorSequence {
    const move = moves.risingStrike;

    yield this.player.presentFrame(move.windUp);
    yield* this.player.playSteps(move.arc, move.hit);
    yield* this.player.reactionMoves.settle(move.landing);
  }

  *forwardThrow(): ActorSequence {
    const move = moves.forwardThrow;

    this.player.broadcast(ActorSignal.ThrowRelease);
    yield this.player.presentFrame(move.grab);

    if (!this.player.interact(move.hit)) {
      yield* this.player.presentFrames(move.whiff);

      yield this.player.refresh();

      return;
    }

    if (this.player.reactionMoves.playerTargetIsBulldog()) {
      this.player.spawn(move.dogBubble);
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
    this.player.state.actionMode = ActionMode.Locked;
    this.player.nudge(move.crouchShift);
    yield this.player.presentFrame(move.crouch);
    this.player.nudge(move.returnShift);
    this.player.state.actionMode = ActionMode.Interruptible;
    yield this.player.presentFrame(move.turn);
    yield this.player.presentFrame(move.kick);

    if (this.player.interact(move.hit)) {
      this.player.sound(move.hitCue);
    }

    yield this.player.presentFrame(move.kickHold);

    do {
      yield this.player.presentFrame(move.recover);
    } while (this.player.commandUnchanged());

    yield* this.player.reactionMoves.settle(move.settle);
  }

  *raisedStrike(): ActorSequence {
    const move = moves.raisedStrike;

    yield this.player.presentFrame(move.strike);

    if (this.player.interact(move.hit)) {
      yield* this.player.playSteps(move.follow);

      if (this.player.reactionMoves.targetRoleIsFatty()) {
        yield this.player.presentFrame(move.fattyStrain);
        this.player.hurt(move.fattyHealthCost);
        this.player.sound(move.fattyHurtCue);

        yield* this.player.presentFrames(move.fattyCollapse);

        yield this.player.refresh();

        return;
      }

      this.player.nudge(move.dropShift);
      yield this.player.presentFrame(move.drop);
    }

    yield* this.player.reactionMoves.settle(move.settle);
  }

  *liftStrike(): ActorSequence {
    const move = moves.liftStrike;

    this.player.nudge(move.lungeShift);
    yield this.player.presentFrame(move.strike);

    if (!this.player.interact(move.hit)) {
      this.player.nudge(move.pullBackShift);
      yield* this.player.reactionMoves.settle(move.missSettle);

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

    if (this.player.interact(move.hit)) {
      yield* this.player.playSteps(move.follow);
    } else {
      this.player.nudge(move.missShift);
    }

    yield* this.player.reactionMoves.settle(move.settle);
  }

  *forwardStrike(): ActorSequence {
    const move = moves.forwardStrike;

    this.player.broadcast(ActorSignal.ThrowRelease);
    this.player.nudge(move.lungeShift);
    yield this.player.presentFrame(move.strike);

    if (this.player.interact(move.hit)) {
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

    yield* this.player.reactionMoves.settle(move.settle);
  }

  *extendedStrike(): ActorSequence {
    const move = moves.extendedStrike;

    this.player.nudge(move.reachShift);
    this.player.broadcast(ActorSignal.ThrowRelease);
    yield this.player.presentFrame(move.reach);
    this.player.nudge(move.punchShift);
    yield this.player.presentFrame(move.punch);

    if (this.player.interact(move.hit)) {
      this.player.sound(move.hitCue);
      yield this.player.presentFrame(move.followThrough);
    }

    yield* this.player.reactionMoves.settle(move.settle);
  }

  *combinationStrike(): ActorSequence {
    const move = moves.combinationStrike;

    this.player.sound(move.strikeCue);
    yield this.player.presentFrame(move.strike);
    this.player.interact(move.hit);

    yield* this.player.presentFrames(move.followThrough);

    yield* this.player.reactionMoves.settle(move.settle);
  }

  *jumpKick(): ActorSequence {
    const move = moves.jumpKick;

    this.player.sound(move.takeoffCue);
    this.player.broadcast(ActorSignal.ThrowRelease);

    yield* this.player.presentFrames(move.launch);

    // The player's vertical position is raised by a fixed height step while the kick can hit.
    this.player.movementMoves.riseForKick();

    for (const frame of move.kick) {
      yield this.player.presentFrame(frame);
      this.player.interact(move.hit);
    }

    this.player.movementMoves.descendFromKick();

    yield* this.player.presentFrames(move.descent);

    yield this.player.presentFrame(move.landing);
    yield* this.player.reactionMoves.settle(move.settle);
  }

  *repeatedStrike(): ActorSequence {
    const move = moves.repeatedStrike;

    this.player.face('forward');
    yield this.player.presentFrame(move.strike);

    if (!this.player.interact(move.hit)) {
      yield* this.player.reactionMoves.settle(move.missSettle);

      return;
    }

    yield* this.player.movementMoves.swing(move, move.firstSwing);

    for (;;) {
      this.player.face('forward');
      yield this.player.presentFrame(move.readyBetweenSwings);

      if (!this.player.reactionMoves.compareFacingAdjustedPlayerCommand()) {
        break;
      }

      yield* this.player.movementMoves.swing(move, move.nextSwing);

      if (!this.player.reactionMoves.compareFacingAdjustedPlayerCommand()) {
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

    this.player.state.actionMode = ActionMode.Locked;
    this.player.nudge(move.lungeShift);
    yield this.player.presentFrame(move.strike);

    if (this.player.interact(move.hit)) {
      yield this.player.presentFrame(move.grab);
      this.player.nudge(move.recoilShift);
      yield this.player.presentFrame(move.recoil);
      this.player.sound(move.liftCue);
      this.player.nudge(move.liftShift);
      this.player.state.actionMode = ActionMode.Interruptible;

      if (this.player.reactionMoves.targetRoleIsFatty()) {
        yield* this.strainAgainstFatty(move);

        return;
      }

      yield* this.holdAndThrow(move);
    }

    yield* this.player.reactionMoves.settle(move.settle);
  }

  /** A fatty is too heavy to lift: the strain costs the player health and he collapses. */
  private *strainAgainstFatty(move: typeof moves.heldLinkedStrike): ActorSequence {
    yield this.player.presentFrame(move.fattyStrain);
    this.player.hurt(move.fattyHealthCost);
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

      if (!this.player.reactionMoves.compareFacingAdjustedPlayerCommand()) {
        break;
      }

      yield this.player.presentFrame(move.holdLifted);

      if (!this.player.reactionMoves.compareFacingAdjustedPlayerCommand()) {
        break;
      }
    }

    this.player.sound(move.throwCue);
    this.player.state.linkedState = LinkedState.Released;
    this.player.nudge(move.throwShift);
    yield this.player.presentFrame(move.throwPose);
    this.player.nudge(move.recoverShift);
  }

  /** Recovered interior entry; retained for original-program correspondence. */
  *shortPunch(): ActorSequence {
    const move = moves.shortPunch;

    this.player.sound(move.strikeCue);
    yield this.player.presentFrame(move.strike);

    if (this.player.interact(move.hit)) {
      yield this.player.presentFrame(move.followThrough);
    }

    yield* this.player.reactionMoves.settle(move.settle);
  }

  /** Recovered interior entry; retained for original-program correspondence. */
  *alternatePunch(): ActorSequence {
    const move = moves.alternatePunch;

    this.player.sound(move.strikeCue);
    yield this.player.presentFrame(move.strike);

    if (this.player.interact(move.hit)) {
      yield this.player.presentFrame(move.followThrough);
    }

    yield* this.player.reactionMoves.settle(move.settle);
  }

  /** Recovered interior entry; retained for original-program correspondence. */
  *shortStrike(): ActorSequence {
    const move = moves.shortStrike;

    this.player.nudge(move.lungeShift);
    yield this.player.presentFrame(move.lunge);
    this.player.nudge(move.recoilShift);
    yield this.player.presentFrame(move.recoil);
    this.player.nudge(move.recoverShift);

    do {
      yield this.player.presentFrame(move.recover);
    } while (this.player.commandUnchanged());

    yield this.player.refresh();
  }
}

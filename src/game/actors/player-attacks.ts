import { PLAYER_MOVES } from '../../data/actor-animations/player.js';
import { ActionMode } from '../game-rules.js';
import { ActorSignal } from './action.js';
import type { ActorSequence } from './actor.js';
import { LinkedState } from './actor-world.js';
import { PlayerMovement } from './player-movement.js';

/** Player attacks: the strikes of every level and the measures they use on their target. */
export abstract class PlayerAttacks extends PlayerMovement {
  protected *risingStrike(): ActorSequence {
    const move = PLAYER_MOVES.risingStrike;

    yield this.presentFrame(move.windUp);
    yield* this.playSteps(move.arc, move.hit);
    yield* this.settle(move.landing);
  }

  protected *forwardThrow(): ActorSequence {
    const move = PLAYER_MOVES.forwardThrow;

    this.broadcast(ActorSignal.ThrowRelease);
    yield this.presentFrame(move.grab);

    if (!this.interact(move.hit)) {
      for (const frame of move.whiff) {
        yield this.presentFrame(frame);
      }

      yield this.refresh();

      return;
    }

    if (this.comparePlayerTargetWithBulldog().matches) {
      this.spawn(move.dogBubble);
    }

    yield this.presentFrame(move.holdExtend);

    do {
      yield this.presentFrame(move.holdReach);
    } while (this.commandUnchanged());

    this.state.linkedState = LinkedState.Released;
    yield this.refresh();
  }

  protected *sweep(): ActorSequence {
    const move = PLAYER_MOVES.sweep;

    this.broadcast(ActorSignal.ThrowRelease);
    yield this.presentFrame(move.guard);
    this.state.actionMode = ActionMode.Locked;
    this.nudge(move.crouchShift);
    yield this.presentFrame(move.crouch);
    this.nudge(move.returnShift);
    this.state.actionMode = ActionMode.Interruptible;
    yield this.presentFrame(move.turn);
    yield this.presentFrame(move.kick);

    if (this.interact(move.hit)) {
      this.sound(move.hitCue);
    }

    yield this.presentFrame(move.kickHold);

    do {
      yield this.presentFrame(move.recover);
    } while (this.commandUnchanged());

    yield* this.settle(move.settle);
  }

  protected *raisedStrike(): ActorSequence {
    const move = PLAYER_MOVES.raisedStrike;

    yield this.presentFrame(move.strike);

    if (this.interact(move.hit)) {
      yield* this.playSteps(move.follow);

      if (this.targetRoleIsFatty()) {
        yield this.presentFrame(move.fattyStrain);
        this.hurt(move.fattyHealthCost);
        this.sound(move.fattyHurtCue);

        for (const frame of move.fattyCollapse) {
          yield this.presentFrame(frame);
        }

        yield this.refresh();

        return;
      }

      this.nudge(move.dropShift);
      yield this.presentFrame(move.drop);
    }

    yield* this.settle(move.settle);
  }

  protected *liftStrike(): ActorSequence {
    const move = PLAYER_MOVES.liftStrike;

    this.nudge(move.lungeShift);
    yield this.presentFrame(move.strike);

    if (!this.interact(move.hit)) {
      this.nudge(move.pullBackShift);
      yield* this.settle(move.missSettle);

      return;
    }

    do {
      this.sound(move.hitCue);
      yield this.presentFrame(move.drive);
      yield this.presentFrame(move.kneeDrive);
    } while (this.commandUnchanged());

    this.state.linkedState = LinkedState.Released;
    this.nudge(move.pullBackShift);
    yield this.presentFrame(move.finish);
    yield this.refresh();
  }

  protected *turningStrike(): ActorSequence {
    const move = PLAYER_MOVES.turningStrike;

    this.nudge(move.lungeShift);
    yield this.presentFrame(move.strike);

    if (this.interact(move.hit)) {
      yield* this.playSteps(move.follow);
    } else {
      this.nudge(move.missShift);
    }

    yield* this.settle(move.settle);
  }

  protected *forwardStrike(): ActorSequence {
    const move = PLAYER_MOVES.forwardStrike;

    this.broadcast(ActorSignal.ThrowRelease);
    this.nudge(move.lungeShift);
    yield this.presentFrame(move.strike);

    if (this.interact(move.hit)) {
      yield this.presentFrame(move.extension);
      this.nudge(move.recoilShift);
      yield this.presentFrame(move.recoil);
      this.sound(move.hitCue);
      this.nudge(move.bendShift);
      yield this.presentFrame(move.bend);
      this.nudge(move.pullBackShift);
      yield this.presentFrame(move.returnPose);
    } else {
      this.nudge(move.pullBackShift);
    }

    yield* this.settle(move.settle);
  }

  protected *extendedStrike(): ActorSequence {
    const move = PLAYER_MOVES.extendedStrike;

    this.nudge(move.reachShift);
    this.broadcast(ActorSignal.ThrowRelease);
    yield this.presentFrame(move.reach);
    this.nudge(move.punchShift);
    yield this.presentFrame(move.punch);

    if (this.interact(move.hit)) {
      this.sound(move.hitCue);
      yield this.presentFrame(move.followThrough);
    }

    yield* this.settle(move.settle);
  }

  protected *combinationStrike(): ActorSequence {
    const move = PLAYER_MOVES.combinationStrike;

    this.sound(move.strikeCue);
    yield this.presentFrame(move.strike);
    this.interact(move.hit);

    for (const frame of move.followThrough) {
      yield this.presentFrame(frame);
    }

    yield* this.settle(move.settle);
  }

  protected *jumpKick(): ActorSequence {
    const move = PLAYER_MOVES.jumpKick;

    this.sound(move.takeoffCue);
    this.broadcast(ActorSignal.ThrowRelease);

    for (const frame of move.launch) {
      yield this.presentFrame(frame);
    }

    // The player's vertical position is raised by a fixed height step while the kick can hit.
    this.increaseEntityHeightByThirtyTwo();

    for (const frame of move.kick) {
      yield this.presentFrame(frame);
      this.interact(move.hit);
    }

    this.decreaseEntityHeightByThirtyTwo();

    for (const frame of move.descent) {
      yield this.presentFrame(frame);
    }

    yield this.presentFrame(move.landing);
    yield* this.settle(move.settle);
  }

  protected *repeatedStrike(): ActorSequence {
    const move = PLAYER_MOVES.repeatedStrike;

    this.face('forward');
    yield this.presentFrame(move.strike);

    if (!this.interact(move.hit)) {
      yield* this.settle(move.missSettle);

      return;
    }

    yield* this.swing(move, move.firstSwing);

    for (;;) {
      this.face('forward');
      yield this.presentFrame(move.readyBetweenSwings);

      if (!this.compareFacingAdjustedPlayerCommand()) {
        break;
      }

      yield* this.swing(move, move.nextSwing);

      if (!this.compareFacingAdjustedPlayerCommand()) {
        break;
      }

      yield this.presentFrame(move.beforeNextSwing);
    }

    this.state.linkedState = LinkedState.Released;

    for (const frame of move.finish) {
      yield this.presentFrame(frame);
    }

    yield this.refresh();
  }

  protected *heldLinkedStrike(): ActorSequence {
    const move = PLAYER_MOVES.heldLinkedStrike;

    this.state.actionMode = ActionMode.Locked;
    this.nudge(move.lungeShift);
    yield this.presentFrame(move.strike);

    if (this.interact(move.hit)) {
      yield this.presentFrame(move.grab);
      this.nudge(move.recoilShift);
      yield this.presentFrame(move.recoil);
      this.sound(move.liftCue);
      this.nudge(move.liftShift);
      this.state.actionMode = ActionMode.Interruptible;

      if (this.targetRoleIsFatty()) {
        yield this.presentFrame(move.fattyStrain);
        this.hurt(move.fattyHealthCost);
        this.sound(move.fattyHurtCue);

        for (const frame of move.fattyCollapse) {
          yield this.presentFrame(frame);
        }

        yield this.refresh();

        return;
      }

      for (const frame of move.heave) {
        yield this.presentFrame(frame);
      }

      for (;;) {
        this.sound(move.liftCue);
        yield this.presentFrame(move.hold);

        if (!this.compareFacingAdjustedPlayerCommand()) {
          break;
        }

        yield this.presentFrame(move.holdLifted);

        if (!this.compareFacingAdjustedPlayerCommand()) {
          break;
        }
      }

      this.sound(move.throwCue);
      this.state.linkedState = LinkedState.Released;
      this.nudge(move.throwShift);
      yield this.presentFrame(move.throwPose);
      this.nudge(move.recoverShift);
    }

    yield* this.settle(move.settle);
  }

  /** Recovered interior entry; retained for original-program correspondence. */
  protected *shortPunch(): ActorSequence {
    const move = PLAYER_MOVES.shortPunch;

    this.sound(move.strikeCue);
    yield this.presentFrame(move.strike);

    if (this.interact(move.hit)) {
      yield this.presentFrame(move.followThrough);
    }

    yield* this.settle(move.settle);
  }

  /** Recovered interior entry; retained for original-program correspondence. */
  protected *alternatePunch(): ActorSequence {
    const move = PLAYER_MOVES.alternatePunch;

    this.sound(move.strikeCue);
    yield this.presentFrame(move.strike);

    if (this.interact(move.hit)) {
      yield this.presentFrame(move.followThrough);
    }

    yield* this.settle(move.settle);
  }

  /** Recovered interior entry; retained for original-program correspondence. */
  protected *shortStrike(): ActorSequence {
    const move = PLAYER_MOVES.shortStrike;

    this.nudge(move.lungeShift);
    yield this.presentFrame(move.lunge);
    this.nudge(move.recoilShift);
    yield this.presentFrame(move.recoil);
    this.nudge(move.recoverShift);

    do {
      yield this.presentFrame(move.recover);
    } while (this.commandUnchanged());

    yield this.refresh();
  }
}

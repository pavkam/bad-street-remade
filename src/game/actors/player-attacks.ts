import { PLAYER_MOVES } from '../../data/actor-animations/player.js';
import { ActionMode, LinkedState } from '../game-rules.js';
import { ActorSignal } from './action.js';
import type { ActorSequence } from './actor.js';
import type { PlayerActor } from './player.js';

/** Player attacks: the strikes of every level and the measures they use on their target. */
export class PlayerAttackMoves {
  constructor(private readonly player: PlayerActor) {}

  *risingStrike(): ActorSequence {
    const move = PLAYER_MOVES.risingStrike;

    yield this.player.presentFrame(move.windUp);
    yield* this.player.playSteps(move.arc, move.hit);
    yield* this.player.reactionsMoves.settle(move.landing);
  }

  *forwardThrow(): ActorSequence {
    const move = PLAYER_MOVES.forwardThrow;

    this.player.broadcast(ActorSignal.ThrowRelease);
    yield this.player.presentFrame(move.grab);

    if (!this.player.interact(move.hit)) {
      for (const frame of move.whiff) {
        yield this.player.presentFrame(frame);
      }

      yield this.player.refresh();

      return;
    }

    if (this.player.reactionsMoves.playerTargetIsBulldog()) {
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
    const move = PLAYER_MOVES.sweep;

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

    yield* this.player.reactionsMoves.settle(move.settle);
  }

  *raisedStrike(): ActorSequence {
    const move = PLAYER_MOVES.raisedStrike;

    yield this.player.presentFrame(move.strike);

    if (this.player.interact(move.hit)) {
      yield* this.player.playSteps(move.follow);

      if (this.player.reactionsMoves.targetRoleIsFatty()) {
        yield this.player.presentFrame(move.fattyStrain);
        this.player.hurt(move.fattyHealthCost);
        this.player.sound(move.fattyHurtCue);

        for (const frame of move.fattyCollapse) {
          yield this.player.presentFrame(frame);
        }

        yield this.player.refresh();

        return;
      }

      this.player.nudge(move.dropShift);
      yield this.player.presentFrame(move.drop);
    }

    yield* this.player.reactionsMoves.settle(move.settle);
  }

  *liftStrike(): ActorSequence {
    const move = PLAYER_MOVES.liftStrike;

    this.player.nudge(move.lungeShift);
    yield this.player.presentFrame(move.strike);

    if (!this.player.interact(move.hit)) {
      this.player.nudge(move.pullBackShift);
      yield* this.player.reactionsMoves.settle(move.missSettle);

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
    const move = PLAYER_MOVES.turningStrike;

    this.player.nudge(move.lungeShift);
    yield this.player.presentFrame(move.strike);

    if (this.player.interact(move.hit)) {
      yield* this.player.playSteps(move.follow);
    } else {
      this.player.nudge(move.missShift);
    }

    yield* this.player.reactionsMoves.settle(move.settle);
  }

  *forwardStrike(): ActorSequence {
    const move = PLAYER_MOVES.forwardStrike;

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

    yield* this.player.reactionsMoves.settle(move.settle);
  }

  *extendedStrike(): ActorSequence {
    const move = PLAYER_MOVES.extendedStrike;

    this.player.nudge(move.reachShift);
    this.player.broadcast(ActorSignal.ThrowRelease);
    yield this.player.presentFrame(move.reach);
    this.player.nudge(move.punchShift);
    yield this.player.presentFrame(move.punch);

    if (this.player.interact(move.hit)) {
      this.player.sound(move.hitCue);
      yield this.player.presentFrame(move.followThrough);
    }

    yield* this.player.reactionsMoves.settle(move.settle);
  }

  *combinationStrike(): ActorSequence {
    const move = PLAYER_MOVES.combinationStrike;

    this.player.sound(move.strikeCue);
    yield this.player.presentFrame(move.strike);
    this.player.interact(move.hit);

    for (const frame of move.followThrough) {
      yield this.player.presentFrame(frame);
    }

    yield* this.player.reactionsMoves.settle(move.settle);
  }

  *jumpKick(): ActorSequence {
    const move = PLAYER_MOVES.jumpKick;

    this.player.sound(move.takeoffCue);
    this.player.broadcast(ActorSignal.ThrowRelease);

    for (const frame of move.launch) {
      yield this.player.presentFrame(frame);
    }

    // The player's vertical position is raised by a fixed height step while the kick can hit.
    this.player.movementMoves.riseForKick();

    for (const frame of move.kick) {
      yield this.player.presentFrame(frame);
      this.player.interact(move.hit);
    }

    this.player.movementMoves.descendFromKick();

    for (const frame of move.descent) {
      yield this.player.presentFrame(frame);
    }

    yield this.player.presentFrame(move.landing);
    yield* this.player.reactionsMoves.settle(move.settle);
  }

  *repeatedStrike(): ActorSequence {
    const move = PLAYER_MOVES.repeatedStrike;

    this.player.face('forward');
    yield this.player.presentFrame(move.strike);

    if (!this.player.interact(move.hit)) {
      yield* this.player.reactionsMoves.settle(move.missSettle);

      return;
    }

    yield* this.player.movementMoves.swing(move, move.firstSwing);

    for (;;) {
      this.player.face('forward');
      yield this.player.presentFrame(move.readyBetweenSwings);

      if (!this.player.reactionsMoves.compareFacingAdjustedPlayerCommand()) {
        break;
      }

      yield* this.player.movementMoves.swing(move, move.nextSwing);

      if (!this.player.reactionsMoves.compareFacingAdjustedPlayerCommand()) {
        break;
      }

      yield this.player.presentFrame(move.beforeNextSwing);
    }

    this.player.state.linkedState = LinkedState.Released;

    for (const frame of move.finish) {
      yield this.player.presentFrame(frame);
    }

    yield this.player.refresh();
  }

  *heldLinkedStrike(): ActorSequence {
    const move = PLAYER_MOVES.heldLinkedStrike;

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

      if (this.player.reactionsMoves.targetRoleIsFatty()) {
        yield this.player.presentFrame(move.fattyStrain);
        this.player.hurt(move.fattyHealthCost);
        this.player.sound(move.fattyHurtCue);

        for (const frame of move.fattyCollapse) {
          yield this.player.presentFrame(frame);
        }

        yield this.player.refresh();

        return;
      }

      for (const frame of move.heave) {
        yield this.player.presentFrame(frame);
      }

      for (;;) {
        this.player.sound(move.liftCue);
        yield this.player.presentFrame(move.hold);

        if (!this.player.reactionsMoves.compareFacingAdjustedPlayerCommand()) {
          break;
        }

        yield this.player.presentFrame(move.holdLifted);

        if (!this.player.reactionsMoves.compareFacingAdjustedPlayerCommand()) {
          break;
        }
      }

      this.player.sound(move.throwCue);
      this.player.state.linkedState = LinkedState.Released;
      this.player.nudge(move.throwShift);
      yield this.player.presentFrame(move.throwPose);
      this.player.nudge(move.recoverShift);
    }

    yield* this.player.reactionsMoves.settle(move.settle);
  }

  /** Recovered interior entry; retained for original-program correspondence. */
  *shortPunch(): ActorSequence {
    const move = PLAYER_MOVES.shortPunch;

    this.player.sound(move.strikeCue);
    yield this.player.presentFrame(move.strike);

    if (this.player.interact(move.hit)) {
      yield this.player.presentFrame(move.followThrough);
    }

    yield* this.player.reactionsMoves.settle(move.settle);
  }

  /** Recovered interior entry; retained for original-program correspondence. */
  *alternatePunch(): ActorSequence {
    const move = PLAYER_MOVES.alternatePunch;

    this.player.sound(move.strikeCue);
    yield this.player.presentFrame(move.strike);

    if (this.player.interact(move.hit)) {
      yield this.player.presentFrame(move.followThrough);
    }

    yield* this.player.reactionsMoves.settle(move.settle);
  }

  /** Recovered interior entry; retained for original-program correspondence. */
  *shortStrike(): ActorSequence {
    const move = PLAYER_MOVES.shortStrike;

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

import { PLAYER_MOVES } from '../../data/actor-animations/player.js';
import type { JumpArc, JumpArcs } from '../../data/actor-animations/types.js';
import { BYTE_MASK, toByte } from '../encoding.js';
import { ActorSignal } from './action.js';
import type { ActorSequence } from './actor.js';
import { ACTOR_RULES } from './rule-values.js';
import { PlayerReactions } from './player-reactions.js';

/** Player locomotion: standing, crouching, walking and jumping. */
export abstract class PlayerMovement extends PlayerReactions {
  /** Picks the trajectory from the momentum built up, drawing the jump's progress first. */
  protected selectJumpArc(jumps: JumpArcs): JumpArc {
    if (
      this.decideAfter(() => {
        this.advanceJumpProgress();
      }, false)
    ) {
      return jumps.highTuck;
    }

    if (this.compareJumpMomentumWithLongJumpThreshold().below) {
      return jumps.lowTuck;
    }

    return this.compareJumpMomentumWithMaximum().below ? jumps.highRaised : jumps.lowRaised;
  }

  /** Flies the arc, sounds the landing just before the landing pose, then hands back control. */
  protected *flyJump(jump: JumpArc, landingCue: number): ActorSequence {
    for (const frame of jump.arc) {
      yield this.presentFrame(frame);
    }

    this.sound(landingCue);
    yield this.presentFrame(jump.landing);
    yield this.refresh();
  }

  protected *runningJump(): ActorSequence {
    const move = PLAYER_MOVES.runningJump;

    this.sound(move.takeoffCue);
    yield* this.flyJump(this.selectJumpArc(move.jumps), move.landingCue);
  }

  protected *standingJump(): ActorSequence {
    const move = PLAYER_MOVES.standingJump;

    this.sound(move.takeoffCue);
    this.broadcast(ActorSignal.Jump);
    yield* this.flyJump(this.selectJumpArc(move.jumps), move.landingCue);
  }

  protected *idle(): ActorSequence {
    yield this.presentFrame(PLAYER_MOVES.idle.stance);
    yield this.refresh();
  }

  protected *heldCrouch(): ActorSequence {
    do {
      yield this.presentFrame(PLAYER_MOVES.heldCrouch.crouch);
    } while (this.commandUnchanged());

    yield this.refresh();
  }

  protected *walkWhileHeld(): ActorSequence {
    const move = PLAYER_MOVES.walkWhileHeld;

    this.face('forward');
    yield this.presentFrame(move.stand);

    for (;;) {
      for (const frame of move.stride) {
        if (!this.commandUnchanged()) {
          yield this.refresh();

          return;
        }

        yield this.presentFrame(frame);
      }
    }
  }

  /** One swing of the repeated strike: wind up, swing forward, then recover facing back. */
  protected *swing(
    move: typeof PLAYER_MOVES.repeatedStrike,
    round: typeof PLAYER_MOVES.repeatedStrike.firstSwing,
  ): ActorSequence {
    yield this.presentFrame(round.windUp);
    this.nudge(move.swingShift);
    yield this.presentFrame(round.swing);
    this.face('backward');
    this.nudge(move.swingBackShift);
    yield this.presentFrame(round.recover);
  }

  increaseEntityHeightByThirtyTwo(): {
    height: number;
    withinRange: boolean;
  } {
    const total = this.state.y + ACTOR_RULES.heightStep;
    const height = toByte(total);

    this.state.y = height;

    return { height, withinRange: total <= BYTE_MASK };
  }

  decreaseEntityHeightByThirtyTwo(): {
    height: number;
    belowRange: boolean;
  } {
    const oldHeight = this.state.y;
    const height = toByte(oldHeight - ACTOR_RULES.heightStep);

    this.state.y = height;

    return { height, belowRange: oldHeight < ACTOR_RULES.heightStep };
  }

  compareJumpMomentumWithLongJumpThreshold(): {
    below: boolean;
    equal: boolean;
  } {
    const value = this.game.entities.jumpMomentum;

    return {
      below: value < ACTOR_RULES.longJumpThreshold,
      equal: value === ACTOR_RULES.longJumpThreshold,
    };
  }

  compareJumpMomentumWithMaximum(): {
    below: boolean;
    saturated: boolean;
  } {
    const value = this.game.entities.jumpMomentum;

    return { below: value < BYTE_MASK, saturated: value === BYTE_MASK };
  }
}

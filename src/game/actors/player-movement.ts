import { PLAYER_MOVES } from '../../data/actor-animations/player.js';
import type { JumpArc, JumpArcs } from '../../data/actor-animations/types.js';
import { BYTE_MASK } from '../encoding.js';
import { wrapRows } from '../entities/coordinates.js';
import { ActorSignal } from './action.js';
import type { ActorSequence } from './actor.js';
import { PlayerReactions } from './player-reactions.js';

/** Rows the player rises while a jump kick can hit. */
const JUMP_KICK_RISE = 32;
/** Jump momentum from which a jump counts as long. */
const LONG_JUMP_THRESHOLD = 195;

/** Player locomotion: standing, crouching, walking and jumping. */
export abstract class PlayerMovement extends PlayerReactions {
  /** Builds up the jump momentum, then picks the trajectory from it. */
  protected selectJumpArc(jumps: JumpArcs): JumpArc {
    this.increaseJumpMomentum();

    if (this.hasShortJumpMomentum()) {
      return jumps.lowTuck;
    }

    return this.hasUnsaturatedJumpMomentum() ? jumps.highRaised : jumps.lowRaised;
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

  /** Raises the player for the jump kick's hit window, wrapping within a page. */
  riseForKick(): void {
    this.state.y = wrapRows(this.state.y + JUMP_KICK_RISE);
  }

  /** Brings the player back down after the jump kick's hit window. */
  descendFromKick(): void {
    this.state.y = wrapRows(this.state.y - JUMP_KICK_RISE);
  }

  /** Whether the jump has built up less momentum than a long jump needs. */
  hasShortJumpMomentum(): boolean {
    return this.game.entities.jumpMomentum < LONG_JUMP_THRESHOLD;
  }

  /** Whether the jump momentum is still below its maximum (a byte). */
  hasUnsaturatedJumpMomentum(): boolean {
    return this.game.entities.jumpMomentum < BYTE_MASK;
  }
}

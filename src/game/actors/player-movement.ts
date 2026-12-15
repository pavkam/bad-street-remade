import { PLAYER_MOVES } from '../../data/actor-animations/player.js';
import type { JumpArc, JumpArcs } from '../../data/actor-animations/types.js';
import { BYTE_MASK } from '../encoding.js';
import { wrapRows } from '../entities/coordinates.js';
import { ActorSignal } from './action.js';
import type { ActorSequence } from './actor.js';
import type { PlayerActor } from './player.js';

/** Rows the player rises while a jump kick can hit. */
const JUMP_KICK_RISE = 32;
/** Jump momentum from which a jump counts as long. */
const LONG_JUMP_THRESHOLD = 195;

/** Player locomotion: standing, crouching, walking and jumping. */
export class PlayerMovementMoves {
  constructor(private readonly player: PlayerActor) {}

  /** Builds up the jump momentum, then picks the trajectory from it. */
  selectJumpArc(jumps: JumpArcs): JumpArc {
    this.player.increaseJumpMomentum();

    if (this.hasShortJumpMomentum()) {
      return jumps.lowTuck;
    }

    return this.hasUnsaturatedJumpMomentum() ? jumps.highRaised : jumps.lowRaised;
  }

  /** Flies the arc, sounds the landing just before the landing pose, then hands back control. */
  *flyJump(jump: JumpArc, landingCue: number): ActorSequence {
    for (const frame of jump.arc) {
      yield this.player.presentFrame(frame);
    }

    this.player.sound(landingCue);
    yield this.player.presentFrame(jump.landing);
    yield this.player.refresh();
  }

  *runningJump(): ActorSequence {
    const move = PLAYER_MOVES.runningJump;

    this.player.sound(move.takeoffCue);
    yield* this.flyJump(this.selectJumpArc(move.jumps), move.landingCue);
  }

  *standingJump(): ActorSequence {
    const move = PLAYER_MOVES.standingJump;

    this.player.sound(move.takeoffCue);
    this.player.broadcast(ActorSignal.Jump);
    yield* this.flyJump(this.selectJumpArc(move.jumps), move.landingCue);
  }

  *idle(): ActorSequence {
    yield this.player.presentFrame(PLAYER_MOVES.idle.stance);
    yield this.player.refresh();
  }

  *heldCrouch(): ActorSequence {
    do {
      yield this.player.presentFrame(PLAYER_MOVES.heldCrouch.crouch);
    } while (this.player.commandUnchanged());

    yield this.player.refresh();
  }

  *walkWhileHeld(): ActorSequence {
    const move = PLAYER_MOVES.walkWhileHeld;

    this.player.face('forward');
    yield this.player.presentFrame(move.stand);

    for (;;) {
      for (const frame of move.stride) {
        if (!this.player.commandUnchanged()) {
          yield this.player.refresh();

          return;
        }

        yield this.player.presentFrame(frame);
      }
    }
  }

  /** One swing of the repeated strike: wind up, swing forward, then recover facing back. */
  *swing(
    move: typeof PLAYER_MOVES.repeatedStrike,
    round: typeof PLAYER_MOVES.repeatedStrike.firstSwing,
  ): ActorSequence {
    yield this.player.presentFrame(round.windUp);
    this.player.nudge(move.swingShift);
    yield this.player.presentFrame(round.swing);
    this.player.face('backward');
    this.player.nudge(move.swingBackShift);
    yield this.player.presentFrame(round.recover);
  }

  /** Raises the player for the jump kick's hit window, wrapping within a page. */
  riseForKick(): void {
    this.player.state.y = wrapRows(this.player.state.y + JUMP_KICK_RISE);
  }

  /** Brings the player back down after the jump kick's hit window. */
  descendFromKick(): void {
    this.player.state.y = wrapRows(this.player.state.y - JUMP_KICK_RISE);
  }

  /** Whether the jump has built up less momentum than a long jump needs. */
  hasShortJumpMomentum(): boolean {
    return this.player.game.entities.jumpMomentum < LONG_JUMP_THRESHOLD;
  }

  /** Whether the jump momentum is still below its maximum (a byte). */
  hasUnsaturatedJumpMomentum(): boolean {
    return this.player.game.entities.jumpMomentum < BYTE_MASK;
  }
}

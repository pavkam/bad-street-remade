import { moves } from './moves.js';
import type { JumpArc, JumpArcs } from '../shared/types.js';
import { GameParameters } from '../../parameters.js';
import { wrapRows } from '../../entities/coordinates.js';
import { ActorSignal } from '../action.js';
import type { SoundCueId } from '../../audio/sound-cues.js';
import type { ActorSequence } from '../actor.js';
import type { PlayerActor } from './actor.js';

/** Rows the player rises while a jump kick can hit. */
const JUMP_KICK_RISE = 32;
/** What each jump-momentum increase adds (the total saturates at `GameParameters.jump.momentumCap`). */
const JUMP_MOMENTUM_STEP = 65;
/** Jump momentum from which a jump counts as long. */
const LONG_JUMP_THRESHOLD = 195;

/** Player locomotion: standing, crouching, walking and jumping. */
export class PlayerMovementMoves {
  constructor(private readonly player: PlayerActor) {}

  /** Builds up the jump momentum, then picks the trajectory from it. */
  selectJumpArc(jumps: JumpArcs): JumpArc {
    // Adds one step of jump momentum, saturating at the maximum (the original's momentum callback).
    // Whatever it returns, the script's decision after it is always "clear", so the tucked jump arc
    // that once hung on that decision can never be taken. The stored momentum is already 0 to 255:
    // its writers are this, the scheduler's decay (floored at 0) and the pool's reset to 0.
    const entities = this.player.game.entities;

    entities.jumpMomentum = Math.min(
      entities.jumpMomentum + JUMP_MOMENTUM_STEP,
      GameParameters.jump.momentumCap,
    );

    if (this.hasShortJumpMomentum()) {
      return jumps.lowTuck;
    }

    return this.hasUnsaturatedJumpMomentum() ? jumps.highRaised : jumps.lowRaised;
  }

  /** Flies the arc, sounds the landing just before the landing pose, then hands back control. */
  *flyJump(jump: JumpArc, landingCue: SoundCueId): ActorSequence {
    yield* this.player.presentFrames(jump.arc);

    this.player.sound(landingCue);
    yield this.player.presentFrame(jump.landing);
    yield this.player.refresh();
  }

  *runningJump(): ActorSequence {
    const move = moves.runningJump;

    this.player.sound(move.takeoffCue);
    yield* this.flyJump(this.selectJumpArc(move.jumps), move.landingCue);
  }

  *standingJump(): ActorSequence {
    const move = moves.standingJump;

    this.player.sound(move.takeoffCue);
    this.player.broadcast(ActorSignal.Jump);
    yield* this.flyJump(this.selectJumpArc(move.jumps), move.landingCue);
  }

  *idle(): ActorSequence {
    yield this.player.presentFrame(moves.idle.stance);
    yield this.player.refresh();
  }

  *heldCrouch(): ActorSequence {
    do {
      yield this.player.presentFrame(moves.heldCrouch.crouch);
    } while (this.player.commandUnchanged());

    yield this.player.refresh();
  }

  *walkWhileHeld(): ActorSequence {
    const move = moves.walkWhileHeld;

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
    move: typeof moves.repeatedStrike,
    round: typeof moves.repeatedStrike.firstSwing,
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

  /** Whether the jump momentum is still below its cap. */
  hasUnsaturatedJumpMomentum(): boolean {
    return this.player.game.entities.jumpMomentum < GameParameters.jump.momentumCap;
  }
}

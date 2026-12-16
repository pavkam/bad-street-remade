import { moves } from './moves.js';
import type { JumpArc, JumpArcs } from '../shared/types.js';
import { GameParameters } from '../../parameters.js';
import { ActorSignal } from '../action.js';
import type { SoundCueId } from '../../audio/sound-cues.js';
import type { ActorSequence } from '../actor.js';
import type { PlayerActor } from './actor.js';

// Player locomotion: standing, crouching, walking and jumping.

/** Builds up the jump momentum, then picks the trajectory from it. */
export function selectJumpArc(player: PlayerActor, jumps: JumpArcs): JumpArc {
  // Adds one step of jump momentum, saturating at the maximum (the original's momentum callback).
  // Whatever it returns, the script's decision after it is always "clear", so the tucked jump arc
  // that once hung on that decision can never be taken. The stored momentum is already 0 to 255:
  // its writers are this, the scheduler's decay (floored at 0) and the resets to 0.
  const shared = player.game.sharedByKind.player;

  shared.jumpMomentum = Math.min(
    shared.jumpMomentum + GameParameters.jump.momentumStep,
    GameParameters.jump.momentumCap,
  );

  if (hasShortJumpMomentum(player)) {
    return jumps.lowTuck;
  }

  return hasUnsaturatedJumpMomentum(player) ? jumps.highRaised : jumps.lowRaised;
}

/** Flies the arc, sounds the landing just before the landing pose, then hands back control. */
function* flyJump(player: PlayerActor, jump: JumpArc, landingCue: SoundCueId): ActorSequence {
  yield* player.presentFrames(jump.arc);

  player.sound(landingCue);
  yield player.presentFrame(jump.landing);
  yield player.refresh();
}

export function* runningJump(player: PlayerActor): ActorSequence {
  const move = moves.runningJump;

  player.sound(move.takeoffCue);
  yield* flyJump(player, selectJumpArc(player, move.jumps), move.landingCue);
}

export function* standingJump(player: PlayerActor): ActorSequence {
  const move = moves.standingJump;

  player.sound(move.takeoffCue);
  player.broadcast(ActorSignal.Jump);
  yield* flyJump(player, selectJumpArc(player, move.jumps), move.landingCue);
}

export function* idle(player: PlayerActor): ActorSequence {
  yield player.presentFrame(moves.idle.stance);
  yield player.refresh();
}

export function* heldCrouch(player: PlayerActor): ActorSequence {
  do {
    yield player.presentFrame(moves.heldCrouch.crouch);
  } while (player.commandUnchanged());

  yield player.refresh();
}

export function* walkWhileHeld(player: PlayerActor): ActorSequence {
  const move = moves.walkWhileHeld;

  player.face('forward');
  yield player.presentFrame(move.stand);

  for (;;) {
    for (const frame of move.stride) {
      if (!player.commandUnchanged()) {
        yield player.refresh();

        return;
      }

      yield player.presentFrame(frame);
    }
  }
}

/** One swing of the repeated strike: wind up, swing forward, then recover facing back. */
export function* swing(
  player: PlayerActor,

  move: typeof moves.repeatedStrike,
  round: typeof moves.repeatedStrike.firstSwing,
): ActorSequence {
  yield player.presentFrame(round.windUp);
  player.nudge(move.swingShift);
  yield player.presentFrame(round.swing);
  player.face('backward');
  player.nudge(move.swingBackShift);
  yield player.presentFrame(round.recover);
}

/**
 * Lowers the player by the jump kick's drop for the hit window. Plain arithmetic: a jump kick starts
 * on the floor row (236, where every move ends) and its launch lifts the player 44 rows (to 192),
 * so the window lies at 224 and the way back at 192, never past either end of the page.
 */
export function lowerForKick(player: PlayerActor): void {
  player.state.y += GameParameters.jump.kickDrop;
}

/** Raises the player back after the jump kick's hit window. */
export function raiseAfterKick(player: PlayerActor): void {
  player.state.y -= GameParameters.jump.kickDrop;
}

/** Whether the jump has built up less momentum than a long jump needs. */
function hasShortJumpMomentum(player: PlayerActor): boolean {
  return player.game.sharedByKind.player.jumpMomentum < GameParameters.jump.longJumpMomentum;
}

/** Whether the jump momentum is still below its cap. */
function hasUnsaturatedJumpMomentum(player: PlayerActor): boolean {
  return player.game.sharedByKind.player.jumpMomentum < GameParameters.jump.momentumCap;
}

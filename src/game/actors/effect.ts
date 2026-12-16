import { RECOVERY_MOVES } from './shared/recovery-moves.js';
import { partnerOf } from '../entities/pool.js';
import { requiredAt } from '../required.js';
import { wrapPage } from '../entities/coordinates.js';
import { Actor, type ActorSequence, type BehaviorFactory } from './actor.js';
import { BoundaryMode, headingOf } from '../entities/motion-rules.js';

/** The rows a flying piece falls in one step; each step takes one of them at random, by its place here. */
const FLYING_PIECE_DROPS: readonly number[] = Object.values({
  quickest: 18,
  quick: 14,
  slow: 10,
  slowest: 6,
});

/** A flying piece keeps moving on its own for this many updates after each vertical step (see `MotionUpdates`). */
const MOTION_UPDATES_AFTER_STEP = 20;
/** The top of the play area: a flying piece that has risen above this row is out of play (rows count down the screen). */
const CEILING_ROW = 20;
/** The recovery waits this many steps before the actor appears, one counted off per pass of its waiting frame. */
const RECOVERY_WAIT_STEPS = 31;
/** The shorter wait that follows once the recovery has restarted. */
const RECOVERY_RESTART_WAIT_STEPS = 11;

/** Shared behavior for this actor family. */
export abstract class EffectActor extends Actor {
  protected *removeParticle(): ActorSequence {
    yield this.remove();
  }

  protected *beginFixedRecovery(): ActorSequence {
    const move = RECOVERY_MOVES.beginFixedRecovery;

    this.snapshotFacing();
    this.saveFixedAction(() => this.fallingRecovery());
    this.beginRecovery();
    this.sound(move.recoveryCue);
    this.restartRecoveryCountdown();

    do {
      yield this.presentFrame(move.waiting);
    } while (this.advanceRecovery().finished);

    yield this.presentFrame(move.appear);
    this.react('interruptible', () => this.saveWhenFacingChanges(), {
      create: () => this.restartFacingRecovery(),
    });
    yield this.resume();
  }

  protected *restartFacingRecovery(): ActorSequence {
    const move = RECOVERY_MOVES.restartFacingRecovery;

    this.beginRecovery();

    do {
      yield this.presentFrame(move.waiting);
    } while (this.advanceRecovery().finished);

    this.sound(move.recoveryCue);
    this.restartRecoveryCountdown();

    do {
      yield this.presentFrame(move.waitingAgain);
    } while (this.advanceRecovery().finished);

    yield this.presentFrame(move.appear);
    this.react('interruptible', () => this.saveWhenFacingChanges(), {
      create: () => this.restartFacingRecovery(),
    });
    yield this.resume();
  }

  protected *fallingRecovery(): ActorSequence {
    const move = RECOVERY_MOVES.fallingRecovery;

    // Rides in until the player is hit, then bounces away, and starts over.
    for (;;) {
      yield this.presentFrame(move.rideIn);

      if (!this.strike(move.hit)) {
        yield this.presentFrame(move.crouch);

        if (!this.strike(move.hit)) {
          continue;
        }
      }

      yield* this.presentFrames(move.bounce);
    }
  }

  /** Whether the actor has risen above the ceiling row (rows count down the screen, so smaller is higher). */
  isAboveHighRowLimit(): boolean {
    return this.state.y < CEILING_ROW;
  }

  /** Moves the actor by the current vertical motion step (wrapping within a page) and restarts its motion phase. */
  applyRandomHeightOffsetAndResetMotionPhase(phase: number): void {
    const actor = this.state;

    // A ball that drops past the page's bottom row comes back at its top.
    actor.y = wrapPage(requiredAt(FLYING_PIECE_DROPS, phase) + actor.y);
    actor.motion.updatesLeft = MOTION_UPDATES_AFTER_STEP;
  }

  beginRecovery(): void {
    this.game.shared.recovery = {
      x: this.state.x,
      ticksRemaining: RECOVERY_WAIT_STEPS,
    };
  }

  restartRecoveryCountdown(): void {
    this.game.shared.recovery.ticksRemaining = RECOVERY_RESTART_WAIT_STEPS;
  }

  advanceRecovery(): { ticksRemaining: number; finished: boolean } {
    const recovery = this.game.shared.recovery;

    this.state.x = recovery.x;
    recovery.ticksRemaining = Math.max(0, recovery.ticksRemaining - 1);

    return { ticksRemaining: recovery.ticksRemaining, finished: recovery.ticksRemaining === 0 };
  }

  /** The motion heads the way the partner faces. */
  copyPartnerMovementFacing(): void {
    this.state.motion.speed =
      Math.abs(this.state.motion.speed) * headingOf(partnerOf(this.state).facing);
  }

  /**
   * Chooses, at random, which of the vertical steps a thrown piece takes each update; the piece
   * keeps it. No other piece can read it: two thrown pieces are never alive together (the room for
   * a piece holds one, tests/effect-shared-values.test.mjs).
   */
  chooseRandomHeightPhase(): number {
    return this.game.randomInteger(FLYING_PIECE_DROPS.length);
  }

  saveFixedAction(create: BehaviorFactory): void {
    this.script.setAsideBehavior({ create });
  }

  saveWhenFacingChanges(): boolean {
    if (this.state.facing === this.game.shared.facingSnapshot) {
      return false;
    }

    this.setAsideAction();
    this.snapshotFacing();

    return true;
  }

  snapshotFacing(): boolean {
    this.game.shared.facingSnapshot = this.state.facing;
    this.state.boundaryMode = BoundaryMode.Free;

    return true;
  }
}

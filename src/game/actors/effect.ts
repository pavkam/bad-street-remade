import { RECOVERY_MOVES } from './shared/recovery-moves.js';
import { linkedOf, VERTICAL_MOTION_STEPS } from '../entities/pool.js';
import { requiredAt } from '../encoding.js';
import { wrapPage } from '../world/projection.js';
import { Actor, type ActorSequence, type BehaviorFactory } from './actor.js';
import { BoundaryMode, headingOf } from '../entities/motion-rules.js';

/** The row of the top of the play area: a flying piece that has risen above it is out of play (rows count down the screen). */
const CEILING_ROW = 20;
/** Updates a flying piece keeps moving on its own after each vertical step (see `MotionUpdates`). */
const MOTION_UPDATES_AFTER_STEP = 20;
/** Steps the recovery waits before the actor appears, one counted off per pass of its waiting frame. */
const RECOVERY_WAIT_STEPS = 31;
/** Steps of the shorter wait that follows once the recovery has restarted. */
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
  applyRandomHeightOffsetAndResetMotionPhase(): void {
    const actor = this.state;

    actor.y = wrapPage(
      requiredAt(VERTICAL_MOTION_STEPS, this.game.sharedByKind.effect.verticalPhase) + actor.y,
    );
    actor.motionUpdatesLeft = MOTION_UPDATES_AFTER_STEP;
  }

  beginRecovery(): void {
    this.game.sharedByKind.effect.recovery = {
      x: this.state.x,
      ticksRemaining: RECOVERY_WAIT_STEPS,
    };
  }

  restartRecoveryCountdown(): void {
    this.game.sharedByKind.effect.recovery.ticksRemaining = RECOVERY_RESTART_WAIT_STEPS;
  }

  advanceRecovery(): { ticksRemaining: number; finished: boolean } {
    const recovery = this.game.sharedByKind.effect.recovery;

    this.state.x = recovery.x;
    recovery.ticksRemaining = Math.max(0, recovery.ticksRemaining - 1);

    return { ticksRemaining: recovery.ticksRemaining, finished: recovery.ticksRemaining === 0 };
  }

  /** The motion heads the way the linked actor faces. */
  copyLinkedMovementFacing(): void {
    this.state.motionSpeed =
      Math.abs(this.state.motionSpeed) * headingOf(linkedOf(this.state).facing);
  }

  /**
   * Stores a random 0 to 3 as the vertical phase The decision it hands the script is
   * always "set".
   */
  chooseRandomHeightPhase(): number {
    const index = this.game.randomInteger(VERTICAL_MOTION_STEPS.length);

    this.game.sharedByKind.effect.verticalPhase = index;

    return index;
  }

  saveFixedAction(create: BehaviorFactory): void {
    this.script.setAsideBehavior({ create });
  }

  saveWhenFacingChanges(): boolean {
    if (this.state.facing === this.game.sharedByKind.effect.facingSnapshot) {
      return false;
    }

    this.setAsideAction();
    this.snapshotFacing();

    return true;
  }

  snapshotFacing(): boolean {
    this.game.sharedByKind.effect.facingSnapshot = this.state.facing;
    this.state.boundaryMode = BoundaryMode.None;

    return true;
  }
}

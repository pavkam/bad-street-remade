import { RECOVERY_MOVES } from '../../data/actor-animations/recovery.js';
import { VERTICAL_MOTION_STEPS } from '../../data/entity-rules.js';
import { requiredAt } from '../encoding.js';
import { wrapRows } from '../entities/coordinates.js';
import type { ActorSequence } from './actor.js';
import { GameActor } from './game-actor.js';

/** Rows: an actor above this one is "below row twenty" (rows count down the screen). */
const HIGH_ROW_LIMIT = 20;
/** What a vertical motion step restarts the actor's motion phase at. */
const RESTARTED_MOTION_PHASE = 20;
const RECOVERY_START_TICKS = 31;
const RECOVERY_RETRY_TICKS = 11;

/** Shared behavior for this actor family. */
export abstract class EffectActor extends GameActor {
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
      name: 'restartFacingRecovery',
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
      name: 'restartFacingRecovery',
      create: () => this.restartFacingRecovery(),
    });
    yield this.resume();
  }

  protected *fallingRecovery(): ActorSequence {
    const move = RECOVERY_MOVES.fallingRecovery;

    // Rides in until the player is hit, then bounces away, and starts over.
    for (;;) {
      yield this.presentFrame(move.rideIn);

      if (!this.interact(move.hit)) {
        yield this.presentFrame(move.crouch);

        if (!this.interact(move.hit)) {
          continue;
        }
      }

      for (const frame of move.bounce) {
        yield this.presentFrame(frame);
      }
    }
  }

  /** Whether the actor is above row 20 (rows count down the screen, so smaller is higher). */
  isAboveHighRowLimit(): boolean {
    return this.state.y < HIGH_ROW_LIMIT;
  }

  /** Moves the actor by the current vertical motion step (wrapping within a page) and restarts its motion phase. */
  applyRandomHeightOffsetAndResetMotionPhase(): void {
    const actor = this.state;

    actor.y = wrapRows(
      requiredAt(VERTICAL_MOTION_STEPS, this.game.entities.verticalPhase) + actor.y,
    );
    actor.motionPhase = RESTARTED_MOTION_PHASE;
  }

  beginRecovery(): void {
    this.game.entities.recovery = {
      x: this.state.x,
      ticksRemaining: RECOVERY_START_TICKS,
    };
  }

  restartRecoveryCountdown(): void {
    this.game.entities.recovery.ticksRemaining = RECOVERY_RETRY_TICKS;
  }

  advanceRecovery(): { ticksRemaining: number; finished: boolean } {
    const recovery = this.game.entities.recovery;

    this.state.x = recovery.x;
    recovery.ticksRemaining = Math.max(0, recovery.ticksRemaining - 1);

    return { ticksRemaining: recovery.ticksRemaining, finished: recovery.ticksRemaining === 0 };
  }
}

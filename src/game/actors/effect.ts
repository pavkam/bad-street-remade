import { RECOVERY_MOVES } from '../../data/actor-animations/recovery.js';
import { VERTICAL_MOTION_STEPS } from '../../data/entity-rules.js';
import { BYTE_MASK, requiredAt } from '../encoding.js';
import { wrapRows } from '../entities/coordinates.js';
import type { ActorSequence } from './actor.js';
import { GameActor } from './game-actor.js';
import { ACTOR_RULES, RECOVERY_RETRY_TICKS, RECOVERY_START_TICKS } from './rule-values.js';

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

  compareEntityHeightWithTwenty(): {
    below: boolean;
    equal: boolean;
  } {
    const height = this.state.y;

    return {
      below: height < ACTOR_RULES.impactResponseFrames,
      equal: height === ACTOR_RULES.impactResponseFrames,
    };
  }

  applyRandomHeightOffsetAndResetMotionPhase(): {
    height: number;
    wrapped: boolean;
  } {
    const actor = this.state;

    const total = requiredAt(VERTICAL_MOTION_STEPS, this.game.entities.verticalPhase) + actor.y;

    actor.y = wrapRows(total);
    actor.motionPhase = ACTOR_RULES.impactResponseFrames;

    return { height: wrapRows(total), wrapped: total > BYTE_MASK };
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

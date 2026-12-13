import { ANIMATION_CONTENT as recoveryContent } from '../../data/actor-animations/recovery.js';
import { VERTICAL_MOTION_STEPS } from '../../data/entity-rules.js';
import { BYTE_MASK, requiredAt } from '../encoding.js';
import type { ActorSequence } from './actor.js';
import { GameActor } from './game-actor.js';
import { ACTOR_RULES, RECOVERY_RETRY_TICKS, RECOVERY_START_TICKS } from './rule-values.js';

/** Shared behavior for this actor family. */
export abstract class EffectActor extends GameActor {
  protected *removeParticle(): ActorSequence {
    yield this.remove();
  }

  protected *beginFixedRecovery(): ActorSequence {
    this.snapshotFacing();
    this.saveFixedAction(() => this.fallingRecovery());
    this.beginRecovery();
    this.sound(recoveryContent.beginFixedRecovery.sounds[0]);
    this.restartRecoveryCountdown();

    cycle1: for (;;) {
      yield this.presentFrame(recoveryContent.beginFixedRecovery.frames[0]);

      if (this.advanceRecovery().finished) {
        continue cycle1;
      } else {
        yield this.presentFrame(recoveryContent.beginFixedRecovery.frames[1]);
        this.react('interruptible', () => this.saveWhenFacingChanges(), {
          name: 'restartFacingRecovery',
          create: () => this.restartFacingRecovery(),
        });
        yield this.resume();

        return;
      }
    }
  }

  protected *restartFacingRecovery(): ActorSequence {
    this.beginRecovery();

    cycle1: for (;;) {
      yield this.presentFrame(recoveryContent.restartFacingRecovery.frames[0]);

      if (this.advanceRecovery().finished) {
        continue cycle1;
      } else {
        this.sound(recoveryContent.restartFacingRecovery.sounds[0]);
        this.restartRecoveryCountdown();

        cycle2: for (;;) {
          yield this.presentFrame(recoveryContent.restartFacingRecovery.frames[1]);

          if (this.advanceRecovery().finished) {
            continue cycle2;
          } else {
            yield this.presentFrame(recoveryContent.restartFacingRecovery.frames[2]);
            this.react('interruptible', () => this.saveWhenFacingChanges(), {
              name: 'restartFacingRecovery',
              create: () => this.restartFacingRecovery(),
            });
            yield this.resume();

            return;
          }
        }
      }
    }
  }

  protected *fallingRecovery(): ActorSequence {
    cycle1: for (;;) {
      yield this.presentFrame(recoveryContent.fallingRecovery.frames[0]);
      phase2: {
        if (!this.interact(recoveryContent.fallingRecovery.interactions[0])) {
          yield this.presentFrame(recoveryContent.fallingRecovery.frames[1]);

          if (!this.interact(recoveryContent.fallingRecovery.interactions[0])) {
            continue cycle1;
          } else {
            break phase2;
          }
        } else {
          break phase2;
        }
      }

      yield this.presentFrame(recoveryContent.fallingRecovery.frames[2]);
      yield this.presentFrame(recoveryContent.fallingRecovery.frames[3]);
      yield this.presentFrame(recoveryContent.fallingRecovery.frames[4]);
      yield this.presentFrame(recoveryContent.fallingRecovery.frames[5]);
      yield this.presentFrame(recoveryContent.fallingRecovery.frames[6]);
      yield this.presentFrame(recoveryContent.fallingRecovery.frames[7]);
      yield this.presentFrame(recoveryContent.fallingRecovery.frames[8]);
      yield this.presentFrame(recoveryContent.fallingRecovery.frames[9]);
      yield this.presentFrame(recoveryContent.fallingRecovery.frames[10]);
      yield this.presentFrame(recoveryContent.fallingRecovery.frames[11]);
      yield this.presentFrame(recoveryContent.fallingRecovery.frames[12]);
      yield this.presentFrame(recoveryContent.fallingRecovery.frames[13]);
      yield this.presentFrame(recoveryContent.fallingRecovery.frames[14]);
      continue cycle1;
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

    actor.y = total & ACTOR_RULES.byteMask;
    actor.motionPhase = ACTOR_RULES.impactResponseFrames;

    return { height: total & BYTE_MASK, wrapped: total > ACTOR_RULES.byteMask };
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

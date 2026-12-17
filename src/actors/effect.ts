import { SoundPriority } from './sound-priority.js';
import { recovery } from '../sounds/index.js';
import { InteractionId } from './interactions.js';
import { step } from './shared/frames.js';
import { partnerOf } from './slots.js';
import { requiredAt } from '../utils.js';
import { wrapPage } from './world.js';
import { Actor, type ActorSequence, type BehaviorFactory } from './actor.js';
import { BoundaryMode, headingOf } from './facing.js';

/** The rows a flying piece falls in one step; each step takes one of them at random, by its place here. */
const FLYING_PIECE_DROPS: readonly number[] = Object.values({
  quickest: 18,
  quick: 14,
  slow: 10,
  slowest: 6,
});

/** A flying piece keeps moving on its own for this many frames after each vertical step (see `MotionFrames`). */
const MOTION_FRAMES_AFTER_STEP = 20;
/** The top of the play area: a flying piece that has risen above this row is out of play (rows count down the screen). */
const CEILING_ROW = 20;
/** The recovery waits this many steps before the actor appears, one counted off per pass of its waiting frame. */
const RECOVERY_WAIT_STEPS = 31;
/** The shorter wait that follows once the recovery has restarted. */
const RECOVERY_RESTART_WAIT_STEPS = 11;

/** The rider bounces away: the two drawings take turns, the first one crouched. */
const BOUNCE = [
  step('recoveryCrouched', { shift: 8, speed: 15 }),
  step('recoveryRide', { shift: 6, speed: 12 }),
  step('recoveryCrouched', { shift: -3 }),
  step('recoveryRide', { shift: 4 }),
  step('recoveryCrouched', { shift: -3 }),
  step('recoveryRide', { shift: -1 }),
  step('recoveryCrouched', { shift: 2 }),
  step('recoveryRide', { shift: -3 }),
  step('recoveryCrouched', { shift: 3 }),
  step('recoveryRide', { shift: 2 }),
  step('recoveryCrouched', { shift: -1 }),
  step('recoveryRide', { shift: -5 }),
  step('recoveryCrouched', { shift: -9 }),
] as const;

/** What is no fighter: it flies, falls or rides through. */
export abstract class EffectActor extends Actor {
  protected *removeParticle(): ActorSequence {
    yield this.remove();
  }

  protected *beginFixedRecovery(): ActorSequence {
    this.snapshotFacing();
    this.saveFixedAction(() => this.fallingRecovery());
    this.beginRecovery();
    this.sound(recovery, SoundPriority.blast, 'someone recovers');
    this.restartRecoveryCountdown();

    do {
      yield this.presentFrame(step('recoveryHidden', { stop: true }));
    } while (this.advanceRecovery().finished);

    yield this.presentFrame(step('recoveryRide'));
    this.react('interruptible', () => this.saveWhenFacingChanges(), {
      create: () => this.restartFacingRecovery(),
    });
    yield this.resume();
  }

  protected *restartFacingRecovery(): ActorSequence {
    this.beginRecovery();

    do {
      yield this.presentFrame(step('recoveryHidden', { stop: true }));
    } while (this.advanceRecovery().finished);

    this.sound(recovery, SoundPriority.blast, 'someone appears again');
    this.restartRecoveryCountdown();

    do {
      yield this.presentFrame(step('recoveryHidden', { stop: true }));
    } while (this.advanceRecovery().finished);

    yield this.presentFrame(step('recoveryRide'));
    this.react('interruptible', () => this.saveWhenFacingChanges(), {
      create: () => this.restartFacingRecovery(),
    });
    yield this.resume();
  }

  protected *fallingRecovery(): ActorSequence {
    const impact = { definition: InteractionId.RidingMotorcyclist, contactAhead: 40 };

    // Rides in until the player is hit, then bounces away, and starts over.
    for (;;) {
      yield this.presentFrame(step('recoveryRide', { speed: 27 }));

      if (!this.strike(impact)) {
        yield this.presentFrame(step('recoveryCrouched', { speed: 27 }));

        if (!this.strike(impact)) {
          continue;
        }
      }

      yield* this.presentFrames(BOUNCE);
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
    actor.motion.framesLeft = MOTION_FRAMES_AFTER_STEP;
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

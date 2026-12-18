import { simulationSteps } from '../../timing.js';
import { Enemy } from './enemy.js';
import { fuseImpact, knockback, recovery } from '../../sounds/index.js';
import { SoundPriority } from '../sound-priority.js';
import { roamFreely } from '../screen-edge.js';
import { UnitKind } from '../kinds.js';
import { UnitSize } from '../unit-size.js';
import { Interruption } from '../state.js';
import { type ActionSelection, SpawnBehavior, type Starts } from '../action.js';
import { Impact } from '../impact.js';
import { enemy } from '../declaration.js';
import { hit } from '../hit.js';
import { UNTOUCHABLE } from '../shared/bodies.js';
import { step } from '../shared/frames.js';
import { poseSheet } from '../shared/pose-sheet.js';
import type { BehaviorFactory, UnitSequence } from '../unit-script.js';

const sheet = poseSheet(
  'motorcyclist',
  {
    RideForward: { hurt: { near: 70, far: 80, floor: 40, ceiling: 110 } },
    RideCrouched: { hurt: { near: 70, far: 80, floor: 40, ceiling: 110 } },
    ImpactRaised: { hurt: UNTOUCHABLE },
    ImpactRecoil: { hurt: UNTOUCHABLE },
    Hidden: {
      anchor: 96,
      hurt: UNTOUCHABLE,
      picture: null,
    },
  },
  { recoveryHidden: 'Hidden', recoveryRide: 'RideForward', recoveryCrouched: 'RideCrouched' },
  { common: { anchor: 96 } },
);
const { poses } = sheet;

const SCORE = 500;
/** Recovery countdown in milliseconds. It advances while the rider is hidden. */
const RECOVERY_WAIT_MS = 1722;
/** The shorter wait that follows once the recovery has restarted. */
const RECOVERY_RESTART_WAIT_MS = 611;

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

/** Rides through the street; a light blow throws him off, and he is gone at the edge of the screen. */
class Motorcyclist extends Enemy {
  static readonly hits = {
    /** Struck by the motorcyclist as he rides through. */
    ride: hit(Impact.Knockdown, { height: 32, near: 60, far: 116, contactAhead: 40 }),
  };

  protected override readonly starts: Starts = {
    [SpawnBehavior.Default]: () => this.beginFixedRecovery(),
  };

  override answerToImpact(impact: Impact): ActionSelection | undefined {
    switch (impact) {
      case Impact.Light:
        return this.select(this.impact.bind(this), 'impact:Light');
      default:
        return super.answerToImpact(impact);
    }
  }

  // Street ten can end a wave while the rider still holds both places. The shared
  // landing action would leave him stationary, blocking every following rider.
  protected override *whenTimedOut(): UnitSequence {
    yield this.remove();
  }

  /** He is flung away, slower with every frame. */
  protected *impact(): UnitSequence {
    this.setInterruption(Interruption.ByNothing);
    this.sound(knockback, SoundPriority.blow, 'the motorcyclist is flung away');
    this.leaveAtScreenEdge(() => this.finishMotorcyclistImpact());
    yield this.presentFrame(step(poses.ImpactRaised, { speed: 24 }));
    yield this.presentFrame(step(poses.ImpactRaised, { speed: 21 }));
    yield this.presentFrame(step(poses.ImpactRaised, { speed: 18 }));
    yield this.presentFrame(step(poses.ImpactRaised, { speed: 15 }));

    for (;;) {
      yield this.presentFrame(step(poses.ImpactRecoil, { speed: 12 }));
    }
  }

  protected *finishMotorcyclistImpact(): UnitSequence {
    this.loseStamina(10);
    this.sound(fuseImpact, SoundPriority.blast, 'the motorcycle crashes');
    yield this.presentFrame(step(poses.ImpactRecoil, { milliseconds: 222, stop: true }));
    this.award(SCORE);
    yield this.remove();
  }

  protected *beginFixedRecovery(): UnitSequence {
    this.snapshotFacing();
    this.saveFixedAction(() => this.fallingRecovery());
    this.beginRecovery();
    this.sound(recovery, SoundPriority.blast, 'the motorcyclist recovers');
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

  protected *restartFacingRecovery(): UnitSequence {
    this.beginRecovery();

    do {
      yield this.presentFrame(step('recoveryHidden', { stop: true }));
    } while (this.advanceRecovery().finished);

    this.sound(recovery, SoundPriority.blast, 'the motorcyclist appears again');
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

  protected *fallingRecovery(): UnitSequence {
    const impact = Motorcyclist.hits.ride;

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

  beginRecovery(): void {
    this.game.shared.recovery = {
      x: this.state.x,
      ticksRemaining: simulationSteps(RECOVERY_WAIT_MS),
    };
  }

  restartRecoveryCountdown(): void {
    this.game.shared.recovery.ticksRemaining = simulationSteps(RECOVERY_RESTART_WAIT_MS);
  }

  advanceRecovery(): { ticksRemaining: number; finished: boolean } {
    const wait = this.game.shared.recovery;

    this.state.x = wait.x;
    wait.ticksRemaining = Math.max(0, wait.ticksRemaining - 1);

    return { ticksRemaining: wait.ticksRemaining, finished: wait.ticksRemaining === 0 };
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
    roamFreely(this.state);

    return true;
  }
}

/** The motorcyclist rides in from the left edge and through the street. */
export const motorcyclist = enemy({
  name: UnitKind.Motorcyclist,
  attributes: { size: UnitSize.BothPlaces, health: 10 },
  poses: sheet,
  enters: { left: {} },
  unit: () => Motorcyclist,
});

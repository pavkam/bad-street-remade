import { simulationSteps } from '../../timing.js';
import { Facing } from '../facing.js';
import { enemyUnit } from './enemy.js';
import { explosion, motorcycleEngine, shove } from '../../sounds/index.js';
import { roamFreely } from '../movement.js';
import { UnitSize } from '../unit-size.js';
import { Interruption } from '../state.js';
import { type ActionSelection, responses, SpawnBehavior, type Starts } from '../action.js';
import { Impact } from '../impact.js';
import { enemy } from '../declaration.js';
import { hit } from '../hit.js';
import { UNTOUCHABLE } from '../shared/bodies.js';
import { step } from '../shared/frames.js';
import type { BehaviorFactory, UnitSequence } from '../unit-script.js';
import grin from '../../../assets/graphics/hud/biker-grin.png';
import gag from '../../../assets/graphics/hud/biker-idle.png';
import ouch from '../../../assets/graphics/hud/biker-ouch.png';

const SCORE = 500;

/** Recovery countdown in milliseconds. It advances while the rider is hidden. */
const RECOVERY_WAIT_MS = 1722;

/** The shorter wait that follows once the recovery has restarted. */
const RECOVERY_RESTART_WAIT_MS = 611;

/** After a hit he stays out of the picture this long before he turns round and rides in again. */
const RETURN_WAIT_MS = 611;

/** Riders pick up the last saved heading and recovery position, even on a later street. */
export function riderState(): {
  facingSnapshot: Facing;
  recovery: { x: number; ticksRemaining: number };
} {
  return { facingSnapshot: Facing.Right, recovery: { x: 0, ticksRemaining: 0 } };
}

/** The biker rides in from the left edge and through the street. */
export const biker = enemy({
  name: 'biker',
  portrait: { rest: grin, idle: gag, dazed: ouch },
  // A rider wears goggles: kicked dirt does nothing to him.
  attributes: { size: UnitSize.BothPlaces, health: 10, unanswered: [Impact.Dust] },
  poses: {
    RideLeaningForward: {
      frames: ['ride-suspension-dip'],
      hurt: { near: 70, far: 80, floor: 40, ceiling: 110 },
    },
    RideLowOverHandlebars: {
      frames: ['ride-low-suspension-dip'],
      hurt: { near: 70, far: 80, floor: 40, ceiling: 110 },
    },
    CrashArmsRaised: { frames: [{ picture: 'crash-hands-apart', offsetY: 1 }], hurt: UNTOUCHABLE },
    CrashLeaningBack: { frames: ['crash-front-wheel-lift'], hurt: UNTOUCHABLE },
    Hidden: {
      anchor: 96,
      hurt: UNTOUCHABLE,
      picture: null,
    },
  },
  pictureOptions: { common: { anchor: 96 } },
  enters: { left: {} },
  /** Rides through the street; a light blow throws him off, and he is gone at the edge of the screen. */
  hits: {
    /** Struck by the biker as he rides through. */
    ride: hit(Impact.Knockdown, { height: 32, near: 60, far: 116, contactAhead: 40 }),
  },
  unit: ({ poses, hits }) => {
    /** The rider bounces away: the two drawings take turns, the first one crouched. */
    const bounce = [
      step(poses.RideLowOverHandlebars, { shift: 8, unitsPerSecond: 270 }),
      step(poses.RideLeaningForward, { shift: 6, unitsPerSecond: 216 }),
      step(poses.RideLowOverHandlebars, { shift: -3 }),
      step(poses.RideLeaningForward, { shift: 4 }),
      step(poses.RideLowOverHandlebars, { shift: -3 }),
      step(poses.RideLeaningForward, { shift: -1 }),
      step(poses.RideLowOverHandlebars, { shift: 2 }),
      step(poses.RideLeaningForward, { shift: -3 }),
      step(poses.RideLowOverHandlebars, { shift: 3 }),
      step(poses.RideLeaningForward, { shift: 2 }),
      step(poses.RideLowOverHandlebars, { shift: -1 }),
      step(poses.RideLeaningForward, { shift: -5 }),
      step(poses.RideLowOverHandlebars, { shift: -9 }),
    ] as const;

    return (game, state) => {
      const shared = game.shared(riderState);
      const base = enemyUnit(game, state);
      let hasRiddenIn = false;

      const starts: Starts = {
        [SpawnBehavior.Default]: () => actor.beginFixedRecovery(),
      };
      const actor = Object.assign(base, {
        starts,

        answerToImpact: responses(base.answerToImpact, {
          [Impact.Light]: (): ActionSelection => actor.select(() => actor.impact(), 'impact:Light'),
        }),

        /** Called off, he rides on the way he is going. */
        answerToTimeout(): ActionSelection {
          return actor.select(() => actor.whenTimedOut(), 'timeout');
        },

        /** Rides on out of the picture and does not come back. Whoever stands in his way is run over. */
        *whenTimedOut(): UnitSequence {
          actor.stopReaction('interruptible');
          actor.roamFreely();

          // He may be called off before he has ridden in, or when he is out of the picture anyway: then
          // he is gone at once.
          if (hasRiddenIn && actor.sprite() && !actor.isInExitBand()) {
            let hasRunOver = false;

            // A bounce may have left him off the ground.
            yield actor.presentFrame(
              step(poses.RideLeaningForward, { unitsPerSecond: 486, ground: true }),
            );
            yield* actor.rideOutOfThePicture(() => {
              hasRunOver ||= actor.strike(hits.ride);
            });
          }

          yield actor.remove();
        },

        /** He is flung away, slower with every frame. */
        *impact(): UnitSequence {
          actor.setInterruption(Interruption.ByNothing);
          actor.sound(shove, 'the biker is flung away');
          actor.leaveAtScreenEdge(() => actor.finishBikerImpact());
          yield actor.presentFrame(step(poses.CrashArmsRaised, { unitsPerSecond: 432 }));
          yield actor.presentFrame(step(poses.CrashArmsRaised, { unitsPerSecond: 378 }));
          yield actor.presentFrame(step(poses.CrashArmsRaised, { unitsPerSecond: 324 }));
          yield actor.presentFrame(step(poses.CrashArmsRaised, { unitsPerSecond: 270 }));

          for (;;) {
            yield actor.presentFrame(step(poses.CrashLeaningBack, { unitsPerSecond: 216 }));
          }
        },

        *finishBikerImpact(): UnitSequence {
          actor.loseStamina(10);
          actor.sound(explosion, 'the motorcycle crashes');
          yield actor.presentFrame(step(poses.CrashLeaningBack, { milliseconds: 222, stop: true }));
          actor.award(SCORE);
          yield actor.remove();
        },

        *beginFixedRecovery(): UnitSequence {
          actor.snapshotFacing();
          actor.saveFixedAction(() => actor.fallingRecovery());
          actor.beginRecovery();
          actor.sound(motorcycleEngine, 'motorcycle riding off');
          actor.restartRecoveryCountdown();

          do {
            yield actor.presentFrame(step(poses.Hidden, { stop: true }));
          } while (actor.advanceRecovery().finished);

          yield actor.presentFrame(step(poses.RideLeaningForward));
          actor.react('interruptible', {
            when: () => actor.saveWhenFacingChanges(),
            play: () => actor.restartFacingRecovery(),
          });
          yield actor.resume();
        },

        *restartFacingRecovery(): UnitSequence {
          actor.beginRecovery();

          do {
            yield actor.presentFrame(step(poses.Hidden, { stop: true }));
          } while (actor.advanceRecovery().finished);

          actor.sound(motorcycleEngine, 'motorcycle coming back');
          actor.restartRecoveryCountdown();

          do {
            yield actor.presentFrame(step(poses.Hidden, { stop: true }));
          } while (actor.advanceRecovery().finished);

          yield actor.presentFrame(step(poses.RideLeaningForward));
          actor.react('interruptible', {
            when: () => actor.saveWhenFacingChanges(),
            play: () => actor.restartFacingRecovery(),
          });
          yield actor.resume();
        },

        *fallingRecovery(): UnitSequence {
          const impact = hits.ride;

          hasRiddenIn = true;

          // Rides in until the player is hit, then bounces away, waits out of the picture and starts over.
          for (;;) {
            yield actor.presentFrame(step(poses.RideLeaningForward, { unitsPerSecond: 486 }));

            if (!actor.strike(impact)) {
              yield actor.presentFrame(step(poses.RideLowOverHandlebars, { unitsPerSecond: 486 }));

              if (!actor.strike(impact)) {
                continue;
              }
            }

            yield* actor.presentFrames(bounce);
            yield* actor.waitOutOfThePicture();
          }
        },

        /** Rides the way he faces until all of him is out of the picture. */
        *rideOutOfThePicture(onTheWay?: () => void): UnitSequence {
          while (!actor.isInExitBand()) {
            yield actor.presentFrame(step(poses.RideLeaningForward, { unitsPerSecond: 486 }));
            onTheWay?.();
            yield actor.presentFrame(step(poses.RideLowOverHandlebars, { unitsPerSecond: 486 }));
            onTheWay?.();
          }

          // The tail of the motorcycle is still to be seen: it slides out before he stops.
          yield actor.presentFrame(step(poses.RideLeaningForward, { unitsPerSecond: 486 }));
        },

        /** Rides out and lets the player get back on his feet. */
        *waitOutOfThePicture(): UnitSequence {
          yield* actor.rideOutOfThePicture();
          yield actor.presentFrame(
            step(poses.Hidden, { milliseconds: RETURN_WAIT_MS, stop: true }),
          );
        },

        beginRecovery(): void {
          shared.recovery = {
            x: actor.state.x,
            ticksRemaining: simulationSteps(RECOVERY_WAIT_MS),
          };
        },

        restartRecoveryCountdown(): void {
          shared.recovery.ticksRemaining = simulationSteps(RECOVERY_RESTART_WAIT_MS);
        },

        advanceRecovery(): { ticksRemaining: number; finished: boolean } {
          const wait = shared.recovery;

          actor.state.x = wait.x;
          wait.ticksRemaining = Math.max(0, wait.ticksRemaining - 1);

          return { ticksRemaining: wait.ticksRemaining, finished: wait.ticksRemaining === 0 };
        },

        saveFixedAction(create: BehaviorFactory): void {
          actor.script.setAsideBehavior({ create });
        },

        saveWhenFacingChanges(): boolean {
          if (actor.state.facing === shared.facingSnapshot) {
            return false;
          }

          actor.setAsideAction();
          actor.snapshotFacing();

          return true;
        },

        snapshotFacing(): boolean {
          shared.facingSnapshot = actor.state.facing;
          roamFreely(actor.state);

          return true;
        },
      });

      return actor;
    };
  },
});

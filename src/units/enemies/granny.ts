import { speechBubble } from '../props/speech-bubble.js';
import { grannyPurse, lastPurse } from '../projectiles/granny-purse.js';
import { isSize, UnitSize } from '../unit-size.js';
import { hasActed, Interruption } from '../state.js';
import { purseSpin, purseThrow } from '../../sounds/index.js';
import { SpawnBehavior, type Starts } from '../action.js';
import { fourFrameExit } from './walks.js';
import { fighter } from './fighter.js';
import { type DeclaredUnit, enemy } from '../declaration.js';
import { requiredAt } from '../../utils.js';
import { step, type UnitFrame } from '../shared/frames.js';
import type { Pose } from '../shared/pose-sheet.js';
import type { UnitSequence } from '../unit-script.js';
import grin from '../../../assets/graphics/hud/granny-grin.png';
import gag from '../../../assets/graphics/hud/granny-idle.png';
import ouch from '../../../assets/graphics/hud/granny-ouch.png';

/** Laps she patrols, in all. */
const PATROL_LAPS = 6;

/** In percent: of two rolls in a row the first must land and the second must not, and she shows off her purse. */
const SHOW_OFF_PERCENT = 1;

const FAST_SHAKES = 3;

const HOVERS = 12;

const TURNS = 3;

/** The last patrol sets the chance for every granny in the game. */
export function grannyState(): { throwChancePercent: number } {
  return { throwChancePercent: 0 };
}

/**
 * The chance, in percent, that a granny leaves the patrol, turns and throws her purse each time
 * she looks, by the player's bonus counter divided by four (the counter grows as the player hits
 * grannies). The chance is not monotonic: step 0 is never, step 6 is nearly always, and steps 19 to
 * 21 are always. Chances come in half percents because the draw has 200 values (see
 * `Unit.chance`). A step whose chance can never be reached is 0.
 */
/* eslint-disable @typescript-eslint/no-magic-numbers -- one chance per step */
const PURSE_THROW_CHANCE_PERCENT = [
  0, 25, 40, 50, 70, 95, 99.5, 44.5, 0, 54, 0, 54, 51, 1, 62, 53.5, 46.5, 41.5, 28.5, 100, 100, 100,
  0, 54, 46.5,
] as const;

/* eslint-enable @typescript-eslint/no-magic-numbers */

/** Percentage chance of throwing at this level of the player’s bonus. */
export function purseThrowChancePercent(bonusStep: number): number {
  return requiredAt(PURSE_THROW_CHANCE_PERCENT, bonusStep);
}

/** The bonus counter grows to this many counts and no further. */
const MAXIMUM_PROGRESS = 27;

/** Every interaction with a granny adds this many counts. */
const INTERACTION_COUNTS = 3;

/** Throwing a purse spends this many counts. */
const PURSE_COST = 2;

/** The chance of throwing a purse grows one step for this many counts (a shift by two). */
const CHANCE_STEP_SHIFT = 2;

/** The player builds up a bonus across all encounters with grannies. */
export function purseProgress(): { progress: number; lastSeen: number } {
  return { progress: 0, lastSeen: 0 };
}

/** The same pose showing its first drawing alone. */
function firstDrawingOf(pose: Pose): Pose {
  const still = { ...pose };

  delete still.animation;

  return still;
}

export const brute = speechBubble('brute-bubble', { BubbleBrute: 'granny/bubble-brute' });

/** How far right of the player her exclamation appears, in world units. */
const EXCLAMATION_OFFSET = 24;

/** It comes up beside the player, for a moment. */
export const exclamation = speechBubble(
  'exclamation-bubble',
  { BubbleExclamation: 'granny/bubble-exclamation' },
  {
    rise: { milliseconds: 222, shift: 2, stop: true },
    steps: 1,
    place: ({ state, game }) => {
      state.x = game.play.player.x + EXCLAMATION_OFFSET;
    },
    policy: { allowsLinkedFollowup: false },
  },
);

/** The granny: she walks at the player and swings her purse, which she also throws. */
export const granny = enemy({
  name: 'granny',
  portrait: { rest: grin, idle: gag, dazed: ouch },
  lines: {
    jumpedOver: ['wha', 'hmph'],
    defeated: ['rude'],
    hurt: ['rude', 'ow'],
    gloat: ['ha', 'hmph'],
    arrive: ['hmph'],
    banter: ['hmph', 'rude', 'wha'],
  },
  attributes: { bystander: true },
  poses: {
    WalkLongStride: {
      frames: [{ picture: 'walk-heel-lift', offsetX: -1 }],
      hurt: { near: 16, far: 36, floor: 10, ceiling: 64 },
      bearing: 11,
    },
    WalkFeetTogether: {
      frames: [{ picture: 'walk-foot-passing', offsetX: -1 }],
      hurt: { near: 18, far: 36, floor: 10, ceiling: 64 },
      bearing: 12,
    },
    WalkReturnStride: {
      frames: [{ picture: 'walk-heel-lift', offsetX: -1 }],
      anchor: 48,
      hurt: { near: 16, far: 36, floor: 10, ceiling: 64 },
      bearing: 11,
      picture: 'WalkLongStride',
    },
    WalkReturnFeetTogether: {
      frames: [{ picture: 'walk-foot-passing', offsetX: -1 }],
      anchor: 48,
      hurt: { near: 18, far: 36, floor: 10, ceiling: 64 },
      bearing: 12,
      picture: 'WalkFeetTogether',
    },
    RecoilHunched: {
      frames: ['recoil-knee-up'],
      anchor: 40,
      hurt: { near: 14, far: 38, floor: 10, ceiling: 64 },
      bearing: 8,
    },
    // She is small: held over his head like the others, she would vanish behind it.
    LiftedOverhead: {
      frames: ['recoil-knee-up'],
      anchor: 40,
      hurt: { near: 14, far: 38, floor: 10, ceiling: 64 },
      bearing: 8,
      bottomInset: 18,
      picture: 'RecoilHunched',
    },
    KnockdownFaceDown: {
      frames: ['knockdown-settle'],
      hurt: { near: 26, far: 40, floor: 10, ceiling: 40 },
    },
    // Still hit where she lay: only the drawing has started to rise.
    GettingUp: { hurt: { near: 26, far: 40, floor: 10, ceiling: 40 }, bearing: 2 },
    KnockbackSeated: {
      frames: ['knockback-legs-forward'],
      hurt: { near: 26, far: 40, floor: 10, ceiling: 50 },
    },
    PurseSwingForward: {
      frames: ['purse-swing-release'],
      hurt: { near: 14, far: 38, floor: 10, ceiling: 64 },
      bearing: 8,
    },
    SlamHeadOnly: {
      frames: ['slam-head-lowered'],
      hurt: { near: 0, far: 0, floor: 0, ceiling: 0 },
      bearing: 14,
    },
    PurseSwingBack: {
      frames: ['purse-swing-high'],
      hurt: { near: 14, far: 38, floor: 10, ceiling: 64 },
    },
    // The same without the purse, for while it flies.
    WalkLongStrideEmptyHanded: {
      frames: [{ picture: 'walk-heel-lift-empty-handed', offsetX: -1 }],
      hurt: { near: 16, far: 36, floor: 10, ceiling: 64 },
      bearing: 11,
    },
    WalkFeetTogetherEmptyHanded: {
      frames: [{ picture: 'walk-foot-passing-empty-handed', offsetX: -1 }],
      hurt: { near: 18, far: 36, floor: 10, ceiling: 64 },
      bearing: 12,
    },
    RecoilHunchedEmptyHanded: {
      frames: ['recoil-knee-up-empty-handed'],
      anchor: 40,
      hurt: { near: 14, far: 38, floor: 10, ceiling: 64 },
      bearing: 8,
    },
    LiftedOverheadEmptyHanded: {
      frames: ['recoil-knee-up-empty-handed'],
      anchor: 40,
      hurt: { near: 14, far: 38, floor: 10, ceiling: 64 },
      bearing: 8,
      bottomInset: 18,
      picture: 'RecoilHunchedEmptyHanded',
    },
    GettingUpEmptyHanded: { hurt: { near: 26, far: 40, floor: 10, ceiling: 40 }, bearing: 2 },
    PurseSwingForwardEmptyHanded: {
      frames: ['purse-swing-release-empty-handed'],
      hurt: { near: 14, far: 38, floor: 10, ceiling: 64 },
      bearing: 7,
    },
    PurseSwingBackEmptyHanded: {
      frames: ['purse-swing-high-empty-handed'],
      hurt: { near: 14, far: 38, floor: 10, ceiling: 64 },
      bearing: 8,
    },
    Hidden: {
      anchor: 48,
      hurt: { near: 34, far: 48, floor: 0, ceiling: 0 },
      picture: null,
    },
  },
  reactions: {
    stance: 'WalkLongStride',
    walkSecond: 'WalkFeetTogether',
    walkThird: 'WalkReturnStride',
    walkFourth: 'WalkReturnFeetTogether',
    recoil: 'RecoilHunched',
    grounded: 'KnockdownFaceDown',
    gettingUp: 'GettingUp',
    reel: 'KnockbackSeated',
    head: 'SlamHeadOnly',
  },
  pictureOptions: { common: { anchor: 48 } },
  // Two entries that differ in side, health (4 and 3) and timeout (15 and 20).
  enters: {
    right: { health: 4, timeoutMilliseconds: 13333 },
    left: { health: 3, timeoutMilliseconds: 17778 },
  },
  companions: [grannyPurse, brute, exclamation],
  /** Patrols with her purse. The more the player has hit grannies, the likelier she turns and throws it. */
  unit: ({ poses }) => {
    /** How she looks without her purse. */
    const EMPTY_HANDED: ReadonlyMap<Pose | undefined, Pose> = new Map([
      [poses.WalkLongStride, poses.WalkLongStrideEmptyHanded],
      [poses.WalkFeetTogether, poses.WalkFeetTogetherEmptyHanded],
      [poses.WalkReturnStride, poses.WalkLongStrideEmptyHanded],
      [poses.WalkReturnFeetTogether, poses.WalkFeetTogetherEmptyHanded],
      [poses.RecoilHunched, poses.RecoilHunchedEmptyHanded],
      [poses.LiftedOverhead, poses.LiftedOverheadEmptyHanded],
      [poses.GettingUp, poses.GettingUpEmptyHanded],
      [poses.PurseSwingForward, poses.PurseSwingForwardEmptyHanded],
      [poses.PurseSwingBack, poses.PurseSwingBackEmptyHanded],
    ]);

    /**
     * A swing held for a single turn shows its end alone. Its second drawing would halve the time
     * each is seen, and the purse would flash where it should whirl.
     */
    const QUICK: ReadonlyMap<Pose | undefined, Pose> = new Map(
      [
        poses.PurseSwingBack,
        poses.PurseSwingForward,
        poses.PurseSwingBackEmptyHanded,
        poses.PurseSwingForwardEmptyHanded,
      ].map((pose) => [pose, firstDrawingOf(pose)]),
    );

    /** She shakes the purse, holding each of its two poses for the given milliseconds. */
    function shake({ milliseconds }: { readonly milliseconds: number }): readonly UnitFrame[] {
      return [
        step(poses.PurseSwingBack, { milliseconds }),
        step(poses.PurseSwingForward, { milliseconds }),
      ];
    }

    /** The purse lifts her off the ground, faster and faster sideways. */
    const LIFT = [
      step(poses.PurseSwingBack, { shift: 5 }),
      step(poses.PurseSwingForward, { shift: 5 }),
      step(poses.PurseSwingBack, { shift: 5 }),
      step(poses.PurseSwingForward, { shift: 5 }),
      step(poses.PurseSwingBack, { shift: 5, unitsPerSecond: 27 }),
      step(poses.PurseSwingForward, { shift: 5, unitsPerSecond: 54 }),
      step(poses.PurseSwingBack, { shift: 5, unitsPerSecond: 108 }),
    ] as const;

    /** She comes down again, slower and slower sideways. */
    const DESCENT = [
      step(poses.PurseSwingForward, { shift: -5, unitsPerSecond: 54 }),
      step(poses.PurseSwingBack, { shift: -5, unitsPerSecond: 27 }),
      step(poses.PurseSwingForward, { shift: -5, stop: true }),
      step(poses.PurseSwingBack, { shift: -5 }),
      step(poses.PurseSwingForward, { shift: -5 }),
      step(poses.PurseSwingBack, { shift: -5 }),
      step(poses.PurseSwingForward, { shift: -5 }),
    ] as const;

    return fighter((base) => {
      const shared = base.game.shared(grannyState);
      const purse = base.game.forPlayer(purseProgress);
      const thrownLast = base.game.shared(lastPurse);
      const starts: Starts = {
        [SpawnBehavior.Default]: () => actor.patrol(),
      };
      const actor = Object.assign(base, {
        /** Every blow she takes brings her purse nearer. */
        whenStruck(): void {
          purse.progress = Math.min(purse.progress + INTERACTION_COUNTS, MAXIMUM_PROGRESS);
        },
        starts,

        drawnPose(shown: Pose | undefined): Pose | undefined {
          const lifted =
            shown === poses.RecoilHunched && isSize(actor.state.standing, UnitSize.Tall);
          const drawn = lifted ? poses.LiftedOverhead : shown;
          const carried = actor.isPurseInFlight() ? (EMPTY_HANDED.get(drawn) ?? drawn) : drawn;
          const { justStarted, framesLeft } = actor.state.shownFrame;

          // Only a hold of several turns is still at its start with more than one turn to go.
          return justStarted && framesLeft <= 1 ? (QUICK.get(carried) ?? carried) : carried;
        },

        /** Whether the purse she threw is still to be seen (its first picture is the one in her hand). */
        isPurseInFlight(): boolean {
          const { purse: thrown, thrower } = thrownLast;

          return (
            thrower === actor.state &&
            thrown !== undefined &&
            !thrown.removed &&
            hasActed(thrown.state)
          );
        },

        *whenTimedOut(): UnitSequence {
          yield* fourFrameExit(actor);
        },

        *patrol(): UnitSequence {
          actor.face('partner');
          yield* actor.walk();
          yield* actor.walk();
          actor.face('partner-bearing');
          actor.setPurseChanceForAllGrannies();

          do {
            yield* actor.rewardCheck();

            if (actor.chance(shared.throwChancePercent)) {
              if (!actor.isBeyondEntryLimit()) {
                yield* actor.turn();
                yield* actor.projectileAttack();
              }

              yield actor.refresh();

              return;
            }

            yield* actor.walk();
          } while (actor.carriedCountLeft(PATROL_LAPS));

          yield actor.refresh();
        },

        *walk(): UnitSequence {
          yield actor.presentFrame(
            step(poses.WalkLongStride, { milliseconds: 111, unitsPerSecond: 54 }),
          );
          yield actor.presentFrame(step(poses.WalkFeetTogether, { milliseconds: 111 }));
        },

        /** A bubble says that the player has earned more of her purse; otherwise she may show it off. */
        *rewardCheck(): UnitSequence {
          if (actor.recordBonusProgress()) {
            actor.say(brute);

            return;
          }

          if (!actor.chance(SHOW_OFF_PERCENT) || actor.chance(SHOW_OFF_PERCENT)) {
            return;
          }

          yield* actor.showOff();
        },

        say(bubble: DeclaredUnit): void {
          actor.launch({
            kind: bubble.name,
            behavior: SpawnBehavior.Default,
            xOffset: 0,
            yOffset: -1,
            inheritFacing: false,
          });
        },

        /** She shakes the purse, faster and faster, and may rise from the ground, until she walks on. */
        *showOff(): UnitSequence {
          actor.face('partner');
          yield* actor.jingle([
            step(poses.PurseSwingBack, { milliseconds: 222, stop: true }),
            step(poses.PurseSwingForward, { milliseconds: 222 }),
          ]);

          if (!actor.isBeyondEntryLimit()) {
            actor.say(exclamation);
          }

          yield* actor.spin({ milliseconds: 167 });
          yield* actor.spin({ milliseconds: 111 });

          do {
            yield* actor.spin({ milliseconds: 56 });
          } while (actor.carriedCountLeft(FAST_SHAKES));

          actor.setInterruption(Interruption.ByNothing);

          if (actor.changeSize({ size: UnitSize.Tall })) {
            yield* actor.liftOff();
          }

          actor.setInterruption(Interruption.ByAnything);
          yield actor.presentFrame(step(poses.WalkLongStride, { milliseconds: 222 }));
          yield* actor.spin({ milliseconds: 111 });
          yield* actor.spin({ milliseconds: 167 });
          yield* actor.spin({ milliseconds: 222 });
        },

        /** One turn of the purse, back and forward. */
        *spin(pace: { readonly milliseconds: number }): UnitSequence {
          yield* actor.jingle(shake(pace));
        },

        /** Plays frames of the purse, with a jingle each time it swings back. */
        *jingle(frames: readonly UnitFrame[]): UnitSequence {
          for (const frame of frames) {
            if (frame.pose === poses.PurseSwingBack) {
              actor.sound(purseSpin, 'the granny turns');
            }

            yield actor.presentFrame(frame);
          }
        },

        *liftOff(): UnitSequence {
          yield* actor.jingle(LIFT);

          do {
            yield* actor.jingle([step(poses.PurseSwingForward), step(poses.PurseSwingBack)]);
          } while (actor.carriedCountLeft(HOVERS));

          yield* actor.jingle(DESCENT);

          actor.changeSize('previous');
        },

        *turn(): UnitSequence {
          yield actor.presentFrame(step(poses.PurseSwingBack, { stop: true }));
          yield actor.presentFrame(step(poses.PurseSwingForward, { milliseconds: 111 }));

          do {
            actor.face('partner');
            yield* actor.spin({ milliseconds: 111 });
          } while (actor.carriedCountLeft(TURNS));
        },

        *projectileAttack(): UnitSequence {
          yield actor.presentFrame(step(poses.PurseSwingBack));

          const thrown = actor.launch({
            kind: grannyPurse.name,
            behavior: SpawnBehavior.Default,
            xOffset: 10,
            yOffset: 45,
            inheritFacing: true,
          });

          if (thrown) {
            thrownLast.thrower = actor.state;
            actor.sound(purseThrow, 'the granny throws her purse');
            actor.spendBonusProgress();
          }

          yield actor.presentFrame(step(poses.PurseSwingBack));
        },

        /**
         * The chance of throwing the purse grows with the bonus counter, one step per four counts. It is
         * one chance for all grannies: the one to start her patrol last sets it, and
         * every granny rolls against it (tests/granny-shared-chance.test.mjs).
         */
        setPurseChanceForAllGrannies(): void {
          shared.throwChancePercent = purseThrowChancePercent(purse.progress >>> CHANCE_STEP_SHIFT);
        },

        /**
         * The bonus counter is capped at the maximum bonus (27) where it grows and floored at 0 where it
         * is spent. Remembers it and says whether it grew since the last look.
         */
        recordBonusProgress(): boolean {
          const previous = purse.lastSeen;

          purse.lastSeen = purse.progress;

          return previous < purse.progress;
        },

        /** Throwing the purse spends two counts of the bonus counter, down to zero. */
        spendBonusProgress(): void {
          purse.progress = Math.max(0, purse.progress - PURSE_COST);
        },
      });

      return actor;
    });
  },
});

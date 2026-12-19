import { grannyPurse } from '../projectiles/granny-purse.js';
import { UnitKind } from '../kinds.js';
import { UnitSize } from '../unit-size.js';
import { Interruption } from '../state.js';
import { grannyProjectile, grannyTurn } from '../../sounds/index.js';
import { SoundPriority } from '../sound-priority.js';
import { SpawnBehavior, type Starts } from '../action.js';
import { fourFrameExit } from './walks.js';
import { fighter } from './fighter.js';
import { enemy } from '../declaration.js';
import { requiredAt } from '../../utils.js';
import { step, type UnitFrame } from '../shared/frames.js';
import { poseSheet } from '../shared/pose-sheet.js';
import type { UnitSequence } from '../unit-script.js';

const sheet = poseSheet(
  'granny',
  {
    WalkWide: { hurt: { near: 16, far: 36, floor: 10, ceiling: 64 }, bearing: 8 },
    WalkUpright: { hurt: { near: 18, far: 36, floor: 10, ceiling: 64 }, bearing: 12 },
    StepForward: {
      anchor: 48,
      hurt: { near: 16, far: 36, floor: 10, ceiling: 64 },
      bearing: 8,
      picture: 'WalkWide',
    },
    FeetTogether: {
      anchor: 48,
      hurt: { near: 18, far: 36, floor: 10, ceiling: 64 },
      bearing: 12,
      picture: 'WalkUpright',
    },
    LeanForward: { anchor: 40, hurt: { near: 14, far: 38, floor: 10, ceiling: 64 }, bearing: 8 },
    Grounded: { hurt: { near: 26, far: 40, floor: 10, ceiling: 40 } },
    Seated: { hurt: { near: 26, far: 40, floor: 10, ceiling: 50 } },
    PurseRaised: { hurt: { near: 34, far: 48, floor: 10, ceiling: 64 }, bearing: 8 },
    Head: { hurt: { near: 0, far: 0, floor: 0, ceiling: 0 }, bearing: 14 },
    PurseDrawn: { hurt: { near: 34, far: 48, floor: 10, ceiling: 64 } },
    Hidden: {
      anchor: 48,
      hurt: { near: 34, far: 48, floor: 0, ceiling: 0 },
      picture: null,
    },
  },
  {
    stance: 'WalkWide',
    walkSecond: 'WalkUpright',
    walkThird: 'StepForward',
    walkFourth: 'FeetTogether',
    recoil: 'LeanForward',
    grounded: 'Grounded',
    reel: 'Seated',
    head: 'Head',
    flinch: 'PurseDrawn',
  },
  { common: { anchor: 48 } },
);

const { poses } = sheet;

/** Laps she patrols, in all. */
const PATROL_LAPS = 6;
/** In percent: of two rolls in a row the first must land and the second must not, and she shows off her purse. */
const SHOW_OFF_PERCENT = 1;
const FAST_SHAKES = 3;
const HOVERS = 12;
const TURNS = 3;

/** She shakes the purse, holding each of its two poses for the given milliseconds. */
function shake({ milliseconds }: { readonly milliseconds: number }): readonly UnitFrame[] {
  return [step(poses.PurseDrawn, { milliseconds }), step(poses.PurseRaised, { milliseconds })];
}

/** The purse lifts her off the ground, faster and faster sideways. */
const LIFT = [
  step(poses.PurseDrawn, { shift: 5 }),
  step(poses.PurseRaised, { shift: 5 }),
  step(poses.PurseDrawn, { shift: 5 }),
  step(poses.PurseRaised, { shift: 5 }),
  step(poses.PurseDrawn, { shift: 5, speed: 1.5 }),
  step(poses.PurseRaised, { shift: 5, speed: 3 }),
  step(poses.PurseDrawn, { shift: 5, speed: 6 }),
] as const;

/** She comes down again, slower and slower sideways. */
const DESCENT = [
  step(poses.PurseRaised, { shift: -5, speed: 3 }),
  step(poses.PurseDrawn, { shift: -5, speed: 1.5 }),
  step(poses.PurseRaised, { shift: -5, stop: true }),
  step(poses.PurseDrawn, { shift: -5 }),
  step(poses.PurseRaised, { shift: -5 }),
  step(poses.PurseDrawn, { shift: -5 }),
  step(poses.PurseRaised, { shift: -5 }),
] as const;

/** Patrols with her purse. The more the player has hit grannies, the likelier she turns and throws it. */
const grannyUnit = fighter((base) => {
  const starts: Starts = {
    [SpawnBehavior.Default]: () => actor.patrol(),
  };
  const actor = Object.assign(base, {
    /** Every blow she takes brings her purse nearer. */
    whenStruck(): void {
      actor.game.purse.grow();
    },
    starts,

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

        if (actor.chance(actor.game.shared.throwChancePercent)) {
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
      yield actor.presentFrame(step(poses.WalkWide, { milliseconds: 111, speed: 3 }));
      yield actor.presentFrame(step(poses.WalkUpright, { milliseconds: 111 }));
    },

    /** A bubble says that the player has earned more of her purse; otherwise she may show it off. */
    *rewardCheck(): UnitSequence {
      if (actor.recordBonusProgress()) {
        actor.say(SpawnBehavior.Default);

        return;
      }

      if (!actor.chance(SHOW_OFF_PERCENT) || actor.chance(SHOW_OFF_PERCENT)) {
        return;
      }

      yield* actor.showOff();
    },

    say(bubble: SpawnBehavior): void {
      actor.launch({
        kind: UnitKind.SpeechBubble,
        behavior: bubble,
        xOffset: 0,
        yOffset: -1,
        inheritFacing: false,
      });
    },

    /** She shakes the purse, faster and faster, and may rise from the ground, until she walks on. */
    *showOff(): UnitSequence {
      actor.face('partner');
      yield actor.presentFrame(step(poses.PurseDrawn, { milliseconds: 222, stop: true }));
      yield actor.presentFrame(step(poses.PurseRaised, { milliseconds: 222 }));

      if (!actor.isBeyondEntryLimit()) {
        actor.say(SpawnBehavior.ExclamationBubble);
      }

      yield* actor.presentFrames(shake({ milliseconds: 167 }));
      yield* actor.presentFrames(shake({ milliseconds: 111 }));

      do {
        yield* actor.presentFrames(shake({ milliseconds: 56 }));
      } while (actor.carriedCountLeft(FAST_SHAKES));

      actor.setInterruption(Interruption.ByNothing);

      if (actor.changeSize({ size: UnitSize.Tall })) {
        yield* actor.liftOff();
      }

      actor.setInterruption(Interruption.ByAnything);
      yield actor.presentFrame(step(poses.WalkWide, { milliseconds: 222 }));
      yield* actor.presentFrames(shake({ milliseconds: 111 }));
      yield* actor.presentFrames(shake({ milliseconds: 167 }));
      yield* actor.presentFrames(shake({ milliseconds: 222 }));
    },

    *liftOff(): UnitSequence {
      yield* actor.presentFrames(LIFT);

      do {
        yield actor.presentFrame(step(poses.PurseRaised));
        yield actor.presentFrame(step(poses.PurseDrawn));
      } while (actor.carriedCountLeft(HOVERS));

      yield* actor.presentFrames(DESCENT);

      actor.changeSize('previous');
    },

    *turn(): UnitSequence {
      yield actor.presentFrame(step(poses.PurseDrawn, { stop: true }));
      yield actor.presentFrame(step(poses.PurseRaised, { milliseconds: 111 }));

      do {
        actor.sound(grannyTurn, SoundPriority.footfall, 'the granny turns');
        actor.face('partner');
        yield* actor.presentFrames(shake({ milliseconds: 111 }));
      } while (actor.carriedCountLeft(TURNS));
    },

    *projectileAttack(): UnitSequence {
      yield actor.presentFrame(step(poses.PurseDrawn));

      const thrown = actor.launch({
        kind: UnitKind.GrannyPurse,
        behavior: SpawnBehavior.Default,
        xOffset: 10,
        yOffset: 45,
        inheritFacing: true,
      });

      if (thrown) {
        actor.sound(grannyProjectile, SoundPriority.award, 'the granny throws her purse');
        actor.spendBonusProgress();
      }

      yield actor.presentFrame(step(poses.PurseDrawn));
    },

    /**
     * The chance of throwing the purse grows with the bonus counter, one step per four counts. It is
     * one chance for all grannies: the one to start her patrol last sets it, and
     * every granny rolls against it (tests/granny-shared-chance.test.mjs).
     */
    setPurseChanceForAllGrannies(): void {
      actor.game.shared.throwChancePercent = purseThrowChancePercent(actor.game.purse.chanceSteps);
    },

    /**
     * The bonus counter is capped at the maximum bonus (27) where it grows and floored at 0 where it
     * is spent. Remembers it and says whether it grew since the last look.
     */
    recordBonusProgress(): boolean {
      return actor.game.purse.noteGrowth();
    },

    /** Throwing the purse spends two counts of the bonus counter, down to zero. */
    spendBonusProgress(): void {
      actor.game.purse.spend();
    },
  });

  return actor;
});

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

/** One player's progress towards a granny's purse. */
interface PurseCount {
  /** How much the player has interacted with grannies, less what thrown purses spent. */
  progress: number;
  /** What the progress was when the granny last looked, to tell whether it has grown since. */
  lastSeen: number;
}

/** The player whose purse counters are used: the first or the second. */
type PurseOwner = 'first' | 'second';

/**
 * How close each player is to a granny throwing a purse. The two counters belong to
 * the player, so each player has their own and they change hands with the turn; they are
 * the grannies' state, so they live here. Whoever's turn it is, is the player the units see.
 */
export interface PurseBonus {
  of(player: PurseOwner | undefined): PurseCount;
  readonly current: PurseCount;
  reset(): void;
  grow(): void;
  spend(): void;
  readonly chanceSteps: number;
  noteGrowth(): boolean;
}

/** Start an independent pair of purse counters for the current session. */
export function purseBonus(turn: () => PurseOwner | undefined): PurseBonus {
  if (typeof turn !== 'function') {
    throw new TypeError('turn must be a function');
  }

  const counts: [PurseCount, PurseCount] = [
    { progress: 0, lastSeen: 0 },
    { progress: 0, lastSeen: 0 },
  ];
  const bonus: PurseBonus = {
    /** The counts of one player; before a game starts (the demo) they are the first player's. */
    of(player: PurseOwner | undefined): PurseCount {
      return counts[player === 'second' ? 1 : 0];
    },

    /** The counts of the player whose turn it is. */
    get current(): PurseCount {
      return bonus.of(turn());
    },

    /** A new session starts every player from nothing. */
    reset(): void {
      for (const count of counts) {
        count.progress = 0;
        count.lastSeen = 0;
      }
    },

    /** An interaction with a granny: the counter grows, capped at the maximum. */
    grow(): void {
      const count = bonus.current;

      count.progress = Math.min(count.progress + INTERACTION_COUNTS, MAXIMUM_PROGRESS);
    },

    /** Throwing the purse spends counts, down to zero. */
    spend(): void {
      const count = bonus.current;

      count.progress = Math.max(0, count.progress - PURSE_COST);
    },

    /** The chance of throwing the purse grows with the counter, one step per four counts. */
    get chanceSteps(): number {
      return bonus.current.progress >>> CHANCE_STEP_SHIFT;
    },

    /** Remembers the progress and says whether it grew since the last look. */
    noteGrowth(): boolean {
      const count = bonus.current;
      const previous = count.lastSeen;

      count.lastSeen = count.progress;

      return previous < count.progress;
    },
  };

  return bonus;
}

/** The granny: she walks at the player and swings her purse, which she also throws. */
export const granny = enemy({
  name: UnitKind.Granny,
  poses: sheet,
  // Two entries that differ in side, health (4 and 3) and timeout (15 and 20).
  enters: {
    right: { health: 4, timeoutMilliseconds: 13333 },
    left: { health: 3, timeoutMilliseconds: 17778 },
  },
  companions: [grannyPurse],
  unit: () => grannyUnit,
});

import { UnitKind } from '../kinds.js';
import { Interruption } from '../state.js';
import { type ActionSelection, SpawnBehavior, type Starts } from '../action.js';
import { UnitSignal } from '../signal.js';
import { Impact } from '../impact.js';
import { fighter } from './fighter.js';
import { enemy } from '../declaration.js';
import { hit } from '../hit.js';
import { Band, body, Span } from '../shared/bodies.js';
import { step } from '../shared/frames.js';
import { poseSheet } from '../shared/pose-sheet.js';
import type { UnitSequence } from '../unit-script.js';

const sheet = poseSheet(
  'fatty',
  {
    WalkWide: { bearing: 2 },
    WalkUpright: { bearing: 6 },
    WalkForward: { bearing: 2 },
    WalkBent: { bearing: 6 },
    StrikeReady: {},
    Grounded: { hurt: body(Span.broad, Band.low) },
    BellyStrike: {},
  },
  {
    stance: 'WalkWide',
    walkSecond: 'WalkUpright',
    walkThird: 'WalkForward',
    recoil: 'StrikeReady',
    grounded: 'Grounded',
    reel: 'BellyStrike',
  },
  { common: { anchor: 48, hurt: body(Span.broad, Band.standing) } },
);
const { poses } = sheet;

const BUMPS = 3;

/** Walks at the player, charges and bumps with the belly, then backs away. Nobody can lift a fatty. */
const hits = {
  /** Struck by his belly bump. */
  belly: hit(Impact.Linked, { height: 40, near: 24, far: 50 }),
};
const fattyUnit = fighter((base) => {
  const starts: Starts = {
    [SpawnBehavior.Default]: () => actor.approach(),
  };
  const originalAnswerToSignal = base.answerToSignal;
  const actor = Object.assign(base, {
    starts,

    answerToSignal(signal: UnitSignal): ActionSelection | undefined {
      switch (signal) {
        case UnitSignal.ThrowRelease:
          return actor.select(() => actor.retreat(), 'signal:ThrowRelease');
        default:
          return originalAnswerToSignal(signal);
      }
    },

    *approach(): UnitSequence {
      actor.face('partner');
      actor.react('interruptible', () => actor.isPlayerWithinStageReach(), {
        create: () => actor.bump(),
      });

      for (;;) {
        yield* actor.walk();
      }
    },

    *walk(): UnitSequence {
      yield actor.presentFrame(
        step(poses.WalkWide, { milliseconds: 111, ground: true, speed: 4.5 }),
      );
      yield actor.presentFrame(step(poses.WalkUpright, { milliseconds: 111 }));
      yield actor.presentFrame(step(poses.WalkForward, { milliseconds: 111 }));
      yield actor.presentFrame(step(poses.WalkBent, { milliseconds: 111 }));
    },

    *bump(): UnitSequence {
      yield actor.presentFrame(step(poses.StrikeReady, { milliseconds: 222, speed: 6 }));
      actor.setInterruption(Interruption.ByHitsOnly);

      const bumps = actor.countedPasses(BUMPS);

      do {
        yield actor.presentFrame(step(poses.BellyStrike));
        actor.strike(hits.belly);
      } while (bumps.another());

      actor.setInterruption(Interruption.ByAnything);
      actor.face('partner');
      actor.face('reverse');
      yield* actor.walk();
      yield* actor.walk();
      yield actor.refresh();
    },

    *retreat(): UnitSequence {
      actor.setInterruption(Interruption.ByHitsOnly);
      actor.face('partner');
      actor.face('reverse');
      yield* actor.walk();
      actor.setInterruption(Interruption.ByAnything);
      yield actor.refresh();
    },
  });

  return actor;
});

/** The fatty walks in from the right edge and bumps with its belly. */
export const fatty = enemy({
  name: UnitKind.Fatty,
  attributes: { health: 5, tooHeavyToLift: true },
  poses: sheet,
  enters: { right: {} },
  hits,
  unit: () => fattyUnit,
});

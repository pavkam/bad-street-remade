import { UnitKind } from '../kinds.js';
import { Interruption } from '../state.js';
import { type ActionSelection, SpawnBehavior, type Starts } from '../action.js';
import { UnitSignal } from '../signal.js';
import { Impact } from '../impact.js';
import { Fighter } from './fighter.js';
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
class Fatty extends Fighter {
  static readonly hits = {
    /** Struck by his belly bump. */
    belly: hit(Impact.Linked, { height: 40, near: 24, far: 50 }),
  };

  protected override readonly starts: Starts = {
    [SpawnBehavior.Default]: () => this.approach(),
  };

  override answerToSignal(signal: UnitSignal): ActionSelection | undefined {
    switch (signal) {
      case UnitSignal.ThrowRelease:
        return this.select(this.retreat.bind(this), 'signal:ThrowRelease');
      default:
        return super.answerToSignal(signal);
    }
  }

  protected *approach(): UnitSequence {
    this.face('partner');
    this.react('interruptible', () => this.isPlayerWithinStageReach(), {
      create: () => this.bump(),
    });

    for (;;) {
      yield* this.walk();
    }
  }

  protected *walk(): UnitSequence {
    yield this.presentFrame(step(poses.WalkWide, { milliseconds: 111, ground: true, speed: 4.5 }));
    yield this.presentFrame(step(poses.WalkUpright, { milliseconds: 111 }));
    yield this.presentFrame(step(poses.WalkForward, { milliseconds: 111 }));
    yield this.presentFrame(step(poses.WalkBent, { milliseconds: 111 }));
  }

  protected *bump(): UnitSequence {
    yield this.presentFrame(step(poses.StrikeReady, { milliseconds: 222, speed: 6 }));
    this.setInterruption(Interruption.ByHitsOnly);

    const bumps = this.countedPasses(BUMPS);

    do {
      yield this.presentFrame(step(poses.BellyStrike));
      this.strike(Fatty.hits.belly);
    } while (bumps.another());

    this.setInterruption(Interruption.ByAnything);
    this.face('partner');
    this.face('reverse');
    yield* this.walk();
    yield* this.walk();
    yield this.refresh();
  }

  protected *retreat(): UnitSequence {
    this.setInterruption(Interruption.ByHitsOnly);
    this.face('partner');
    this.face('reverse');
    yield* this.walk();
    this.setInterruption(Interruption.ByAnything);
    yield this.refresh();
  }
}

/** The fatty walks in from the right edge and bumps with its belly. */
export const fatty = enemy({
  name: UnitKind.Fatty,
  attributes: { health: 5, tooHeavyToLift: true },
  poses: sheet,
  enters: { right: {} },
  unit: () => Fatty,
});

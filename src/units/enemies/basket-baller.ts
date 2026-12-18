import { simulationSteps } from '../../timing.js';
import { basketball } from '../projectiles/basketball.js';
import { UnitKind } from '../kinds.js';
import { UnitSize } from '../unit-size.js';
import { Interruption } from '../state.js';
import { type ActionSelection, SpawnBehavior, type Starts } from '../action.js';
import { UnitSignal } from '../signal.js';
import { Impact } from '../impact.js';
import { fourFrameExit } from './walks.js';
import { Fighter } from './fighter.js';
import { enemy } from '../declaration.js';
import { step } from '../shared/frames.js';
import { poseSheet } from '../shared/pose-sheet.js';
import type { UnitSequence } from '../unit-script.js';

const sheet = poseSheet(
  'basket-baller',
  {
    DribbleAtHip: { hurt: { near: 12, far: 22, floor: 20, ceiling: 124 }, bearing: 2 },
    DribbleRaised: { hurt: { near: 8, far: 20, floor: 20, ceiling: 124 } },
    DribbleMid: { hurt: { near: 8, far: 24, floor: 20, ceiling: 124 } },
    DribbleLow: { hurt: { near: 10, far: 22, floor: 20, ceiling: 124 } },
    Upright: { anchor: 48, hurt: { near: 12, far: 30, floor: 20, ceiling: 124 } },
    Grounded: { hurt: { near: 6, far: 46, floor: 6, ceiling: 22 } },
    SideOn: {
      anchor: 40,
      hurt: { near: 12, far: 30, floor: 20, ceiling: 124 },
      picture: 'Upright',
    },
    BallRaised: { hurt: { near: 18, far: 38, floor: 20, ceiling: 124 } },
    Head: { hurt: { near: 8, far: 20, floor: 20, ceiling: 60 }, bearing: 4 },
    RaisedKnee: { hurt: { near: 6, far: 22, floor: 20, ceiling: 110 } },
  },
  {
    stance: 'DribbleAtHip',
    walkSecond: 'DribbleRaised',
    walkThird: 'DribbleMid',
    walkFourth: 'DribbleLow',
    recoil: 'Upright',
    grounded: 'Grounded',
    reel: 'SideOn',
    head: 'Head',
    flinch: 'RaisedKnee',
  },
  { common: { anchor: 40 } },
);

const { poses } = sheet;

/** How often, in percent, he throws at once; otherwise he dribbles two more strides before the throw. */
const THROW_AT_ONCE_PERCENT = 90;
/** Milliseconds he stands with the arm out after the throw. */
const THROW_MS = 389;

/** Dribbles up to the player, throws the ball and turns away. */
class BasketBaller extends Fighter {
  protected override readonly starts: Starts = {
    [SpawnBehavior.Default]: () => this.patrol(),
  };

  override answerToSignal(signal: UnitSignal): ActionSelection | undefined {
    switch (signal) {
      case UnitSignal.ThrowRelease:
        return this.select(this.retreat.bind(this), 'signal:ThrowRelease');
      default:
        return super.answerToSignal(signal);
    }
  }

  protected override *whenTimedOut(): UnitSequence {
    yield* fourFrameExit(this);
  }

  protected *patrol(): UnitSequence {
    for (;;) {
      if (this.isBeyondEntryLimit()) {
        do {
          this.face('partner');
          yield* this.walk();
        } while (this.isBeyondEntryLimit());

        if (!this.chance(THROW_AT_ONCE_PERCENT)) {
          this.face('partner');
          yield* this.walk();
          yield* this.walk();
        }
      }

      if (this.isBeyondEntryLimit()) {
        continue;
      }

      this.face('partner');
      yield this.presentFrame(step(poses.DribbleAtHip, { milliseconds: 111, stop: true }));
      yield this.presentFrame(step(poses.BallRaised, { milliseconds: 167 }));

      if (this.launchBall()) {
        const throwFrames = this.countedPasses(simulationSteps(THROW_MS));

        do {
          yield this.presentFrame(step(poses.RaisedKnee));
        } while (throwFrames.another());
      }

      this.face('reverse');
      yield* this.walk();
      yield this.refresh();

      return;
    }
  }

  private launchBall(): boolean {
    return this.launch({
      kind: UnitKind.Basketball,
      behavior: SpawnBehavior.Default,
      xOffset: 48,
      yOffset: 41,
      inheritFacing: true,
    });
  }

  protected *walk(): UnitSequence {
    yield this.presentFrame(
      step(poses.DribbleAtHip, { milliseconds: 111, ground: true, speed: 3 }),
    );
    yield this.presentFrame(step(poses.DribbleRaised, { milliseconds: 111 }));
    yield this.presentFrame(step(poses.DribbleMid, { milliseconds: 111 }));
    yield this.presentFrame(step(poses.DribbleLow, { milliseconds: 111 }));
  }

  protected *retreat(): UnitSequence {
    this.setInterruption(Interruption.ByHitsOnly);
    this.face('partner');
    this.face('reverse');
    yield* this.walk();
    yield* this.walk();
    yield this.refresh();
  }
}

/** The basket baller comes in from the right edge, dribbling. */
export const basketBaller = enemy({
  name: UnitKind.BasketBaller,
  // A linked strike does not hold him.
  attributes: { size: UnitSize.Tall, health: 6, unanswered: [Impact.Linked] },
  poses: sheet,
  enters: { right: {} },
  companions: [basketball],
  unit: () => BasketBaller,
});

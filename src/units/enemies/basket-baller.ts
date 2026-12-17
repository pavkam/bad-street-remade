import { basketball } from '../projectiles/basketball.js';
import { ActorKind } from '../kinds.js';
import { ActorSize } from '../actor-size.js';
import { Interruption } from '../slots.js';
import { type ActionSelection, SpawnBehavior } from '../action.js';
import { ActorSignal } from '../../combat/signal.js';
import { Impact } from '../../combat/impact.js';
import type { ActorSequence, Starts } from '../actor.js';
import { fourFrameExit } from './walks.js';
import { Fighter } from './fighter.js';
import { enemy } from '../declaration.js';
import { step } from '../shared/frames.js';
import { poseSheet } from '../shared/pose-sheet.js';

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
/** Frames he stands with the arm out after the throw. */
const THROW_FRAMES = 7;

/** Dribbles up to the player, throws the ball and turns away. */
class BasketBallerActor extends Fighter {
  protected override readonly starts: Starts = {
    [SpawnBehavior.Default]: () => this.patrol(),
  };

  override signalResponse(signal: ActorSignal): ActionSelection | undefined {
    switch (signal) {
      case ActorSignal.ThrowRelease:
        return this.select(this.retreat.bind(this), 'signal:ThrowRelease');
      default:
        return super.signalResponse(signal);
    }
  }

  protected override *whenTimedOut(): ActorSequence {
    yield* fourFrameExit(this);
  }

  protected *patrol(): ActorSequence {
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
      yield this.presentFrame(step(poses.DribbleAtHip, { hold: 2, stop: true }));
      yield this.presentFrame(step(poses.BallRaised, { hold: 3 }));

      if (this.launchBall()) {
        const throwFrames = this.countedPasses(THROW_FRAMES);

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
      kind: ActorKind.Basketball,
      behavior: SpawnBehavior.Default,
      xOffset: 48,
      yOffset: 41,
      inheritFacing: true,
    });
  }

  protected *walk(): ActorSequence {
    yield this.presentFrame(step(poses.DribbleAtHip, { hold: 2, ground: true, speed: 3 }));
    yield this.presentFrame(step(poses.DribbleRaised, { hold: 2 }));
    yield this.presentFrame(step(poses.DribbleMid, { hold: 2 }));
    yield this.presentFrame(step(poses.DribbleLow, { hold: 2 }));
  }

  protected *retreat(): ActorSequence {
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
  name: ActorKind.BasketBaller,
  // A linked strike does not hold him.
  attributes: { size: ActorSize.Tall, health: 6, unanswered: [Impact.Linked] },
  poses: sheet,
  enters: { right: {} },
  companions: [
    basketball,
  ],
  actor: () => BasketBallerActor,
});

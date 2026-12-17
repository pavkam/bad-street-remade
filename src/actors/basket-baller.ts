import { ActorKind } from './kinds.js';
import { ActorSize } from '../playfield/actor-size.js';
import { Interruption } from '../playfield/slots.js';
import { type ActionSelection, ActorSignal, Impact, SpawnBehavior } from './action.js';
import type { ActorSequence, Starts } from './actor.js';
import { fourFrameExit } from './combat/locomotion.js';
import { CombatantActor } from './combatant.js';
import { EffectActor } from './effect.js';
import { companion, enemy } from './enemy.js';
import { hit, InteractionId } from './interactions.js';
import { UNTOUCHABLE } from './shared/bodies.js';
import { step } from './shared/frames.js';
import { poseSheet } from './shared/pose-sheet.js';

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

const ballSheet = poseSheet('basketball', {
  Ball: { anchor: 24, hurt: UNTOUCHABLE, bearing: 8 },
});
const { poses } = sheet;

/** How often, in percent, he throws at once; otherwise he dribbles two more strides before the throw. */
const THROW_AT_ONCE_PERCENT = 90;
/** Frames he stands with the arm out after the throw. */
const THROW_FRAMES = 7;

/** Dribbles up to the player, throws the ball and turns away. */
class BasketBallerActor extends CombatantActor {
  protected override readonly starts: Starts = {
    [SpawnBehavior.Default]: () => this.patrol(),
  };

  /** Not held by a linked strike. */
  protected override readonly unanswered = [Impact.Linked];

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

/** The thrown ball: it flies on, up and down at random, until it hits or leaves the play area. */
class BasketballActor extends EffectActor {
  protected override readonly starts: Starts = {
    [SpawnBehavior.Default]: () => this.throwBasketball(),
  };

  protected *throwBasketball(): ActorSequence {
    this.setInterruption(Interruption.ByNothing);
    const phase = this.chooseRandomHeightPhase();

    this.copyPartnerMovementFacing();
    this.leaveAtScreenEdge(() => this.removeParticle());

    do {
      if (this.isAboveHighRowLimit()) {
        break;
      }

      this.applyRandomHeightOffsetAndResetMotionPhase(phase);
      yield this.presentFrame(step(ballSheet.poses.Ball, { speed: 21 }));
    } while (!this.strike({ definition: InteractionId.Basketball, contactAhead: null }));

    yield this.remove();
  }
}

/** The basket baller comes in from the right edge, dribbling. */
export const basketBaller = enemy({
  name: ActorKind.BasketBaller,
  size: ActorSize.Tall,
  poses: sheet,
  enters: { right: { health: 6 } },
  hits: {
    [InteractionId.Basketball]: hit(Impact.Combination, {
      height: 30,
      near: 0,
      far: 32,
      damage: 4,
    }),
  },
  companions: [
    companion({
      name: ActorKind.Basketball,
      size: ActorSize.Prop,
      poses: ballSheet,
      health: 3,
      actor: () => BasketballActor,
    }),
  ],
  actor: () => BasketBallerActor,
});

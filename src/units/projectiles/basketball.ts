import { Projectile } from './projectile.js';
import { Impact } from '../../combat/impact.js';
import { SpawnBehavior } from '../action.js';
import { ActorKind } from '../kinds.js';
import { ActorSize } from '../actor-size.js';
import { poseSheet } from '../shared/pose-sheet.js';
import { UNTOUCHABLE } from '../shared/bodies.js';
import type { ActorSequence, Starts } from '../actor.js';
import { Interruption } from '../slots.js';
import { step } from '../shared/frames.js';
import { companion } from '../declaration.js';
import { hit, InteractionId } from '../../combat/hits.js';

const ballSheet = poseSheet('basketball', {
  Ball: { anchor: 24, hurt: UNTOUCHABLE, bearing: 8 },
});

/** The thrown ball: it flies on, up and down at random, until it hits or leaves the play area. */
class BasketballActor extends Projectile {
  protected override readonly starts: Starts = {
    [SpawnBehavior.Default]: () => this.throwBasketball(),
  };

  protected *throwBasketball(): ActorSequence {
    this.setInterruption(Interruption.ByNothing);
    const phase = this.chooseRandomHeightPhase();

    this.copyPartnerMovementFacing();
    this.leaveAtScreenEdge();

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

/** The ball the basket baller throws. */
export const basketball = companion({
  name: ActorKind.Basketball,
  attributes: { size: ActorSize.Prop },
  poses: ballSheet,
  hits: {
    [InteractionId.Basketball]: hit(Impact.Combination, {
      height: 30,
      near: 0,
      far: 32,
      damage: 4,
    }),
  },
  actor: () => BasketballActor,
});
